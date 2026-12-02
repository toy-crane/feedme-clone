import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({
  getClaims: vi.fn(),
  query: { data: [] as unknown, error: null as unknown },
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: h.getClaims },
    from: () => ({
      select: () => ({ eq: () => ({ order: async () => h.query }) }),
    }),
  }),
}));
vi.mock("@/features/saved-posts/ui/saved-post-list", () => ({
  SavedPostList: ({ posts }: { posts: { id: number; title: string }[] }) => (
    <ul>
      {posts.map((p) => (
        <li key={p.id}>{p.title}</li>
      ))}
    </ul>
  ),
}));

import SavedPage from "./page";

beforeEach(() => {
  h.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  h.query = { data: [], error: null };
});

const row = (id: number, title: string) => ({
  id,
  title,
  author: "저자",
  url: "https://a.example",
  saved_at: "2026-01-02T00:00:00Z",
});

test("로그인하지 않았으면 로그인 화면으로 보낸다", async () => {
  h.getClaims.mockResolvedValue({ data: null });
  await expect(SavedPage()).rejects.toThrow("REDIRECT:/auth/login?next=/saved");
});

test("저장한 글이 있으면 개수와 목록을 보여 준다", async () => {
  h.query = { data: [row(1, "첫 글"), row(2, "둘째 글")], error: null };
  render(await SavedPage());
  expect(screen.getByText("2개")).toBeInTheDocument();
  expect(screen.getByText("첫 글")).toBeInTheDocument();
  expect(screen.getByText("둘째 글")).toBeInTheDocument();
});

test("저장한 글이 없으면 빈 상태와 변환 링크를 보여 준다", async () => {
  h.query = { data: null, error: null };
  render(await SavedPage());
  expect(screen.getByText("아직 저장한 글이 없어요")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "변환하러 가기" })).toHaveAttribute("href", "/");
  expect(screen.queryByText(/개$/)).toBeNull();
});

test("조회에 실패하면 오류 안내를 보여 준다", async () => {
  h.query = { data: null, error: { message: "boom" } };
  render(await SavedPage());
  expect(screen.getByText("저장한 글을 불러오지 못했어요")).toBeInTheDocument();
  expect(screen.queryByText("아직 저장한 글이 없어요")).toBeNull();
});
