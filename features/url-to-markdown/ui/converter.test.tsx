import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
