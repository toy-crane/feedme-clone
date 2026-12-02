import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
  dismiss: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));

// 내보내기 메뉴 조작은 export-menu 테스트가 맡는다. 여기서는 패널이 넘기는 동작만 본다.
vi.mock("./result-view", () => ({
  ResultView: (p: {
    promptPreview: string;
    onOpen: (t: "chatgpt" | "claude") => void;
    onCopy: () => void;
    onDownload: () => void;
    onPromptChoice: (c: "summarize" | "custom") => void;
    onCustomPrompt: (v: string) => void;
  }) => (
    <div>
      <span data-testid="preview">{p.promptPreview}</span>
      <button onClick={() => p.onOpen("chatgpt")}>chatgpt</button>
      <button onClick={() => p.onOpen("claude")}>claude</button>
      <button onClick={p.onCopy}>copy</button>
      <button onClick={p.onDownload}>download</button>
      <button onClick={() => p.onPromptChoice("summarize")}>summarize</button>
      <button onClick={() => p.onPromptChoice("custom")}>custom</button>
      <button onClick={() => p.onCustomPrompt("  핵심만  ")}>type</button>
    </div>
  ),
}));

import { ResultPanel } from "./result-panel";

const writeText = vi.fn();
let open: ReturnType<typeof vi.fn>;

beforeEach(() => {
  Object.values(toast).forEach((fn) => fn.mockReset());
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  open = vi.fn();
  vi.stubGlobal("open", open);
});
afterEach(() => vi.unstubAllGlobals());

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const setup = (markdown = "본문") => render(<ResultPanel title="제목" author="저자" markdown={markdown} />);

test("복사하면 제목을 붙인 Markdown이 클립보드로 간다", async () => {
  setup();
  click("copy");
  await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("복사했어요"));
  expect(writeText).toHaveBeenCalledWith("# 제목\n\n본문");
});

test("다운로드하면 .md 파일을 만들어 내려받고 알린다", () => {
  const createObjectURL = vi.fn(() => "blob:fake");
  const revokeObjectURL = vi.fn();
  Object.assign(URL, { createObjectURL, revokeObjectURL });
  const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  setup();
  click("download");
  expect(createObjectURL).toHaveBeenCalled();
  expect(clickSpy).toHaveBeenCalled();
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:fake");
  expect(toast.success).toHaveBeenCalledWith("제목.md 파일을 저장했어요");
  expect(document.querySelector("a[download]")).toBeNull();
  clickSpy.mockRestore();
});

test("짧은 글은 프롬프트를 담은 주소로 ChatGPT와 Claude를 연다", () => {
  setup();
  click("summarize");
  click("chatgpt");
  const [url, target, features] = open.mock.calls[0];
  expect(url).toMatch(/^https:\/\/chatgpt\.com\/\?q=/);
  expect(decodeURIComponent(url)).toContain("요약해줘");
  expect([target, features]).toEqual(["_blank", "noopener,noreferrer"]);
  expect(toast.success).toHaveBeenCalledWith("ChatGPT 새 탭을 열었어요");

  click("claude");
  expect(open.mock.calls[1][0]).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
  expect(toast.success).toHaveBeenCalledWith("Claude 새 탭을 열었어요");
});

test("긴 글은 본문 전체를 클립보드에 넣고 빈 새 대화를 연다", async () => {
  setup("가".repeat(9000));
  click("chatgpt");
  await vi.waitFor(() => expect(toast.info).toHaveBeenCalled());
  expect(open).toHaveBeenCalledWith("https://chatgpt.com/", "_blank", "noopener,noreferrer");
  expect(writeText.mock.calls[0][0]).toContain("가".repeat(9000));
  const description = toast.info.mock.calls[0][1].description as string;
  expect(description).not.toContain("프롬프트와");
  expect(description).toContain("ChatGPT");
});

test("긴 글에 프롬프트가 있으면 안내에 프롬프트도 함께 넣었다고 알린다", async () => {
  setup("가".repeat(9000));
  click("summarize");
  click("claude");
  await vi.waitFor(() => expect(toast.info).toHaveBeenCalled());
  expect(writeText.mock.calls[0][0]).toMatch(/^요약해줘\n\n/);
  expect(toast.info.mock.calls[0][1].description).toContain("프롬프트와 ");
  expect(toast.info.mock.calls[0][1].description).toContain("Claude");
});

test("프롬프트를 고르거나 직접 입력하면 미리보기가 바뀐다", () => {
  setup();
  expect(screen.getByTestId("preview")).toHaveTextContent("");
  click("summarize");
  expect(screen.getByTestId("preview")).toHaveTextContent("요약해줘");
  expect(toast.dismiss).toHaveBeenCalled();
  click("custom");
  click("type");
  expect(screen.getByTestId("preview")).toHaveTextContent("핵심만");
});
