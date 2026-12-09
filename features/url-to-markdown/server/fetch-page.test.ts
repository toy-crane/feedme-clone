// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";

import { convertHtml } from "./convert-page";
import { fetchPage } from "./fetch-page";

const PUBLIC = "http://93.184.216.34/";

afterEach(() => vi.unstubAllGlobals());

function stubFetch(...responses: Response[]) {
  const mock = vi.fn();
  responses.forEach((r) => mock.mockResolvedValueOnce(r));
  vi.stubGlobal("fetch", mock);
  return mock;
}

test("로컬 주소로 가는 리다이렉트는 따라가지 않고 실패한다", async () => {
  const mock = stubFetch(
    new Response(null, { status: 302, headers: { location: "http://127.0.0.1/admin" } })
  );
  await expect(fetchPage(PUBLIC)).rejects.toMatchObject({ code: "BLOCKED_HOST" });
  expect(mock).toHaveBeenCalledTimes(1);
});

test("로컬 주소는 요청 자체를 보내지 않는다", async () => {
  const mock = stubFetch();
  await expect(fetchPage("http://localhost:3000/")).rejects.toMatchObject({
    code: "BLOCKED_HOST",
  });
  expect(mock).not.toHaveBeenCalled();
});

test("4xx·5xx는 FETCH_FAILED다", async () => {
  stubFetch(new Response("no", { status: 403 }));
  await expect(fetchPage(PUBLIC)).rejects.toMatchObject({ code: "FETCH_FAILED" });
});

test("HTML이 아니면 NOT_HTML이다", async () => {
  stubFetch(new Response("%PDF", { headers: { "content-type": "application/pdf" } }));
  await expect(fetchPage(PUBLIC)).rejects.toMatchObject({ code: "NOT_HTML" });
});

test("공개 주소 리다이렉트는 따라가 HTML을 돌려준다", async () => {
  stubFetch(
    new Response(null, { status: 301, headers: { location: "/next" } }),
    new Response("<p>hi</p>", { headers: { "content-type": "text/html" } })
  );
  const page = await fetchPage(PUBLIC);
  expect(page.html).toBe("<p>hi</p>");
  expect(page.finalUrl).toBe("http://93.184.216.34/next");
});

test("본문이 5MB를 넘으면 TOO_LARGE다", async () => {
  stubFetch(
    new Response("a".repeat(5 * 1024 * 1024 + 1), {
      headers: { "content-type": "text/html" },
    })
  );
  await expect(fetchPage(PUBLIC)).rejects.toMatchObject({ code: "TOO_LARGE" });
});

test("HTML에서 제목·저자·Markdown을 뽑는다", async () => {
  const html = `<html><head><title>글 제목</title><meta name="author" content="홍길동"></head>
    <body><article><h1>글 제목</h1><p>첫 문단입니다. ${"본문 ".repeat(60)}</p><p>둘째 문단.</p></article></body></html>`;
  const page = await convertHtml(html, "https://example.com/a");
  expect(page.title).toBe("글 제목");
  expect(page.author).toBe("홍길동");
  expect(page.markdown).toContain("첫 문단입니다");
});

test("본문이 없으면 NO_CONTENT다", async () => {
  await expect(convertHtml("<html><body></body></html>", "https://example.com/")).rejects.toMatchObject({
    code: "NO_CONTENT",
  });
});
