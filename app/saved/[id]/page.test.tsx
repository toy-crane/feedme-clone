import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({
  getClaims: vi.fn(),
  eq: vi.fn(),
  query: { data: null as unknown, error: null as unknown },
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: h.getClaims },
    from: () => ({
      select: () => ({
        eq: (...args: unknown[]) => {
          h.eq(...args);
          return { maybeSingle: async () => h.query };
        },
      }),
    }),
  }),
}));
vi.mock("./saved-post-view", () => ({
  SavedPostView: ({ post }: { post: { id: number; title: string; markdown: string } }) => (
    <div data-testid="view">{`${post.id}|${post.title}|${post.markdown}`}</div>
  ),
}));

import SavedPostPage from "./page";

const props = (id: string) => ({ params: Promise.resolve({ id }) }) as never;

beforeEach(() => {
  h.eq.mockReset();
  h.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  h.query = { data: null, error: null };
});

test("로그인하지 않았으면 원래 글 주소를 달아 로그인으로 보낸다", async () => {
  h.getClaims.mockResolvedValue({ data: null });
  await expect(SavedPostPage(props("12"))).rejects.toThrow("REDIRECT:/auth/login?next=/saved/12");
});

test("숫자가 아닌 id는 DB에 묻지 않고 찾을 수 없는 글로 본다", async () => {
  await expect(SavedPostPage(props("abc"))).rejects.toThrow("NOT_FOUND");
  expect(h.eq).not.toHaveBeenCalled();
});

test("내 글이면 그 내용을 보여 준다", async () => {
  h.query = {
    data: {
      id: 12,
      title: "제목",
      author: "저자",
      url: "https://a.example",
      markdown: "본문",
      saved_at: "2026-01-02T00:00:00Z",
    },
    error: null,
  };
  render(await SavedPostPage(props("12")));
  expect(h.eq).toHaveBeenCalledWith("id", 12);
  expect(screen.getByTestId("view")).toHaveTextContent("12|제목|본문");
});

test("없거나 남의 글이면 찾을 수 없는 글로 본다", async () => {
  await expect(SavedPostPage(props("12"))).rejects.toThrow("NOT_FOUND");
});

test("조회 오류는 그대로 던진다", async () => {
  h.query = { data: null, error: new Error("db down") };
  await expect(SavedPostPage(props("12"))).rejects.toThrow("db down");
});
