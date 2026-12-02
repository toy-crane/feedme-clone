import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { ExportMenu } from "./export-menu";

function setup(promptPreview = "") {
  const handlers = { onOpen: vi.fn(), onCopy: vi.fn(), onDownload: vi.fn() };
  render(<ExportMenu promptPreview={promptPreview} {...handlers} />);
  return handlers;
}

async function openMenu() {
  const trigger = screen.getByRole("button", { name: /내보내기/ });
  fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
  fireEvent.mouseDown(trigger, { button: 0 });
  fireEvent.click(trigger);
  await screen.findByRole("menu");
}

test("열면 첫 항목에 포커스가 가고, 항목마다 알맞은 동작을 부른다", async () => {
  const h = setup();
  await openMenu();
  await waitFor(() => expect(screen.getByRole("menuitem", { name: /ChatGPT로 열기/ })).toHaveFocus());

  fireEvent.click(screen.getByRole("menuitem", { name: /ChatGPT로 열기/ }));
  expect(h.onOpen).toHaveBeenCalledWith("chatgpt");
});

test("Claude 열기, 복사, 다운로드 항목이 각자의 동작을 부른다", async () => {
  const h = setup();
  await openMenu();
  fireEvent.click(screen.getByRole("menuitem", { name: /Claude로 열기/ }));
  expect(h.onOpen).toHaveBeenCalledWith("claude");

  await openMenu();
  fireEvent.click(screen.getByRole("menuitem", { name: /복사하기/ }));
  expect(h.onCopy).toHaveBeenCalled();

  await openMenu();
  fireEvent.click(screen.getByRole("menuitem", { name: /\.md 다운로드/ }));
  expect(h.onDownload).toHaveBeenCalled();
});

test("고른 프롬프트가 있으면 메뉴 머리말에 미리보기를 보여 준다", async () => {
  setup("요약해줘");
  await openMenu();
  expect(screen.getByText("요약해줘")).toBeInTheDocument();
});
