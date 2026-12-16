import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { Converter } from "@/components/converter";
import type { ConvertedDoc } from "@/lib/export";

const DOC: ConvertedDoc = {
  title: "Use the saw, fear the saw",
  author: "Steph Ango",
  url: "https://stephango.com/saw",
  domain: "stephango.com",
  markdown: "첫 문단입니다.\n\n## 소제목\n\n- 항목 하나",
};

let writeText: ReturnType<typeof vi.fn>;
let fetchMock: ReturnType<typeof vi.fn>;

function reply(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  fetchMock = vi.fn(() => reply(DOC));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function convertDoc(url = "https://stephango.com/saw") {
  render(<Converter />);
  fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: url } });
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  await screen.findByRole("heading", { level: 2, name: DOC.title });
}

describe("입력과 지우기", () => {
  test("주소가 아닌 입력은 요청 없이 이유를 알려 준다", () => {
    render(<Converter />);
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: "지난주에 본 글" } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));

    expect(screen.getByRole("alert")).toHaveTextContent("웹 페이지 주소 형식이 아니에요");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("스킴 없는 주소는 https://를 붙여 요청한다", async () => {
    await convertDoc("stephango.com/saw");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ url: "https://stephango.com/saw" });
  });

  test("지우기는 주소, 결과, 프롬프트와 펼침 상태를 처음으로 되돌린다", async () => {
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    fireEvent.change(screen.getByLabelText("프롬프트"), { target: { value: "요약해줘" } });

    fireEvent.click(screen.getByRole("button", { name: "지우기" }));

    expect(screen.getByLabelText("웹 페이지 주소")).toHaveValue("");
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    expect(screen.getByText("변환할 페이지 주소를 넣어 주세요")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "복사하기" })).not.toBeInTheDocument();

    // 같은 주소를 다시 변환해도 프롬프트는 접힌 채 비어 있다.
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: DOC.url } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));
    await screen.findByRole("heading", { level: 2, name: DOC.title });
    expect(screen.getByRole("button", { name: /프롬프트 추가하기/ })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByLabelText("프롬프트", { selector: "textarea" })).toHaveValue("");
  });

  test("변환 중에는 진행 표시가 보이고 변환 버튼이 겹쳐 눌리지 않는다", async () => {
    let finish!: (value: Response) => void;
    fetchMock.mockImplementation(() => new Promise<Response>((resolve) => (finish = resolve)));
    render(<Converter />);
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: DOC.url } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));

    const busy = await screen.findByRole("button", { name: /변환 중/ });
    expect(busy).toBeDisabled();
    fireEvent.submit(screen.getByLabelText("웹 페이지 주소").closest("form")!);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    finish(new Response(JSON.stringify(DOC)));
    await screen.findByRole("heading", { level: 2, name: DOC.title });
  });

  test("변환 중 지우기를 누르면 늦게 도착한 응답은 버린다", async () => {
    let finish!: (value: Response) => void;
    fetchMock.mockImplementation(() => new Promise<Response>((resolve) => (finish = resolve)));
    render(<Converter />);
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: DOC.url } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));
    fireEvent.click(await screen.findByRole("button", { name: "지우기" }));

    finish(new Response(JSON.stringify(DOC)));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });
});

