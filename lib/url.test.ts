import { describe, expect, test } from "vitest";

import { normalizeUrl } from "@/lib/url";

describe("normalizeUrl", () => {
  test("https 주소는 그대로 통과시킨다", () => {
    expect(normalizeUrl("https://stephango.com/saw")).toEqual({
      ok: true,
      url: "https://stephango.com/saw",
    });
  });

  test("스킴이 없으면 https://를 붙인다", () => {
    expect(normalizeUrl("example.com/a")).toEqual({
      ok: true,
      url: "https://example.com/a",
    });
    expect(normalizeUrl("example.com:8080/a")).toEqual({
      ok: true,
      url: "https://example.com:8080/a",
    });
  });

  test("앞뒤 공백은 지운다", () => {
    expect(normalizeUrl("  https://example.com/  ")).toMatchObject({
      ok: true,
      url: "https://example.com/",
    });
  });

  test("빈 입력은 주소를 입력하라고 알린다", () => {
    expect(normalizeUrl("   ")).toEqual({
      ok: false,
      message: "주소를 입력해 주세요.",
    });
  });

  test("http, https가 아닌 스킴은 거부한다", () => {
    for (const raw of ["ftp://example.com/a", "javascript:alert(1)", "file:///etc/passwd"]) {
      expect(normalizeUrl(raw)).toEqual({
        ok: false,
        message: "http 또는 https 주소만 변환할 수 있어요.",
      });
    }
  });

  test("스킴을 쓴 점 없는 호스트는 서버가 판단하도록 통과시킨다", () => {
    expect(normalizeUrl("http://localhost:3000/")).toEqual({
      ok: true,
      url: "http://localhost:3000/",
    });
  });

  test("주소 형식이 아닌 입력은 형식 오류로 알린다", () => {
    for (const raw of ["지난주에 본 인덱스 글", "not a url", "abc"]) {
      const result = normalizeUrl(raw);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.message).toContain("웹 페이지 주소 형식이 아니에요");
    }
  });
});
