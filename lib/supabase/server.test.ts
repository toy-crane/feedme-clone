// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({
  store: { getAll: vi.fn(), set: vi.fn() },
  createServerClient: vi.fn<(...args: unknown[]) => unknown>(() => ({ kind: "server" })),
}));
vi.mock("next/headers", () => ({ cookies: async () => h.store }));
vi.mock("@supabase/ssr", () => ({ createServerClient: h.createServerClient }));

import { createClient } from "./server";

type Cookies = {
  getAll: () => unknown;
  setAll: (c: { name: string; value: string; options?: object }[]) => void;
};

async function cookiesOption(): Promise<Cookies> {
  await createClient();
  const options = h.createServerClient.mock.calls.at(-1)![2] as { cookies: Cookies };
  return options.cookies;
}

beforeEach(() => {
  h.store.getAll.mockReset();
  h.store.set.mockReset();
});

test("요청의 쿠키를 읽어 서버 클라이언트에 넘긴다", async () => {
  h.store.getAll.mockReturnValue([{ name: "sb", value: "1" }]);
  const cookies = await cookiesOption();
  expect(cookies.getAll()).toEqual([{ name: "sb", value: "1" }]);
});

test("갱신된 쿠키를 저장소에 쓴다", async () => {
  const cookies = await cookiesOption();
  cookies.setAll([{ name: "sb", value: "2", options: { path: "/" } }]);
  expect(h.store.set).toHaveBeenCalledWith("sb", "2", { path: "/" });
});

test("서버 컴포넌트에서 쿠키를 쓸 수 없어도 오류를 삼킨다", async () => {
  h.store.set.mockImplementation(() => {
    throw new Error("read-only");
  });
  const cookies = await cookiesOption();
  expect(() => cookies.setAll([{ name: "sb", value: "2" }])).not.toThrow();
});
