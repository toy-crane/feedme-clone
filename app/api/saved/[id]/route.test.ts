// @vitest-environment node
import { expect, test, vi } from "vitest";

const from = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: async () => ({ data: null }) }, from }),
}));

import { DELETE } from "@/app/api/saved/[id]/route";

test("로그인하지 않았으면 401을 돌려주고 아무것도 지우지 않는다", async () => {
  const response = await DELETE(new Request("http://localhost/api/saved/x", { method: "DELETE" }), {
    params: Promise.resolve({ id: "0b6e4c1e-2f4f-4a52-9f43-0d6f7a1c2b3d" }),
  });
  expect(response.status).toBe(401);
  expect(from).not.toHaveBeenCalled();
});
