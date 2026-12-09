"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type ArticleToSave = { url: string; title: string; author: string; markdown: string };

export type SaveArticleResult =
  | { status: "saved"; id: string }
  | { status: "duplicate"; id: string }
  | { status: "error"; message: string };

const UNIQUE_VIOLATION = "23505";

export async function saveArticle(article: ArticleToSave): Promise<SaveArticleResult> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { status: "error", message: "다시 로그인해 주세요." };

  const { url, title, author, markdown } = article;
  if (typeof url !== "string" || !url || typeof markdown !== "string" || !markdown) {
    return { status: "error", message: "저장할 내용이 없어요." };
  }

  // user_id defaults to auth.uid(); RLS rejects any other owner.
  const { data, error } = await supabase
    .from("saved_articles")
    .insert({ url, title: title ?? "", author: author ?? "", markdown })
    .select("id")
    .single();

  if (error?.code === UNIQUE_VIOLATION) {
    const { data: existing } = await supabase
      .from("saved_articles")
      .select("id")
      .eq("url", url)
      .single();
    if (existing) return { status: "duplicate", id: existing.id };
  }
  if (error || !data) return { status: "error", message: "저장하지 못했어요. 다시 시도해 주세요." };

  revalidatePath("/saved");
  return { status: "saved", id: data.id };
}

export async function deleteArticle(id: string): Promise<{ status: "error"; message: string }> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { status: "error", message: "다시 로그인해 주세요." };

  // RLS limits the delete to the owner's rows; anything else deletes nothing.
  const { error } = await supabase.from("saved_articles").delete().eq("id", id);
  if (error) return { status: "error", message: "삭제하지 못했어요. 다시 시도해 주세요." };

  revalidatePath("/saved");
  redirect("/saved");
}
