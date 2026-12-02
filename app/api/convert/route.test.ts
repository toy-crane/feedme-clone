// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

const convertUrl = vi.hoisted(() => vi.fn());
vi.mock("@/features/url-to-markdown/convert", () => ({ convertUrl }));

import { POST } from "./route";

const post = (body: string) =>
  POST(new Request("http://localhost/api/convert", { method: "POST", body }));

beforeEach(() => convertUrl.mockReset());

test("받은 URL을 변환하고 결과를 JSON으로 돌려준다", async () => {
  convertUrl.mockResolvedValue({ ok: true, title: "t" });
  const response = await post(JSON.stringify({ url: "https://a.example" }));
  expect(convertUrl).toHaveBeenCalledWith("https://a.example");
  expect(await response.json()).toEqual({ ok: true, title: "t" });
});

test("url이 문자열이 아니면 빈 문자열로 변환을 시도한다", async () => {
  convertUrl.mockResolvedValue({ ok: false, code: "format" });
  await post(JSON.stringify({ url: 123 }));
  expect(convertUrl).toHaveBeenCalledWith("");
});

test("본문이 JSON이 아니면 변환하지 않고 format 오류를 돌려준다", async () => {
  const response = await post("{not json");
  expect(convertUrl).not.toHaveBeenCalled();
  expect(await response.json()).toEqual({ ok: false, code: "format" });
});
