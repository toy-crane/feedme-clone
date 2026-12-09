import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { SavedArticleList } from "./saved-article-list";

test("저장한 글마다 제목, 원본 도메인, 저장한 날짜를 보이고 상세로 연결한다", () => {
  render(
    <SavedArticleList
      articles={[
        { id: "a1", title: "Saw", url: "https://stephango.com/saw", createdAt: "2026-12-09T03:00:00Z" },
      ]}
    />
  );
  const link = screen.getByRole("link", { name: /Saw/ });
  expect(link).toHaveAttribute("href", "/saved/a1");
  expect(within(link).getByText("stephango.com")).toBeInTheDocument();
  expect(within(link).getByText("2026. 12. 9.")).toBeInTheDocument();
});

test("제목이 없는 글은 원본 URL을 제목으로 보인다", () => {
  render(
    <SavedArticleList
      articles={[{ id: "a2", title: "", url: "https://example.com/post", createdAt: "2026-12-09T03:00:00Z" }]}
    />
  );
  expect(screen.getByText("https://example.com/post")).toBeInTheDocument();
});

test("저장한 글이 없으면 빈 상태와 홈으로 가는 링크를 보인다", () => {
  render(<SavedArticleList articles={[]} />);
  expect(screen.getByText("아직 저장한 글이 없어요")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /변환하러 가기/ })).toHaveAttribute("href", "/");
});