describe("결과와 오류", () => {
  test("헤더에 제목, 저자, 원문 링크가 보이고 Markdown이 렌더링된다", async () => {
    await convertDoc();
    expect(screen.getByText("Steph Ango")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /원문 보기/ })).toHaveAttribute("href", DOC.url);
    expect(screen.getByRole("heading", { level: 2, name: "소제목" })).toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveTextContent("항목 하나");
  });

  test("저자가 없으면 저자 자리 없이 원문 링크만 보인다", async () => {
    fetchMock.mockImplementation(() => reply({ ...DOC, author: "" }));
    await convertDoc();
    expect(screen.queryByText("Steph Ango")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /원문 보기/ })).toBeInTheDocument();
  });

  test("변환 결과 안의 스크립트와 이벤트 속성은 렌더링되지 않는다", async () => {
    fetchMock.mockImplementation(() =>
      reply({
        ...DOC,
        markdown: '<script>window.__pwned = 1</script>\n\n<img src="x" onerror="window.__pwned = 2">\n\n[링크](javascript:alert(1))',
      }),
    );
    await convertDoc();
    expect(document.querySelector("script[src], article script")).toBeNull();
    expect(document.querySelector("[onerror]")).toBeNull();
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull();
  });

  test("가져오기 오류는 한국어 메시지와 다시 시도를 보여 주고 다시 요청한다", async () => {
    fetchMock.mockImplementationOnce(() => reply({ code: "timeout" }, 504));
    render(<Converter />);
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: DOC.url } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));

    expect(await screen.findByText("페이지를 가져오지 못했어요")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await screen.findByRole("heading", { level: 2, name: DOC.title });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("새 요청이 실패하면 이전 결과가 남지 않는다", async () => {
    await convertDoc();
    fetchMock.mockImplementationOnce(() => reply({ code: "empty" }, 422));
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: "https://other.com/a" } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));

    expect(await screen.findByText("본문을 찾지 못했어요")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: DOC.title })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "복사하기" })).not.toBeInTheDocument();
  });
});

describe("복사하기와 프롬프트", () => {
  test("프롬프트가 없으면 본문 텍스트를 복사하고 버튼이 잠깐 복사됨으로 바뀐다", async () => {
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));

    await screen.findByRole("button", { name: "복사됨" });
    expect(writeText).toHaveBeenCalledWith(
      `# ${DOC.title}\n\nSteph Ango · ${DOC.url}\n\n${DOC.markdown}\n`,
    );
  });

  test("펼친 프롬프트는 본문 앞에 붙고, 접으면 붙지 않지만 내용은 남는다", async () => {
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    fireEvent.change(screen.getByLabelText("프롬프트"), { target: { value: "  요약해줘  " } });
    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0]).toMatch(/^요약해줘\n\n# Use the saw/);

    fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    fireEvent.click(screen.getByRole("button", { name: /복사/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    expect(writeText.mock.calls[1][0]).toMatch(/^# Use the saw/);

    fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    expect(screen.getByLabelText("프롬프트")).toHaveValue("  요약해줘  ");
  });

  test("공백뿐인 프롬프트는 붙지 않는다", async () => {
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    fireEvent.change(screen.getByLabelText("프롬프트"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0][0]).toMatch(/^# Use the saw/);
  });

  test("프리셋 칩은 입력창을 그 문구로 채우고, 같은 문구일 때만 선택된 모습이다", async () => {
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    const chip = screen.getByRole("button", { name: "한국어로 번역해줘" });
    fireEvent.click(chip);

    expect(screen.getByLabelText("프롬프트")).toHaveValue("한국어로 번역해줘");
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "요약해줘" })).toHaveAttribute("aria-pressed", "false");

    fireEvent.change(screen.getByLabelText("프롬프트"), { target: { value: "한국어로 번역해줘 그리고 요약" } });
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });

  test("클립보드 쓰기가 막히면 실패를 알린다", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));
    expect(await screen.findByText("클립보드에 복사하지 못했어요")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "복사됨" })).not.toBeInTheDocument();
  });
});

