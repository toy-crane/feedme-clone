// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";

type Cookie = { name: string; value: string; options?: object };
type Options = { cookies: { getAll: () => Cookie[]; setAll: (c: Cookie[]) => void } };

const h = vi.hoisted(() => ({
  getClaims: vi.fn(),
  options: undefined as unknown,
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (_url: string, _key: string, options: unknown) => {
    h.options = options;
    return { auth: { getClaims: h.getClaims } };
  },
}));

import { updateSession } from "./update-session";

const request = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost${path}`, cookie ? { headers: { cookie } } : undefined);

beforeEach(() => h.getClaims.mockReset());

test("로그인한 사용자는 보호된 경로를 그대로 지나간다", async () => {
  h.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  const response = await updateSession(request("/saved"));
  expect(response.headers.get("location")).toBeNull();
  expect(response.status).toBe(200);
});

test("로그인하지 않아도 보호되지 않은 경로는 지나간다", async () => {
  h.getClaims.mockResolvedValue({ data: null });
  const response = await updateSession(request("/"));
  expect(response.headers.get("location")).toBeNull();
});

test("로그인하지 않고 보호된 경로에 가면 원래 주소를 달고 로그인으로 보낸다", async () => {
  h.getClaims.mockResolvedValue({ data: { claims: null } });
  const response = await updateSession(request("/saved/3?x=1"));
  expect(response.status).toBe(307);
  const location = new URL(response.headers.get("location")!);
  expect(location.pathname).toBe("/auth/login");
  expect(location.searchParams.get("next")).toBe("/saved/3?x=1");
});

test("요청에 실린 쿠키를 Supabase 클라이언트에 넘긴다", async () => {
  h.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  await updateSession(request("/", "sb=abc"));
  expect((h.options as Options).cookies.getAll()).toEqual([{ name: "sb", value: "abc" }]);
});

test("갱신된 세션 쿠키는 통과 응답과 리디렉션 응답에 모두 실린다", async () => {
  const refresh = () =>
    (h.options as Options).cookies.setAll([{ name: "sb", value: "new", options: { path: "/" } }]);

  h.getClaims.mockImplementation(async () => {
    refresh();
    return { data: { claims: { sub: "u1" } } };
  });
  const passed = await updateSession(request("/saved"));
  expect(passed.cookies.get("sb")?.value).toBe("new");

  h.getClaims.mockImplementation(async () => {
    refresh();
    return { data: null };
  });
  const redirected = await updateSession(request("/settings"));
  expect(redirected.status).toBe(307);
  expect(redirected.cookies.get("sb")?.value).toBe("new");
});
