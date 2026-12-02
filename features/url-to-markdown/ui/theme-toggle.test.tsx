import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({ resolvedTheme: "light", setTheme: vi.fn() }));
vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: h.resolvedTheme, setTheme: h.setTheme }),
}));

import { ThemeToggle } from "./theme-toggle";

beforeEach(() => h.setTheme.mockReset());

test("라이트 모드에서 누르면 다크로 바꾼다", () => {
  h.resolvedTheme = "light";
  render(<ThemeToggle />);
  fireEvent.click(screen.getByRole("button", { name: "다크모드 전환" }));
  expect(h.setTheme).toHaveBeenCalledWith("dark");
});

test("다크 모드에서 누르면 라이트로 바꾼다", () => {
  h.resolvedTheme = "dark";
  render(<ThemeToggle />);
  fireEvent.click(screen.getByRole("button", { name: "다크모드 전환" }));
  expect(h.setTheme).toHaveBeenCalledWith("light");
});
