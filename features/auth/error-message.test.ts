import { expect, test } from "vitest";

import { authErrorMessage } from "./error-message";

test("알려진 오류 코드는 그에 맞는 안내 문구를 돌려준다", () => {
  expect(authErrorMessage({ code: "invalid_credentials" })).toContain("올바르지 않아요");
  expect(authErrorMessage({ code: "user_already_exists" })).toContain("이미 가입된 이메일");
  expect(authErrorMessage({ code: "email_exists" })).toContain("이미 가입된 이메일");
  expect(authErrorMessage({ code: "weak_password" })).toContain("6자 이상");
  expect(authErrorMessage({ code: "over_request_rate_limit" })).toContain("너무 많아요");
});

test("모르는 코드, 코드 없음, 오류 없음은 공통 문구를 돌려준다", () => {
  const fallback = "문제가 생겼어요. 잠시 뒤에 다시 시도해 주세요.";
  expect(authErrorMessage({ code: "something_else" })).toBe(fallback);
  expect(authErrorMessage({})).toBe(fallback);
  expect(authErrorMessage(null)).toBe(fallback);
  expect(authErrorMessage(undefined)).toBe(fallback);
});
