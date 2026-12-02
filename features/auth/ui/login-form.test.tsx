import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  signIn: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push, refresh: h.refresh }) }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signInWithPassword: h.signIn } }),
}));

import { LoginForm } from "./login-form";

beforeEach(() => {
  h.push.mockReset();
  h.refresh.mockReset();
  h.signIn.mockReset();
  window.history.replaceState({}, "", "/auth/login");
});

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText("이메일"), { target: { value: "me@example.com" } });
  fireEvent.change(screen.getByLabelText("비밀번호"), { target: { value: "secret1" } });
  fireEvent.submit(screen.getByRole("button", { name: "로그인" }).closest("form")!);
}

test("로그인에 성공하면 홈으로 가고 서버 화면을 새로고친다", async () => {
  h.signIn.mockResolvedValue({ error: null });
  render(<LoginForm />);
  fillAndSubmit();
  await waitFor(() => expect(h.push).toHaveBeenCalledWith("/"));
  expect(h.signIn).toHaveBeenCalledWith({ email: "me@example.com", password: "secret1" });
  expect(h.refresh).toHaveBeenCalled();
});

test("next 쿼리가 안전한 경로면 그곳으로 가고, 외부 주소면 홈으로 간다", async () => {
  h.signIn.mockResolvedValue({ error: null });
  window.history.replaceState({}, "", "/auth/login?next=/saved");
  const { unmount } = render(<LoginForm />);
  fillAndSubmit();
  await waitFor(() => expect(h.push).toHaveBeenCalledWith("/saved"));
  unmount();

  h.push.mockReset();
  window.history.replaceState({}, "", "/auth/login?next=//evil.example");
  render(<LoginForm />);
  fillAndSubmit();
  await waitFor(() => expect(h.push).toHaveBeenCalledWith("/"));
});

test("로그인에 실패하면 안내 문구를 보이고 다시 시도할 수 있다", async () => {
  h.signIn.mockResolvedValue({ error: { code: "invalid_credentials" } });
  render(<LoginForm />);
  fillAndSubmit();
  expect(await screen.findByRole("alert")).toHaveTextContent("이메일 또는 비밀번호가 올바르지 않아요.");
  expect(h.push).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "로그인" })).toBeEnabled();
});

test("요청 중에는 버튼이 막히고 '로그인 중...'으로 바뀐다", async () => {
  h.signIn.mockReturnValue(new Promise(() => {}));
  render(<LoginForm />);
  fillAndSubmit();
  expect(await screen.findByRole("button", { name: "로그인 중..." })).toBeDisabled();
});
