import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

const getClaims = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims } }),
}));
vi.mock("./home-converter", () => ({
  HomeConverter: ({ userId }: { userId: string | null }) => (
    <div data-testid="converter">{userId ?? "anonymous"}</div>
  ),
}));

import Home from "./page";

test("소개 문구와 변환기를 보여 주고, 로그인한 사용자의 id를 넘긴다", async () => {
  getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  render(await Home());
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Markdown으로 바꿔");
  expect(screen.getByTestId("converter")).toHaveTextContent("u1");
});

test("로그인하지 않았으면 userId 없이 변환기를 보여 준다", async () => {
  getClaims.mockResolvedValue({ data: null });
  render(await Home());
  expect(screen.getByTestId("converter")).toHaveTextContent("anonymous");
});
