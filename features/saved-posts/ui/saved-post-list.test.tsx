import { render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { SavedPostList } from "./saved-post-list";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() } }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));

const at = (month: number, day: number) => new Date(2026, month - 1, day, 12).toISOString();

const posts = [
  { id: 12, title: "Quick Start", author: "", url: "https://react.dev/learn", savedAt: at(12, 2) },
  {
    id: 9,
    title: "서버 컴포넌트는 언제 클라이언트 번들을 줄여 줄까",
    author: "김서연",
    url: "https://blog.seoyeon-kim.dev/rsc-bundle-size",
    savedAt: at(11, 28),
  },
];

test("저장한 글을 주어진 순서대로 제목, 저자, 도메인, 저장한 날짜와 함께 보여 준다", () => {
  render(<SavedPostList posts={posts} />);
  const rows = screen.getAllByRole("listitem");
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent("Quick Start");
  expect(rows[0]).toHaveTextContent("react.dev · 12월 2일");
  expect(rows[1]).toHaveTextContent("김서연 · blog.seoyeon-kim.dev · 11월 28일");
});

test("항목을 누르면 그 글을 여는 주소로 간다", () => {
  render(<SavedPostList posts={posts} />);
  const link = within(screen.getAllByRole("listitem")[1]).getByRole("link");
  expect(link).toHaveAttribute("href", "/saved/9");
});

test("항목마다 자기 글을 지우는 버튼이 있다", () => {
  render(<SavedPostList posts={posts} />);
  expect(screen.getByRole("button", { name: "Quick Start 삭제" })).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "서버 컴포넌트는 언제 클라이언트 번들을 줄여 줄까 삭제" })
  ).toBeInTheDocument();
});
