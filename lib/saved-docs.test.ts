import { describe, expect, test } from "vitest";

import { formatSavedAt, formatSavedDate, parseSavedDoc } from "@/lib/saved-docs";

const DOC = {
  title: "Use the saw, fear the saw",
  author: "Steph Ango",
  url: "https://stephango.com/saw",
  domain: "stephango.com",
  markdown: "첫 문단입니다.",
};

describe("parseSavedDoc", () => {
  test("변환 결과의 다섯 필드만 남기고 프롬프트 같은 다른 값은 버린다", () => {
    expect(parseSavedDoc({ ...DOC, prompt: "요약해줘", user_id: "someone" })).toEqual(DOC);
  });

  test("저자가 비어 있어도 저장할 수 있다", () => {
    expect(parseSavedDoc({ ...DOC, author: "" })).toEqual({ ...DOC, author: "" });
  });

  test("필드가 빠졌거나 문자열이 아니면 거절한다", () => {
    expect(parseSavedDoc({ ...DOC, markdown: undefined })).toBeNull();
    expect(parseSavedDoc({ ...DOC, title: 3 })).toBeNull();
    expect(parseSavedDoc({ ...DOC, domain: "" })).toBeNull();
    expect(parseSavedDoc(null)).toBeNull();
    expect(parseSavedDoc("문자열")).toBeNull();
  });

  test("원문 주소가 http(s)가 아니면 거절한다", () => {
    expect(parseSavedDoc({ ...DOC, url: "javascript:alert(1)" })).toBeNull();
    expect(parseSavedDoc({ ...DOC, url: "지난주에 본 글" })).toBeNull();
  });
});

describe("저장 시각 표시", () => {
  // 2026-12-16 12:41 UTC는 한국 시각으로 오후 9시 41분이다.
  const iso = "2026-12-16T12:41:00Z";

  test("목록의 날짜는 2026. 12. 16. 형식이다", () => {
    expect(formatSavedDate(iso)).toBe("2026. 12. 16.");
  });

  test("다시 보기의 저장 시각은 날짜 뒤에 시각을 붙인다", () => {
    expect(formatSavedAt(iso)).toBe("2026. 12. 16. 오후 9:41");
  });

  test("날짜는 한국 시각 기준으로 넘어간다", () => {
    expect(formatSavedDate("2026-12-16T15:30:00Z")).toBe("2026. 12. 17.");
  });
});