describe("저장", () => {
  // 변환은 DOC로 답하고, 저장 요청은 테스트마다 정한 응답으로 답한다.
  function saveReplies(...replies: Array<() => Promise<Response>>) {
    fetchMock.mockImplementation((url: string) =>
      url === "/api/saved" ? replies.shift()!() : reply(DOC),
    );
  }

  function saveCalls() {
    return fetchMock.mock.calls.filter(([url]) => url === "/api/saved");
  }

  test("저장 버튼은 변환 결과가 있을 때만 보인다", async () => {
    render(<Converter />);
    expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: DOC.url } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));
    expect(await screen.findByRole("button", { name: "저장" })).toBeEnabled();
  });

  test("저장하면 변환 결과만 보내고, 프롬프트는 보내지 않는다", async () => {
    saveReplies(() => reply({ id: "doc-1", status: "saved" }));
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    fireEvent.change(screen.getByLabelText("프롬프트"), { target: { value: "요약해줘" } });

    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await screen.findByRole("button", { name: "저장됨" });

    expect(saveCalls()).toHaveLength(1);
    const [, init] = saveCalls()[0];
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual(DOC);
  });

  test("저장 중에는 진행 표시가 보이고 겹쳐 누를 수 없다", async () => {
    let finish!: (value: Response) => void;
    saveReplies(() => new Promise<Response>((resolve) => (finish = resolve)));
    await convertDoc();

    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    const busy = await screen.findByRole("button", { name: /저장 중/ });
    expect(busy).toBeDisabled();
    fireEvent.click(busy);
    expect(saveCalls()).toHaveLength(1);

    finish(new Response(JSON.stringify({ id: "doc-1", status: "saved" })));
    await screen.findByRole("button", { name: "저장됨" });
  });

  test("저장하면 버튼이 저장됨으로 바뀌어 다시 누를 수 없고, 목록으로 가는 안내가 보인다", async () => {
    saveReplies(() => reply({ id: "doc-1", status: "saved" }));
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: "저장" }));

    expect(await screen.findByRole("button", { name: "저장됨" })).toBeDisabled();
    expect(screen.getByText("저장했어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "저장한 글 보기" })).toHaveAttribute("href", "/saved");
  });

  test("이미 저장한 주소면 새 내용으로 바꿨다고 알려 준다", async () => {
    saveReplies(() => reply({ id: "doc-1", status: "updated" }));
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: "저장" }));

    expect(await screen.findByText("이미 저장한 글이라 새 내용으로 바꿨어요")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "저장됨" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "저장한 글 보기" })).toHaveAttribute("href", "/saved");
  });

  test("로그인하지 않았으면 저장하지 않고 로그인 안내를 보여 준다", async () => {
    saveReplies(() => reply({ code: "unauthenticated" }, 401));
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: "저장" }));

    expect(await screen.findByText("로그인하면 저장할 수 있어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/auth/login");
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
  });

  test("저장에 실패하면 이유를 알려 주고, 결과를 그대로 둔 채 다시 저장할 수 있다", async () => {
    saveReplies(
      () => Promise.reject(new TypeError("Failed to fetch")),
      () => reply({ code: "internal" }, 500),
      () => reply({ id: "doc-1", status: "saved" }),
    );
    await convertDoc();

    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("저장하지 못했어요")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: DOC.title })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await waitFor(() => expect(saveCalls()).toHaveLength(2));
    expect(await screen.findByText("저장하지 못했어요")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await screen.findByRole("button", { name: "저장됨" });
  });

  test("새 주소를 변환하거나 지우기를 누르면 버튼이 다시 저장으로 돌아간다", async () => {
    saveReplies(
      () => reply({ id: "doc-1", status: "saved" }),
      () => reply({ id: "doc-1", status: "updated" }),
    );
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await screen.findByRole("button", { name: "저장됨" });

    fireEvent.click(screen.getByRole("button", { name: "변환" }));
    expect(await screen.findByRole("button", { name: "저장" })).toBeEnabled();
    expect(screen.queryByText("저장했어요")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await screen.findByRole("button", { name: "저장됨" });
    fireEvent.click(screen.getByRole("button", { name: "지우기" }));
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: DOC.url } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));
    expect(await screen.findByRole("button", { name: "저장" })).toBeEnabled();
  });

  test("저장 중에 지우기를 누르면 늦게 온 응답은 안내를 띄우지 않는다", async () => {
    let finish!: (value: Response) => void;
    saveReplies(() => new Promise<Response>((resolve) => (finish = resolve)));
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await screen.findByRole("button", { name: /저장 중/ });
    fireEvent.click(screen.getByRole("button", { name: "지우기" }));
    fireEvent.change(screen.getByLabelText("웹 페이지 주소"), { target: { value: DOC.url } });
    fireEvent.click(screen.getByRole("button", { name: "변환" }));
    await screen.findByRole("button", { name: "저장" });

    finish(new Response(JSON.stringify({ id: "doc-1", status: "saved" })));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(screen.queryByText("저장했어요")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
  });

  test("다른 동작을 하면 저장 안내가 사라진다", async () => {
    saveReplies(() => reply({ id: "doc-1", status: "saved" }));
    await convertDoc();
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await screen.findByText("저장했어요");

    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));
    await screen.findByRole("button", { name: "복사됨" });
    expect(screen.queryByText("저장했어요")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "저장됨" })).toBeDisabled();
  });
});
