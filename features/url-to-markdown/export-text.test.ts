import { describe, expect, test } from "vitest";

import {
  buildExportMarkdown,
  buildHandoff,
  downloadFileName,
  promptPreview,
  promptText,
} from "./export-text";

describe("buildExportMarkdown", () => {
  test("첫 줄은 # 제목이고 본문이 이어진다 (AC7)", () => {
    expect(buildExportMarkdown("제목", "본문")).toBe("# 제목\n\n본문");
  });
});

describe("promptText", () => {
  test("없음은 빈 문자열, 프리셋은 문구, 직접 입력은 공백을 다듬은 값", () => {
    expect(promptText("none", "")).toBe("");
    expect(promptText("summarize", "")).toBe("요약해줘");
    expect(promptText("translate", "")).toBe("한국어로 번역해줘");
    expect(promptText("explain", "")).toBe("쉽게 설명해줘");
    expect(promptText("custom", "  세 줄로  ")).toBe("세 줄로");
    expect(promptText("custom", "   ")).toBe("");
  });
});

describe("promptPreview", () => {
  test("직접 입력은 앞 12자까지만 보인다 (AC11b)", () => {
    expect(promptPreview("가나다라마바사아자차카타파하")).toBe("가나다라마바사아자차카타");
    expect(promptPreview("요약해줘")).toBe("요약해줘");
    expect(promptPreview("")).toBe("");
  });
});

describe("buildHandoff", () => {
  const md = "# T\n\nbody";

  test("프롬프트가 없으면 Markdown만 q로 넘긴다 (AC8, AC10)", () => {
    const r = buildHandoff("chatgpt", "", md);
    expect(r.mode).toBe("url");
    expect(r.mode === "url" && r.url).toBe(
      `https://chatgpt.com/?q=${encodeURIComponent(md)}`
    );
  });

  test("프롬프트는 빈 줄 하나를 두고 본문 앞에 붙는다", () => {
    const r = buildHandoff("claude", "요약해줘", md);
    expect(r.mode === "url" && r.url).toBe(
      `https://claude.ai/new?q=${encodeURIComponent("요약해줘\n\n" + md)}`
    );
  });

  test("합친 주소가 8,000자를 넘으면 클립보드 방식이고 본문은 잘리지 않는다 (AC11)", () => {
    const long = "가".repeat(3000);
    const r = buildHandoff("chatgpt", "요약해줘", long);
    expect(r.mode).toBe("clipboard");
    if (r.mode === "clipboard") {
      expect(r.text).toBe("요약해줘\n\n" + long);
      expect(r.openUrl).toBe("https://chatgpt.com/");
    }
  });

  test("정확히 8,000자인 주소는 주소 방식이다", () => {
    const base = "https://chatgpt.com/?q=";
    const body = "a".repeat(8000 - base.length);
    const r = buildHandoff("chatgpt", "", body);
    expect(r.mode).toBe("url");
  });
});

describe("downloadFileName", () => {
  test("제목을 파일 이름으로 다듬고 .md를 붙인다", () => {
    expect(downloadFileName("Use the saw, fear the saw")).toBe("use-the-saw-fear-the-saw.md");
    expect(downloadFileName("서울의 서점 골목")).toBe("서울의-서점-골목.md");
  });
  test("제목이 비면 page.md", () => {
    expect(downloadFileName("")).toBe("page.md");
    expect(downloadFileName("???")).toBe("page.md");
  });
});
