import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push, refresh: h.refresh }) }));
vi.mock("@/features/saved-posts/ui/delete-post-button", () => ({
  DeletePostButton: ({ onDeleted, title }: { onDeleted: () => void; title: string }) => (
    <button onClick={onDeleted}>{`${title} 삭제 스텁`}</button>
  ),
}));

import { SavedPostView } from "./saved-post-view";

const post = {
  id: 7,
  title: "서버 컴포넌트",
  author: "민지",
  url: "https://www.example.com/post/1",
  markdown: "## 소제목\n\n본문 문장",
  savedAt: "2026-01-02T03:04:05Z",
};

beforeEach(() => {
  h.push.mockReset();
  h.refresh.mockReset();
});

test("제목, 출처 링크, 저장 날짜, 본문을 보여 준다", () => {
  render(<SavedPostView post={post} />);
  expect(screen.getByRole("link", { name: /저장한 글/ })).toHaveAttribute("href", "/saved");
  expect(screen.getByRole("heading", { name: "서버 컴포넌트" })).toBeInTheDocument();
  expect(screen.getByText("민지")).toBeInTheDocument();
  const source = screen.getByRole("link", { name: /example\.com/ });
  expect(source).toHaveAttribute("href", post.url);
  expect(source).toHaveAttribute("target", "_blank");
  expect(screen.getByText(/에 저장$/)).toBeInTheDocument();
  expect(screen.getByText("본문 문장")).toBeInTheDocument();
});

test("저자가 없으면 저자 칸을 그리지 않는다", () => {
  render(<SavedPostView post={{ ...post, author: "" }} />);
  expect(screen.queryByText("민지")).toBeNull();
  expect(screen.getByRole("link", { name: /example\.com/ })).toBeInTheDocument();
});

test("삭제가 끝나면 목록으로 가서 서버 화면을 새로고친다", () => {
  render(<SavedPostView post={post} />);
  fireEvent.click(screen.getByRole("button", { name: "서버 컴포넌트 삭제 스텁" }));
  expect(h.push).toHaveBeenCalledWith("/saved");
  expect(h.refresh).toHaveBeenCalled();
});
