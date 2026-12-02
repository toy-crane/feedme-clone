import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { DeletePostButton } from "./delete-post-button";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), dismiss: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

// Supabase 클라이언트만 가짜로 바꾼다. 삭제 규칙은 진짜 코드가 돈다.
const result = vi.hoisted(() => ({ value: { data: [{ id: 7 }], error: null } as unknown }));
const eq = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      delete: () => ({
        eq: (...args: unknown[]) => {
          eq(...args);
          return { select: async () => result.value };
        },
      }),
    }),
  }),
}));

const title = "서버 컴포넌트는 언제 클라이언트 번들을 줄여 줄까";

beforeEach(() => {
  toast.success.mockClear();
  toast.error.mockClear();
  eq.mockClear();
  result.value = { data: [{ id: 7 }], error: null };
});

function setup() {
  const onDeleted = vi.fn();
  render(<DeletePostButton id={7} title={title} onDeleted={onDeleted} />);
  return onDeleted;
}

test("삭제를 누르면 지우기 전에 확인을 묻고, 글 제목을 보여 준다", () => {
  setup();
  fireEvent.click(screen.getByRole("button", { name: `${title} 삭제` }));
  const dialog = screen.getByRole("alertdialog");
  expect(dialog).toHaveTextContent("이 글을 지울까요?");
  expect(dialog).toHaveTextContent(title);
  expect(eq).not.toHaveBeenCalled();
});

test("확인에서 취소하면 아무것도 지우지 않는다", async () => {
  const onDeleted = setup();
  fireEvent.click(screen.getByRole("button", { name: `${title} 삭제` }));
  fireEvent.click(screen.getByRole("button", { name: "취소" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(eq).not.toHaveBeenCalled();
  expect(onDeleted).not.toHaveBeenCalled();
});

test("확인에서 삭제하면 그 글을 지우고 알린다", async () => {
  const onDeleted = setup();
  fireEvent.click(screen.getByRole("button", { name: `${title} 삭제` }));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "삭제" }));
  await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
  expect(eq).toHaveBeenCalledWith("id", 7);
  expect(toast.success).toHaveBeenCalledWith("삭제했어요");
});

test("삭제에 실패하면 실패를 알리고 글은 그대로 둔다", async () => {
  result.value = { data: null, error: { message: "boom" } };
  const onDeleted = setup();
  fireEvent.click(screen.getByRole("button", { name: `${title} 삭제` }));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "삭제" }));
  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith("지우지 못했어요. 잠시 뒤에 다시 시도해 주세요.")
  );
  expect(onDeleted).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
});

test("labeled이면 '삭제' 글자가 있는 버튼으로 같은 확인을 묻는다", () => {
  render(<DeletePostButton id={7} title={title} labeled onDeleted={vi.fn()} />);
  const button = screen.getByRole("button", { name: `${title} 삭제` });
  expect(button).toHaveTextContent("삭제");
  fireEvent.click(button);
  expect(screen.getByRole("alertdialog")).toHaveTextContent("이 글을 지울까요?");
});
