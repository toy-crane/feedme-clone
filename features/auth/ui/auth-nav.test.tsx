import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

const getClaims = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims } }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: {} }) }));

import { AuthNav } from "./auth-nav";

test("로그인하지 않았으면 로그인 링크만 보인다", async () => {
  getClaims.mockResolvedValue({ data: null });
  render(await AuthNav());
  expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/auth/login");
  expect(screen.queryByRole("link", { name: "저장한 글" })).toBeNull();
  expect(screen.queryByRole("button", { name: "로그아웃" })).toBeNull();
});

test("로그인했으면 저장한 글, 설정, 로그아웃이 보인다", async () => {
  getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  render(await AuthNav());
  expect(screen.getByRole("link", { name: "저장한 글" })).toHaveAttribute("href", "/saved");
  expect(screen.getByRole("link", { name: "설정" })).toHaveAttribute("href", "/settings");
  expect(screen.getByRole("button", { name: "로그아웃" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "로그인" })).toBeNull();
});
