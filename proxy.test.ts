// @vitest-environment node
import { NextRequest, NextResponse } from "next/server";
import { expect, test, vi } from "vitest";

const updateSession = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/update-session", () => ({ updateSession }));

import { config, proxy } from "./proxy";

test("요청을 세션 갱신에 넘기고 그 응답을 돌려준다", async () => {
  const response = NextResponse.next();
  updateSession.mockResolvedValue(response);
  const request = new NextRequest("http://localhost/saved");
  expect(await proxy(request)).toBe(response);
  expect(updateSession).toHaveBeenCalledWith(request);
});

test("정적 파일과 이미지 경로는 matcher에서 뺀다", () => {
  expect(config.matcher).toHaveLength(1);
  expect(config.matcher[0]).toContain("_next/static");
  expect(config.matcher[0]).toContain("favicon.ico");
});
