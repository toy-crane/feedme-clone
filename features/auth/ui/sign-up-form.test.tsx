import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  signUp: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push, refresh: h.refresh }) }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signUp: h.signUp } }),
}));

import { SignUpForm } from "./sign-up-form";

beforeEach(() => {
  h.push.mockReset();
  h.refresh.mockReset();
  h.signUp.mockReset();
  window.history.replaceState({}, "", "/auth/sign-up");
});

function fillAndSubmit(repeat = "secret1") {
  fireEvent.change(screen.getByLabelText("이메일"), { target: { value: "new@example.com" } });
  fireEvent.change(screen.getByLabelText("비밀번호"), { target: { value: "secret1" } });
  fireEvent.change(screen.getByLabelText("비밀번호 확인"), { target: { value: repeat } });
  fireEvent.submit(screen.getByRole("button", { name: "가입하기" }).closest("form")!);
}

test("비밀번호 확인이 다르면 요청 없이 안내한다", () => {
  render(<SignUpForm />);
  fillAndSubmit("different");
  expect(screen.getByRole("alert")).toHaveTextContent("비밀번호가 서로 달라요.");
  expect(h.signUp).not.toHaveBeenCalled();
});

test("가입과 동시에 로그인되면 next 경로(없으면 홈)로 간다", async () => {
  h.signUp.mockResolvedValue({ data: { session: { access_token: "t" } }, error: null });
  window.history.replaceState({}, "", "/auth/sign-up?next=/settings");
  render(<SignUpForm />);
  fillAndSubmit();
  await waitFor(() => expect(h.push).toHaveBeenCalledWith("/settings"));
  expect(h.signUp).toHaveBeenCalledWith({ email: "new@example.com", password: "secret1" });
  expect(h.refresh).toHaveBeenCalled();
});

test("next 쿼리가 없으면 홈으로 간다", async () => {
  h.signUp.mockResolvedValue({ data: { session: {} }, error: null });
  render(<SignUpForm />);
  fillAndSubmit();
  await waitFor(() => expect(h.push).toHaveBeenCalledWith("/"));
});

test("가입 오류는 코드에 맞는 문구로 보여 준다", async () => {
  h.signUp.mockResolvedValue({ data: { session: null }, error: { code: "user_already_exists" } });
  render(<SignUpForm />);
  fillAndSubmit();
  expect(await screen.findByRole("alert")).toHaveTextContent("이미 가입된 이메일이에요");
  expect(h.push).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "가입하기" })).toBeEnabled();
});

test("세션 없이 가입만 끝나면 이메일 확인 설정을 안내한다", async () => {
  h.signUp.mockResolvedValue({ data: { session: null }, error: null });
  render(<SignUpForm />);
  fillAndSubmit();
  expect(await screen.findByRole("alert")).toHaveTextContent("이메일 확인 설정");
  expect(h.push).not.toHaveBeenCalled();
});

test("요청 중에는 버튼이 '가입 중...'으로 막힌다", async () => {
  h.signUp.mockReturnValue(new Promise(() => {}));
  render(<SignUpForm />);
  fillAndSubmit();
  expect(await screen.findByRole("button", { name: "가입 중..." })).toBeDisabled();
});
