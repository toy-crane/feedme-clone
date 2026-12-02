// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";

// 주입한 의존성 없이 부르는 기본 경로(실제 fetch, 실제 DNS 조회)만 다룬다.
const dns = vi.hoisted(() => ({ lookup: vi.fn() }));
vi.mock("node:dns/promises", () => dns);

import { convertUrl } from "./convert";

const PAGE = `<!doctype html><html><head><title>Hello</title></head><body><main><h1>Hello</h1>
<p>This paragraph is long enough to be extracted as the main content of the page by the extractor.</p>
<p>Another paragraph that keeps the extraction stable for the test, with a few more words in it.</p></main></body></html>`;

afterEach(() => {
  vi.unstubAllGlobals();
  dns.lookup.mockReset();
});

function stubFetch(...responses: Response[]) {
  const fn = vi.fn();
  responses.forEach((r) => fn.mockResolvedValueOnce(r));
  vi.stubGlobal("fetch", fn);
  return fn;
}

const htmlResponse = (body: string, type = "text/html; charset=utf-8") =>
  new Response(body, { status: 200, headers: { "content-type": type } });

test("기본 의존성은 전역 fetch와 DNS 조회로 변환한다", async () => {
  dns.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
  const fetchFn = stubFetch(htmlResponse(PAGE));
  const result = await convertUrl("https://docs.example/hello");
  expect(result.ok).toBe(true);
  expect(dns.lookup).toHaveBeenCalledWith("docs.example", { all: true });
  expect(fetchFn.mock.calls[0][0]).toBe("https://docs.example/hello");
});

test("DNS가 사설 주소로 풀리면 가져오지 않고 private 오류를 돌려준다", async () => {
  dns.lookup.mockResolvedValue([{ address: "10.0.0.5", family: 4 }]);
  const fetchFn = stubFetch();
  expect(await convertUrl("https://internal.example/")).toEqual({ ok: false, code: "private" });
  expect(fetchFn).not.toHaveBeenCalled();
});

test("알 수 없는 charset 이름이어도 UTF-8로 읽어 변환한다", async () => {
  dns.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
  stubFetch(htmlResponse(PAGE, "text/html; charset=not-a-real-charset"));
  expect((await convertUrl("https://docs.example/hello")).ok).toBe(true);
});

test("http(s)가 아닌 주소로 리디렉션하면 format 오류를 돌려준다", async () => {
  dns.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
  stubFetch(new Response(null, { status: 302, headers: { location: "ftp://files.example/a" } }));
  expect(await convertUrl("https://docs.example/hello")).toEqual({ ok: false, code: "format" });
});

test("리디렉션이 끝없이 이어지면 unreachable 오류를 돌려준다", async () => {
  dns.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
  const loop = () => new Response(null, { status: 302, headers: { location: "https://docs.example/next" } });
  stubFetch(...Array.from({ length: 7 }, loop));
  expect(await convertUrl("https://docs.example/hello")).toEqual({ ok: false, code: "unreachable" });
});
