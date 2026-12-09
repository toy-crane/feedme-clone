import { expect, test } from "vitest";

import { normalizeUrl } from "./normalize-url";

test("https를 생략하면 붙여 준다", () => {
  expect(normalizeUrl("example.com")).toBe("https://example.com/");
  expect(normalizeUrl("  stephango.com/saw ")).toBe("https://stephango.com/saw");
});

test("http와 https 주소는 그대로 받는다", () => {
  expect(normalizeUrl("http://example.com/a")).toBe("http://example.com/a");
  expect(normalizeUrl("https://example.com:8080/a")).toBe(
    "https://example.com:8080/a"
  );
});

test.each(["", "   ", "ftp://example.com", "javascript:alert(1)", "mailto:a@b.co", "hello world", "hello", "data:text/html,hi"])(
  "받을 수 없는 입력 %j는 null이다",
  (input) => {
    expect(normalizeUrl(input)).toBeNull();
  }
);
