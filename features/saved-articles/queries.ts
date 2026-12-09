import { createClient } from "@/lib/supabase/server";

import type { SavedArticleSummary } from "./components/saved-article-list";

export type SavedArticle = {
  id: string;
  url: string;
  title: string;
  author: string;
  markdown: string;
  createdAt: string;
};

// RLS returns only the signed-in user's rows, so no owner filter is needed here.
export async function listSavedArticles(): Promise<SavedArticleSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_articles")
    .select("id, title, url, created_at")
    .order("created_at", { ascending: false });
  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    url: row.url,
    createdAt: row.created_at,
  }));
}

// Missing, someone else's, or malformed ids all come back as null.
export async function getSavedArticle(id: string): Promise<SavedArticle | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_articles")
    .select("id, url, title, author, markdown, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return { ...data, createdAt: data.created_at };
}
