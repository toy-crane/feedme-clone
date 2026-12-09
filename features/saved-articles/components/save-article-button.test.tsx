import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { saveArticle } from "../actions";
import { SaveArticleButton } from "./save-article-button";

vi.mock("../actions", () => ({ saveArticle: vi.fn() }));
const saveMock = vi.mocked(saveArticle);

const article = {
  url: "https://example.com/",
  title: "Example Domain",
  author: "",
  markdown: "본문",
};

beforeEach(() => saveMock.mockReset());
afterEach(() => vi.useRealTimers());

test("저장하면 '저장됨'으로 바뀌어 다시 누를 수 없고 저장한 글로 가는 링크가 생긴다", async () => {
  saveMock.mockResolvedValue({ status: "saved", id: "a1" });
  render(<SaveArticleButton article={article} signedIn />);

  fireEvent.click(screen.getByRole("button", { name: "저장" }));

  expect(await screen.findByRole("button", { name: "저장됨" })).toBeDisabled();
  expect(screen.getByRole("link", { name: /저장한 글 보기/ })).toHaveAttribute("href", "/saved/a1");
  expect(saveMock).toHaveBeenCalledWith(article);
});

test("저장 중에는 버튼이 비활성이라 두 번 저장 요청을 보내지 않는다", async () => {
  let resolve!: (v: { status: "saved"; id: string }) => void;
  saveMock.mockReturnValue(new Promise((r) => (resolve = r)));
  render(<SaveArticleButton article={article} signedIn />);

  const button = screen.getByRole("button", { name: /저장/ });
  fireEvent.click(button);
  fireEvent.click(button);

  expect(button).toBeDisabled();
  expect(saveMock).toHaveBeenCalledTimes(1);
  resolve({ status: "saved", id: "a1" });
  await screen.findByRole("button", { name: "저장됨" });
});

test("저장에 실패하면 실패를 알리고 다시 누를 수 있다", async () => {
  saveMock.mockResolvedValueOnce({ status: "error", message: "저장하지 못했어요." });
  saveMock.mockResolvedValueOnce({ status: "saved", id: "a1" });
  render(<SaveArticleButton article={article} signedIn />);

  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByText("저장하지 못했어요.")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByRole("button", { name: "저장됨" })).toBeDisabled();
});

test("이미 저장한 URL이면 새로 만들지 않았다고 알리고 기존 글로 가는 링크를 보인다", async () => {
  saveMock.mockResolvedValue({ status: "duplicate", id: "old" });
  render(<SaveArticleButton article={article} signedIn />);

  fireEvent.click(screen.getByRole("button", { name: "저장" }));

  expect(await screen.findByText("이미 저장한 글이에요")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /저장한 글 보기/ })).toHaveAttribute("href", "/saved/old");
});

test("로그아웃 상태에서는 저장 대신 홈으로 돌아오는 로그인 안내를 보인다", () => {
  render(<SaveArticleButton article={article} signedIn={false} />);

  expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
  expect(screen.getByText(/로그인하면 저장할 수 있어요/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute(
    "href",
    "/auth/login?next=%2F"
  );
});
