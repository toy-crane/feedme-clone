import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { deleteArticle } from "../actions";
import { DeleteArticleButton } from "./delete-article-button";

vi.mock("../actions", () => ({ deleteArticle: vi.fn() }));
const deleteMock = vi.mocked(deleteArticle);

beforeEach(() => deleteMock.mockReset());

test("삭제는 되돌릴 수 없다는 확인을 거친 뒤에만 지운다", async () => {
  deleteMock.mockResolvedValue({ status: "error", message: "x" });
  render(<DeleteArticleButton id="a1" />);

  fireEvent.click(screen.getByRole("button", { name: "삭제" }));
  expect(await screen.findByText(/되돌릴 수 없어요/)).toBeInTheDocument();
  expect(deleteMock).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "삭제하기" }));
  await vi.waitFor(() => expect(deleteMock).toHaveBeenCalledWith("a1"));
});

test("확인에서 취소하면 지우지 않는다", async () => {
  render(<DeleteArticleButton id="a1" />);
  fireEvent.click(screen.getByRole("button", { name: "삭제" }));
  fireEvent.click(await screen.findByRole("button", { name: "취소" }));
  expect(deleteMock).not.toHaveBeenCalled();
});

test("삭제에 실패하면 이유를 알린다", async () => {
  deleteMock.mockResolvedValue({ status: "error", message: "삭제하지 못했어요." });
  render(<DeleteArticleButton id="a1" />);
  fireEvent.click(screen.getByRole("button", { name: "삭제" }));
  fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }));
  expect(await screen.findByText("삭제하지 못했어요.")).toBeInTheDocument();
});
