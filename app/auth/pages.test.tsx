import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

vi.mock("@/features/auth/ui/login-form", () => ({ LoginForm: () => <div>로그인 폼</div> }));
vi.mock("@/features/auth/ui/sign-up-form", () => ({ SignUpForm: () => <div>가입 폼</div> }));

import LoginPage from "./login/page";
import SignUpPage from "./sign-up/page";

test("로그인 페이지는 로그인 폼을 보여 준다", () => {
  render(<LoginPage />);
  expect(screen.getByText("로그인 폼")).toBeInTheDocument();
});

test("가입 페이지는 가입 폼을 보여 준다", () => {
  render(<SignUpPage />);
  expect(screen.getByText("가입 폼")).toBeInTheDocument();
});
