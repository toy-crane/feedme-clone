import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { ResultView } from "./result-view";

let notify: (entry: Partial<IntersectionObserverEntry>) => void;
const disconnect = vi.fn();

beforeEach(() => {
  disconnect.mockReset();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        notify = (entry) => callback([entry as IntersectionObserverEntry], this as never);
      }
      observe() {}
      disconnect = disconnect;
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

function setup(props: { author?: string; meta?: React.ReactNode } = {}) {
  return render(
    <ResultView
      title="제목"
      author={props.author ?? ""}
      meta={props.meta}
      markdown="본문"
      promptChoice="none"
      customPrompt=""
      promptPreview=""
      onPromptChoice={vi.fn()}
      onCustomPrompt={vi.fn()}
      onOpen={vi.fn()}
      onCopy={vi.fn()}
      onDownload={vi.fn()}
    />,
  );
}

const header = (container: HTMLElement) => container.querySelector("header")!;

test("스크롤해서 맨 위가 화면 위로 지나가면 헤더가 고정 모드로 바뀌고, 돌아오면 풀린다", () => {
  const { container } = setup({ author: "저자" });
  expect(header(container)).toHaveAttribute("data-stuck", "false");
  expect(screen.getByText("저자")).toBeInTheDocument();

  act(() => notify({ isIntersecting: false, boundingClientRect: { top: -10 } as DOMRect }));
  expect(header(container)).toHaveAttribute("data-stuck", "true");
  expect(screen.queryByText("저자")).toBeNull();

  act(() => notify({ isIntersecting: true, boundingClientRect: { top: 0 } as DOMRect }));
  expect(header(container)).toHaveAttribute("data-stuck", "false");
});

test("화면 아래로 벗어난 경우에는 고정 모드가 되지 않는다", () => {
  const { container } = setup();
  act(() => notify({ isIntersecting: false, boundingClientRect: { top: 500 } as DOMRect }));
  expect(header(container)).toHaveAttribute("data-stuck", "false");
});

test("meta가 있으면 저자 대신 meta를 보여 주고, 사라질 때 관찰을 멈춘다", () => {
  const { unmount } = setup({ author: "저자", meta: <span>출처 정보</span> });
  expect(screen.getByText("출처 정보")).toBeInTheDocument();
  expect(screen.queryByText("저자")).toBeNull();
  unmount();
  expect(disconnect).toHaveBeenCalled();
});
