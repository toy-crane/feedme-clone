// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";

// 로그인 여부와 DB 호출만 흉내 낸다. 실제 저장과 RLS는 Supabase에서 따로 확인한다.
const state = vi.hoisted(() => ({ claims: null as null | { sub: string }, from: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
    from: state.from,
  }),
}));

import { POST } from "@/app/api/saved/route";

const DOC = {
  title: "글 제목",
  author: "",
  url: "https://example.com/post",
  domain: "example.com",
  markdown: "본문",
};

function call(body: unknown) {
  return POST(
    new Request("http://localhost/api/saved", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  state.claims = null;
  state.from.mockReset();
});

describe("POST /api/saved", () => {
  test("로그인하지 않았거나 세션이 만료됐으면 401을 돌려주고 DB에 닿지 않는다", async () => {
    const response = await call(DOC);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: "unauthenticated" });
    expect(state.from).not.toHaveBeenCalled();
  });

  test("변환 결과 모양이 아니면 400을 돌려주고 DB에 닿지 않는다", async () => {
    state.claims = { sub: "user-1" };
    expect((await call({ ...DOC, url: "javascript:alert(1)" })).status).toBe(400);
    expect((await call("{깨진 JSON")).status).toBe(400);
    expect(state.from).not.toHaveBeenCalled();
  });
});
