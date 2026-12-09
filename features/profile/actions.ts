"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type UpdateDisplayNameState = { status: "idle" | "saved" | "error"; message?: string };

export async function updateDisplayName(
  _prev: UpdateDisplayNameState,
  formData: FormData,
): Promise<UpdateDisplayNameState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { status: "error", message: "다시 로그인해 주세요." };

  const raw = formData.get("display_name");
  const displayName = typeof raw === "string" ? raw.trim() : "";

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName || null })
    .eq("id", userId);
  if (error) return { status: "error", message: "저장하지 못했어요." };

  revalidatePath("/settings");
  return { status: "saved" };
}
