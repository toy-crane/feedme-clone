import { expect, test } from "vitest";

import { isProtectedPath } from "./protected-paths";

test("설정과 저장한 글 화면은 로그인을 요구한다", () => {
  expect(isProtectedPath("/settings")).toBe(true);
  expect(isProtectedPath("/saved")).toBe(true);
  expect(isProtectedPath("/saved/12")).toBe(true);
});

test("변환 화면과 로그인 화면은 로그인 없이 열린다", () => {
  expect(isProtectedPath("/")).toBe(false);
  expect(isProtectedPath("/auth/login")).toBe(false);
  expect(isProtectedPath("/savedfoo")).toBe(false);
});
