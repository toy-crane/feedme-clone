import { describe, expect, test } from "vitest";

import { normalizeUrl } from "./normalize-url";

describe("normalizeUrl", () => {
  test("http/https 주소는 그대로 통과한다", () => {
    expect(normalizeUrl("https://stephango.com/saw")).toEqual({
      ok: true,
      url: "https://stephango.com/saw",
    });
  });

  test("스킴이 없고 호스트에 점이 있으면 https를 붙인다", () => {
    expect(normalizeUrl("example.com/a")).toEqual({
      ok: true,
      url: "https://example.com/a",
    });
  });

  test.each([
    "ftp://example.com/a",
    "https://not a url",
    "https://localhostless",
    "localhost:3000",
    "just text",
    "https://",
  ])("형식 오류: %s", (raw) => {
    expect(normalizeUrl(raw)).toEqual({ ok: false, code: "format" });
  });

  test.each([
    "http://localhost:3000/admin",
    "http://127.0.0.1/",
    "http://10.1.2.3/",
    "http://192.168.0.5/",
    "http://169.254.169.254/latest",
    "http://172.16.0.1/",
    "http://[::1]/",
    "http://[::ffff:127.0.0.1]/",
    "http://[::ffff:169.254.169.254]/",
    "http://foo.localhost/",
  ])("내부망 주소: %s", (raw) => {
    expect(normalizeUrl(raw)).toEqual({ ok: false, code: "private" });
  });
});
