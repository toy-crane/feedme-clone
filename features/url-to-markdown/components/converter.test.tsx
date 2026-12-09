import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { Converter } from "./converter";

afterEach(() => vi.unstubAllGlobals());

function stubConvert(body: unknown, ok = true) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok, json: async () => body })
  );
}

async function convertExample() {
  fireEvent.change(screen.getByLabelText("웹 페이지 주소"), {
    target: { value: "example.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  await screen.findByText("Example Domain");
}

test("잘못된 주소는 요청 없이 입력 오류를 보인다", () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  render(<Converter />);
  fireEvent.change(screen.getByLabelText("웹 페이지 주소"), {
    target: { value: "ftp://example.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  expect(screen.getByText(/올바른 웹 주소/)).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("저자가 없으면 저자 줄을 그리지 않고, 지우기는 모두 되돌린다", async () => {
  stubConvert({ title: "Example Domain", author: "", markdown: "본문" });
  render(<Converter />);
  await convertExample();
  expect(screen.queryByText(/저자/)).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "지우기" }));
  expect(screen.getByLabelText("웹 페이지 주소")).toHaveValue("");
  expect(screen.queryByText("Example Domain")).not.toBeInTheDocument();
});

test("프리셋 칩은 채우고 같은 칩을 다시 누르면 비운다", async () => {
  stubConvert({ title: "Example Domain", author: "", markdown: "본문" });
  render(<Converter />);
  await convertExample();

  fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
  const chip = screen.getByRole("button", { name: "요약해줘" });
  fireEvent.click(chip);
  expect(screen.getByLabelText("프롬프트")).toHaveValue("요약해줘");
  fireEvent.click(chip);
  expect(screen.getByLabelText("프롬프트")).toHaveValue("");
});

test("변환이 실패하면 오류와 다시 시도 버튼을 보인다", async () => {
  stubConvert(
    { error: { code: "FETCH_FAILED", message: "열 수 없어요(403)." } },
    false
  );
  render(<Converter />);
  fireEvent.change(screen.getByLabelText("웹 페이지 주소"), {
    target: { value: "example.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  await waitFor(() =>
    expect(screen.getByText("열 수 없어요(403).")).toBeInTheDocument()
  );
  expect(screen.getByRole("button", { name: "다시 시도" })).toBeInTheDocument();
});

test("결과 카드에 상위에서 넘긴 결과 동작을 변환한 글 정보와 함께 그린다", async () => {
  stubConvert({ title: "Example Domain", author: "", markdown: "본문" });
  render(
    <Converter
      resultAction={(article) => <button type="button">{`저장 ${article.url} ${article.title}`}</button>}
    />
  );
  await convertExample();
  expect(
    screen.getByRole("button", { name: "저장 https://example.com/ Example Domain" })
  ).toBeInTheDocument();
});
