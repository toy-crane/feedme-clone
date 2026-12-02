import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({
  getClaims: vi.fn(),
  profile: { data: null as unknown },
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: h.getClaims },
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => h.profile }) }),
    }),
  }),
}));
vi.mock("@/features/profile/ui/settings-form", () => ({
  SettingsForm: (p: { userId: string; email: string; displayName: string }) => (
    <div data-testid="form">{`${p.userId}|${p.email}|${p.displayName}`}</div>
  ),
}));

import SettingsPage from "./page";

beforeEach(() => {
  h.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  h.profile = { data: null };
});

test("로그인하지 않았으면 로그인 화면으로 보낸다", async () => {
  h.getClaims.mockResolvedValue({ data: null });
  await expect(SettingsPage()).rejects.toThrow("REDIRECT:/auth/login?next=/settings");
});

test("내 프로필의 이메일과 표시 이름을 폼에 채워 준다", async () => {
  h.profile = { data: { email: "me@example.com", display_name: "민지" } };
  render(await SettingsPage());
  expect(screen.getByRole("heading", { name: "설정" })).toBeInTheDocument();
  expect(screen.getByTestId("form")).toHaveTextContent("u1|me@example.com|민지");
});

test("프로필을 못 읽거나 값이 비어 있으면 빈 문자열로 채운다", async () => {
  render(await SettingsPage());
  expect(screen.getByTestId("form")).toHaveTextContent("u1||");

  h.profile = { data: { email: "me@example.com", display_name: null } };
  render(await SettingsPage());
  expect(screen.getAllByTestId("form")[1]).toHaveTextContent("u1|me@example.com|");
});
