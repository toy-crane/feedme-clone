import type { SupabaseClient } from "@supabase/supabase-js";

export type SavePostInput = {
  url: string;
  title: string;
  author: string;
  markdown: string;
};

type Client = Pick<SupabaseClient, "from">;

// 같은 사용자의 같은 URL은 새 항목을 만들지 않고 최신 변환 결과로 바꾼다.
export async function savePost(
  supabase: Client,
  userId: string,
  post: SavePostInput
): Promise<boolean> {
  const { error } = await supabase
    .from("saved_posts")
    .upsert({ user_id: userId, ...post }, { onConflict: "user_id,url" });
  return !error;
}

// 접근 규칙이 남의 글을 가리므로, 지워진 행이 없으면 실패로 본다.
export async function deleteSavedPost(supabase: Client, id: number): Promise<boolean> {
  const { data, error } = await supabase.from("saved_posts").delete().eq("id", id).select("id");
  return !error && Boolean(data?.length);
}
