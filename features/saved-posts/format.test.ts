import { expect, test } from "vitest";

import { postDomain, postMeta, savedDateLabel } from "./format";

// 저장한 시각은 DB가 UTC로 내려 준다. 사용자 시간대의 월·일로 보여 준다.
const at = (month: number, day: number) => new Date(2026, month - 1, day, 12).toISOString();

test("저장한 날짜는 월과 일로 보인다", () => {
  expect(savedDateLabel(at(12, 2))).toBe("12월 2일");
  expect(savedDateLabel(at(1, 9))).toBe("1월 9일");
});

test("원본 주소는 도메인으로 줄여 보이고 www는 뗀다", () => {
  expect(postDomain("https://react.dev/learn")).toBe("react.dev");
  expect(postDomain("https://www.example.com/a/b?x=1")).toBe("example.com");
});

test("주소를 읽을 수 없으면 입력한 문자열을 그대로 보인다", () => {
  expect(postDomain("not a url")).toBe("not a url");
});

test("목록 한 줄은 저자, 도메인, 저장한 날짜를 가운뎃점으로 잇는다", () => {
  expect(
    postMeta({ author: "김서연", url: "https://blog.seoyeon-kim.dev/rsc", savedAt: at(11, 28) })
  ).toBe("김서연 · blog.seoyeon-kim.dev · 11월 28일");
});

test("저자가 없으면 저자 자리 없이 도메인과 날짜만 보인다", () => {
  expect(postMeta({ author: "", url: "https://react.dev/learn", savedAt: at(12, 2) })).toBe(
    "react.dev · 12월 2일"
  );
});
