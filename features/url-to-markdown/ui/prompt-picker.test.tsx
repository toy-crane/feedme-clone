import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { PromptPicker } from "./prompt-picker";

function setup(choice: "none" | "custom", custom = "") {
  const onChoice = vi.fn();
  const onCustom = vi.fn();
  render(<PromptPicker choice={choice} custom={custom} onChoice={onChoice} onCustom={onCustom} />);
  return { onChoice, onCustom };
}

test("직접 입력이 아니면 입력칸 없이 현재 선택만 보여 준다", () => {
  setup("none");
  expect(screen.getByText("LLM에 넘길 프롬프트")).toBeInTheDocument();
  expect(screen.getByRole("combobox")).toHaveTextContent("없음");
  expect(screen.queryByLabelText("직접 입력 프롬프트")).toBeNull();
});

test("직접 입력이면 입력칸과 안내를 보여 주고, 입력을 위로 올린다", () => {
  const { onCustom } = setup("custom", "처음");
  const input = screen.getByLabelText("직접 입력 프롬프트");
  expect(input).toHaveValue("처음");
  expect(screen.getByText(/이번 한 번만 쓰이고/)).toBeInTheDocument();
  fireEvent.change(input, { target: { value: "핵심만" } });
  expect(onCustom).toHaveBeenCalledWith("핵심만");
});

test("목록에서 프롬프트를 고르면 그 값을 위로 올린다", async () => {
  const { onChoice } = setup("none");
  const trigger = screen.getByRole("combobox");
  fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
  fireEvent.mouseDown(trigger, { button: 0 });
  fireEvent.click(trigger);
  const option = await screen.findByRole("option", { name: "한국어로 번역해줘" });
  fireEvent.pointerDown(option, { button: 0, pointerType: "mouse" });
  fireEvent.mouseDown(option, { button: 0 });
  fireEvent.pointerUp(option, { button: 0, pointerType: "mouse" });
  fireEvent.mouseUp(option, { button: 0 });
  fireEvent.click(option);
  expect(onChoice).toHaveBeenCalledWith("translate");
});
