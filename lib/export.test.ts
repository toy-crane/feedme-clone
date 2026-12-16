import { describe, expect, test } from "vitest";

import {
  OPEN_URL_LIMIT,
  bodyText,
  downloadFileName,
  handoffText,
  planOpen,
  type ConvertedDoc,
} from "@/lib/export";

const doc: ConvertedDoc = {
  title: "Use the saw, fear the saw",
  author: "Steph Ango",
  url: "https://stephango.com/saw",
  domain: "stephango.com",
  markdown: "본문입니다.\n\n## 소제목",
};

describe("bodyText", () => {
  test("제목, 저자와 원문 주소 한 줄, 빈 줄, 본문 순서다", () => {
    expect(bodyText(doc)).toBe(
      "# Use the saw, fear the saw\n\nSteph Ango · https://stephango.com/saw\n\n본문입니다.\n\n## 소제목\n",
    );
  });

  test("저자가 없으면 원문 주소만 쓴다", () => {
    expect(bodyText({ ...doc, author: "" })).toContain(
      "# Use the saw, fear the saw\n\nhttps://stephango.com/saw\n\n",
    );
  });
});

describe("handoffText", () => {
  test("프롬프트가 있으면 프롬프트, 빈 줄, 본문 텍스트 순서다", () => {
    expect(handoffText(doc, "요약해줘")).toBe(`요약해줘\n\n${bodyText(doc)}`);
  });

  test("프롬프트가 비었거나 공백뿐이면 본문 텍스트와 같다", () => {
    expect(handoffText(doc, "")).toBe(bodyText(doc));
    expect(handoffText(doc, "  \n ")).toBe(bodyText(doc));
  });
});

describe("downloadFileName", () => {
  test("제목으로 만들고 파일 이름에 못 쓰는 문자는 지운다", () => {
    expect(downloadFileName({ title: 'A/B: "C"?', domain: "x.com" })).toBe("AB C.md");
  });

  test("제목이 도메인이면 도메인으로 만든다", () => {
    expect(downloadFileName({ title: "", domain: "x.com" })).toBe("x.com.md");
  });
});

describe("planOpen", () => {
  test("주소가 한도 이하면 ?q=로 바로 채워 연다", () => {
    const plan = planOpen("chatgpt", "요약해줘");
    expect(plan).toEqual({
      kind: "prefill",
      url: `https://chatgpt.com/?q=${encodeURIComponent("요약해줘")}`,
    });
    expect(planOpen("claude", "hi")).toEqual({
      kind: "prefill",
      url: "https://claude.ai/new?q=hi",
    });
  });

  test("한도를 넘으면 클립보드 경로로 빈 새 채팅을 연다", () => {
    const text = "가".repeat(1000); // 인코딩하면 9,000자
    expect(planOpen("chatgpt", text)).toEqual({
      kind: "clipboard",
      url: "https://chatgpt.com/",
    });
    expect(planOpen("claude", text)).toEqual({
      kind: "clipboard",
      url: "https://claude.ai/new",
    });
  });

  test("한도 경계는 인코딩된 전체 주소 길이로 판단한다", () => {
    const prefix = "https://claude.ai/new?q=";
    const fits = "a".repeat(OPEN_URL_LIMIT - prefix.length);
    expect(planOpen("claude", fits).kind).toBe("prefill");
    expect(planOpen("claude", fits + "a").kind).toBe("clipboard");
  });
});
