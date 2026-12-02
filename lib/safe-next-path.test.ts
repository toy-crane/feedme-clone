import { expect, test } from "vitest";

import { safeNextPath } from "./safe-next-path";

const origin = "https://app.example";

test("같은 출처의 경로는 쿼리와 해시까지 그대로 돌려준다", () => {
  expect(safeNextPath("/saved?page=2#top", "/", origin)).toBe("/saved?page=2#top");
});

test("문자열이 아니거나 /로 시작하지 않으면 대체 경로를 쓴다", () => {
  expect(safeNextPath(undefined, "/home", origin)).toBe("/home");
  expect(safeNextPath(42, "/home", origin)).toBe("/home");
  expect(safeNextPath("saved", "/home", origin)).toBe("/home");
  expect(safeNextPath("https://evil.example", "/home", origin)).toBe("/home");
});

test("다른 출처로 빠지는 //host 형태는 막는다", () => {
  expect(safeNextPath("//evil.example/path", "/", origin)).toBe("/");
});

test("출처를 해석할 수 없으면 대체 경로를 쓴다", () => {
  expect(safeNextPath("/saved", "/", "not a url")).toBe("/");
});

test("출처를 주지 않으면 현재 창의 출처를 쓴다", () => {
  expect(safeNextPath("/settings")).toBe("/settings");
  expect(safeNextPath("nope")).toBe("/");
});
