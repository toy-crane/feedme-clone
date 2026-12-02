import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { Converter } from "./converter";

afterEach(() => vi.unstubAllGlobals());

function mockFetch(body: unknown, delay = 0) {
  const fn = vi.fn(
    () =>
      new Promise<Response>((resolve) =>
        setTimeout(() => resolve(new Response(JSON.stringify(body))), delay)
      )
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

const input = () => screen.getByLabelText("웹 페이지 URL");

test("AC12a: 입력이 비어 있으면 변환 버튼이 눌리지 않고, 값이 있으면 눌린다", () => {
  render(<Converter />);
  const go = screen.getByRole("button", { name: "변환" });
  expect(go).toBeDisabled();
  fireEvent.change(input(), { target: { value: "https://a.example" } });
  expect(go).toBeEnabled();
});

test("AC4: 지우기는 값이 있을 때만 보이고 누르면 입력과 오류가 사라진다", async () => {
  mockFetch({ ok: false, code: "blocked" });
  render(<Converter />);
  expect(screen.queryByRole("button", { name: "지우기" })).toBeNull();
  fireEvent.change(input(), { target: { value: "https://www.nytimes.com/" } });
  fireEvent.submit(input().closest("form")!);
  await screen.findByText("사이트가 요청을 거절했어요");
  fireEvent.click(screen.getByRole("button", { name: "지우기" }));
  expect(input()).toHaveValue("");
  expect(screen.queryByText("사이트가 요청을 거절했어요")).toBeNull();
  expect(screen.queryByRole("button", { name: "지우기" })).toBeNull();
});

test("AC2: 변환 중에는 버튼이 눌리지 않고 진행 표시가 보이며 끝나면 사라진다", async () => {
  mockFetch({ ok: true, title: "제목", author: "", markdown: "본문" }, 30);
  render(<Converter />);
  fireEvent.change(input(), { target: { value: "https://a.example" } });
  fireEvent.submit(input().closest("form")!);
  const busy = await screen.findByRole("button", { name: /변환 중/ });
  expect(busy).toBeDisabled();
  await screen.findByRole("heading", { level: 2, name: "제목" });
  expect(screen.queryByRole("button", { name: /변환 중/ })).toBeNull();
});

test("AC3: 저자가 없으면 저자 자리 없이 제목만 보인다", async () => {
  mockFetch({ ok: true, title: "Learn", author: "", markdown: "본문" });
  render(<Converter />);
  fireEvent.change(input(), { target: { value: "https://react.dev/learn" } });
  fireEvent.submit(input().closest("form")!);
  await screen.findByRole("heading", { level: 2, name: "Learn" });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("AC13: 오류 종류마다 서로 다른 안내가 나오고 이전 결과는 남지 않는다", async () => {
  const seen = new Set<string>();
  for (const code of ["format", "unreachable", "blocked", "nothtml", "timeout", "toolarge", "nocontent", "private"]) {
    mockFetch({ ok: false, code });
    const { unmount } = render(<Converter />);
    fireEvent.change(input(), { target: { value: "https://a.example" } });
    fireEvent.submit(input().closest("form")!);
    const alert = await screen.findByRole("alert");
    seen.add(alert.textContent ?? "");
    expect(screen.queryByRole("article")).toBeNull();
    unmount();
  }
  expect(seen.size).toBe(8);
});

test("네트워크 자체가 실패해도 오류 안내를 보여 준다", async () => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("x"))));
  render(<Converter />);
  fireEvent.change(input(), { target: { value: "https://a.example" } });
  fireEvent.submit(input().closest("form")!);
  await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
});

// ── 저장 버튼 (saved-posts 스펙) ──

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
  dismiss: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));

type OnSave = NonNullable<ComponentProps<typeof Converter>["onSave"]>;

async function convertWith(onSave: OnSave, typed = "react.dev/learn") {
  mockFetch({ ok: true, title: "Quick Start", author: "React Team", markdown: "본문" });
  render(<Converter onSave={onSave} />);
  fireEvent.change(input(), { target: { value: typed } });
  fireEvent.submit(input().closest("form")!);
  await screen.findByRole("heading", { level: 2, name: "Quick Start" });
}

test("저장을 연결하지 않으면 저장 버튼이 없다", async () => {
  mockFetch({ ok: true, title: "Quick Start", author: "", markdown: "본문" });
  render(<Converter />);
  fireEvent.change(input(), { target: { value: "https://a.example" } });
  fireEvent.submit(input().closest("form")!);
  await screen.findByRole("heading", { level: 2, name: "Quick Start" });
  expect(screen.queryByRole("button", { name: "저장" })).toBeNull();
});

test("저장을 누르면 변환한 주소와 변환 결과를 넘기고, 끝나면 저장됨으로 바뀐다", async () => {
  toast.success.mockClear();
  const onSave = vi.fn(async () => "saved" as const);
  await convertWith(onSave);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await screen.findByRole("button", { name: "저장됨" });
  expect(onSave).toHaveBeenCalledWith({
    url: "https://react.dev/learn",
    title: "Quick Start",
    author: "React Team",
    markdown: "본문",
  });
  expect(screen.getByRole("button", { name: "저장됨" })).toBeDisabled();
  expect(toast.success).toHaveBeenCalledWith("저장했어요");
});

test("변환한 뒤 입력창을 고쳐도 저장은 변환한 주소로 한다", async () => {
  const onSave = vi.fn(async () => "saved" as const);
  await convertWith(onSave, "https://react.dev/learn");
  fireEvent.change(input(), { target: { value: "https://other.example" } });
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await screen.findByRole("button", { name: "저장됨" });
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ url: "https://react.dev/learn" }));
});

test("저장에 실패하면 실패를 알리고 다시 누를 수 있다", async () => {
  toast.error.mockClear();
  const onSave = vi.fn(async () => "failed" as const);
  await convertWith(onSave);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith("저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.")
  );
  const again = screen.getByRole("button", { name: "저장" });
  expect(again).toBeEnabled();
  fireEvent.click(again);
  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
});

test("로그인 화면으로 보내는 경우에는 알림 없이 저장 버튼이 그대로 남는다", async () => {
  toast.success.mockClear();
  toast.error.mockClear();
  const onSave = vi.fn(async () => "skipped" as const);
  await convertWith(onSave);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
  expect(toast.success).not.toHaveBeenCalled();
  expect(toast.error).not.toHaveBeenCalled();
});

test("저장하는 동안 다시 눌러도 한 번만 저장한다", async () => {
  let finish: (v: "saved") => void = () => {};
  const onSave = vi.fn(() => new Promise<"saved">((resolve) => (finish = resolve)));
  await convertWith(onSave);
  const save = screen.getByRole("button", { name: "저장" });
  fireEvent.click(save);
  fireEvent.click(save);
  expect(onSave).toHaveBeenCalledTimes(1);
  finish("saved");
  await screen.findByRole("button", { name: "저장됨" });
});

test("새로 변환하면 저장 버튼이 다시 저장할 수 있는 상태가 된다", async () => {
  const onSave = vi.fn(async () => "saved" as const);
  await convertWith(onSave);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await screen.findByRole("button", { name: "저장됨" });
  fireEvent.submit(input().closest("form")!);
  await waitFor(() => expect(screen.getByRole("button", { name: "저장" })).toBeEnabled());
});
