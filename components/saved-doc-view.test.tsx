import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

import { SavedDocView } from "@/components/saved-doc-view";

const DOC = {
  id: "0b6e4c1e-2f4f-4a52-9f43-0d6f7a1c2b3d",
  title: "Use the saw, fear the saw",
  author: "Steph Ango",
  url: "https://stephango.com/saw",
  domain: "stephango.com",
  markdown: "첫 문단입니다.\n\n## 소제목",
  saved_at: "2026-12-16T12:41:00Z",
};

let fetchMock: ReturnType<typeof vi.fn>;
let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
  push.mockReset();
  fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
  vi.stubGlobal("fetch", fetchMock);
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("다시 보기", () => {
  test("저장한 그대로의 글과 저장 시각을 보여 주고, 저장 버튼은 없다", () => {
    render(<SavedDocView doc={DOC} />);
    expect(screen.getByRole("heading", { level: 2, name: DOC.title })).toBeInTheDocument();
    expect(screen.getByText("Steph Ango")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /원문 보기/ })).toHaveAttribute("href", DOC.url);
    expect(screen.getByRole("heading", { level: 2, name: "소제목" })).toBeInTheDocument();
    expect(screen.getByText("2026. 12. 16. 오후 9:41 저장")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^저장/ })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("목록으로 돌아가는 링크가 있다", () => {
    render(<SavedDocView doc={DOC} />);
    expect(screen.getByRole("link", { name: "저장한 글" })).toHaveAttribute("href", "/saved");
  });

  test("복사하기는 홈의 변환 결과와 같은 본문 텍스트에 프롬프트를 붙인다", async () => {
    render(<SavedDocView doc={DOC} />);
    fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    fireEvent.change(screen.getByLabelText("프롬프트"), { target: { value: "요약해줘" } });
    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));

    await screen.findByRole("button", { name: "복사됨" });
    expect(writeText).toHaveBeenCalledWith(
      `요약해줘\n\n# ${DOC.title}\n\nSteph Ango · ${DOC.url}\n\n${DOC.markdown}\n`,
    );
  });
});

describe("삭제", () => {
  test("삭제를 누르면 확인 대화상자가 열리고, 취소하면 아무것도 지우지 않는다", async () => {
    render(<SavedDocView doc={DOC} />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));

    const dialog = await screen.findByRole("alertdialog", { name: "이 글을 삭제할까요?" });
    expect(dialog).toHaveTextContent(`“${DOC.title}”을(를) 저장한 글에서 지워요. 지운 글은 되돌릴 수 없어요.`);

    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  test("대화상자에서 삭제를 확정하면 지우고 삭제 안내와 함께 목록으로 간다", async () => {
    render(<SavedDocView doc={DOC} />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(dialog.querySelector("[data-slot=alert-dialog-action]")!);

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(`/api/saved/${DOC.id}`, { method: "DELETE" });
    expect(push).toHaveBeenCalledWith(`/saved?deleted=${encodeURIComponent(DOC.title)}`);
  });

  test("삭제에 실패하면 대화상자를 닫고 알리며 글은 그대로 남는다", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 500 })));
    render(<SavedDocView doc={DOC} />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(dialog.querySelector("[data-slot=alert-dialog-action]")!);

    expect(await screen.findByText("삭제하지 못했어요")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { level: 2, name: DOC.title })).toBeInTheDocument();
  });

  test("네트워크 오류로 실패해도 같은 안내를 보여 준다", async () => {
    fetchMock.mockImplementation(() => Promise.reject(new TypeError("Failed to fetch")));
    render(<SavedDocView doc={DOC} />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(dialog.querySelector("[data-slot=alert-dialog-action]")!);

    expect(await screen.findByText("삭제하지 못했어요")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
