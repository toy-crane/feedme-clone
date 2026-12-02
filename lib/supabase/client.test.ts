import { afterEach, expect, test, vi } from "vitest";

const createBrowserClient = vi.hoisted(() => vi.fn(() => ({ kind: "browser" })));
vi.mock("@supabase/ssr", () => ({ createBrowserClient }));

import { createClient } from "./client";

afterEach(() => vi.unstubAllEnvs());

test("공개 URL과 publishable 키로 브라우저 클라이언트를 만든다", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pk_test");
  expect(createClient()).toEqual({ kind: "browser" });
  expect(createBrowserClient).toHaveBeenCalledWith("https://x.supabase.co", "pk_test");
});
