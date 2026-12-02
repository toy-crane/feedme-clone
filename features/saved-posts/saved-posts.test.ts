import type { SupabaseClient } from "@supabase/supabase-js";
import { expect, test, vi } from "vitest";

import { deleteSavedPost, savePost } from "./saved-posts";

// Supabase 클라이언트는 시스템 경계라서 이 자리만 가짜로 바꾼다.
function fakeClient(result: { data?: unknown; error: unknown }) {
  const upsert = vi.fn(async () => result);
  const select = vi.fn(async () => result);
  const eq = vi.fn(() => ({ select }));
  const del = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ upsert, delete: del }));
  return { client: { from } as unknown as Pick<SupabaseClient, "from">, from, upsert, del, eq };
}

const post = { url: "https://react.dev/learn", title: "Quick Start", author: "", markdown: "본문" };

test("저장하면 내 이름으로 저장한 글을 만들고 같은 URL은 합친다", async () => {
  const { client, from, upsert } = fakeClient({ error: null });
  expect(await savePost(client, "user-1", post)).toBe(true);
  expect(from).toHaveBeenCalledWith("saved_posts");
  expect(upsert).toHaveBeenCalledWith(
    { user_id: "user-1", ...post },
    { onConflict: "user_id,url" }
  );
});

test("저장에 실패하면 실패를 알린다", async () => {
  const { client } = fakeClient({ error: { message: "boom" } });
  expect(await savePost(client, "user-1", post)).toBe(false);
});

test("삭제하면 그 글 하나를 지운다", async () => {
  const { client, from, eq } = fakeClient({ data: [{ id: 7 }], error: null });
  expect(await deleteSavedPost(client, 7)).toBe(true);
  expect(from).toHaveBeenCalledWith("saved_posts");
  expect(eq).toHaveBeenCalledWith("id", 7);
});

test("삭제에 실패하면 실패를 알린다", async () => {
  const { client } = fakeClient({ data: null, error: { message: "boom" } });
  expect(await deleteSavedPost(client, 7)).toBe(false);
});

test("지워진 글이 없으면(남의 글이거나 이미 지움) 실패로 본다", async () => {
  const { client } = fakeClient({ data: [], error: null });
  expect(await deleteSavedPost(client, 7)).toBe(false);
});
