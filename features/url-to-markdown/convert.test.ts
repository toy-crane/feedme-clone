// @vitest-environment node
import { describe, expect, test } from "vitest";

import { convertUrl, type ConvertDeps } from "./convert";

const ARTICLE = `<!doctype html><html><head><title>Use the saw, fear the saw</title>
<meta name="author" content="Steph Ango"></head><body>
<nav>menu menu</nav>
<article><h1>Use the saw, fear the saw</h1>
<p>Some intro paragraph that is long enough to count as real content for the extractor, with a <a href="https://example.com/x">link</a>.</p>
<h2>Section</h2><p>Second paragraph with enough words to look like an article body and keep the extractor happy and confident.</p>
<ul><li>one</li><li>two</li></ul>
<pre><code>const a = 1;</code></pre>
<script>alert(1)</script><p onclick="steal()">clicky paragraph with text that should stay as plain text only.</p>
</article></body></html>`;

const NO_AUTHOR = `<!doctype html><html><head><title>Learn</title></head><body><main><h1>Learn</h1>
<p>Welcome to the docs. This page has enough content to be extracted but nobody signed it at all, so no author.</p>
<p>Another paragraph explaining things in a reasonably long way so that extraction is stable here.</p></main></body></html>`;

function html(body: string, init: ResponseInit = {}): Response {
  return new Response(body, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
    ...init,
  });
}

function deps(fetchImpl: ConvertDeps["fetch"], extra: Partial<ConvertDeps> = {}): ConvertDeps {
  return { fetch: fetchImpl, lookup: async () => ["93.184.216.34"], ...extra };
}

describe("convertUrl", () => {
  test("AC1: 제목, 저자, Markdown 본문을 돌려준다", async () => {
    const r = await convertUrl("https://stephango.com/saw", deps(async () => html(ARTICLE)));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.title).toBe("Use the saw, fear the saw");
    expect(r.author).toBe("Steph Ango");
    expect(r.markdown).toContain("Second paragraph");
    expect(r.markdown).toContain("[link](https://example.com/x)");
    expect(r.markdown).toContain("const a = 1;");
  });

  test("AC3: 저자가 없어도 오류가 아니다", async () => {
    const r = await convertUrl("https://react.dev/learn", deps(async () => html(NO_AUTHOR)));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.title).toBe("Learn");
      expect(r.author).toBe("");
    }
  });

  test("AC13 형식: 잘못된 주소는 가져오기 전에 거른다", async () => {
    let called = false;
    const r = await convertUrl("https://not a url", deps(async () => { called = true; return html(""); }));
    expect(r).toEqual({ ok: false, code: "format" });
    expect(called).toBe(false);
  });

  test("AC13 내부망: 주소가 내부망이면 가져오지 않는다", async () => {
    let called = false;
    const r = await convertUrl("http://localhost:3000/x", deps(async () => { called = true; return html(""); }));
    expect(r).toEqual({ ok: false, code: "private" });
    expect(called).toBe(false);
  });

  test("AC13 내부망: 호스트 이름이 내부 IP로 풀리면 거부한다", async () => {
    const r = await convertUrl(
      "https://sneaky.example.com/",
      deps(async () => html(ARTICLE), { lookup: async () => ["10.0.0.5"] })
    );
    expect(r).toEqual({ ok: false, code: "private" });
  });

  test("AC13 내부망: 리다이렉트가 내부망으로 가면 거부한다", async () => {
    const r = await convertUrl(
      "https://example.com/",
      deps(async () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } }))
    );
    expect(r).toEqual({ ok: false, code: "private" });
  });

  test("AC13 서버에 닿지 않음", async () => {
    const r = await convertUrl("https://example.invalid/", deps(async () => { throw new TypeError("fetch failed"); }));
    expect(r).toEqual({ ok: false, code: "unreachable" });
  });

  test("AC13 DNS 조회 실패도 서버에 닿지 않음", async () => {
    const r = await convertUrl(
      "https://example.invalid/",
      deps(async () => html(ARTICLE), { lookup: async () => { throw new Error("ENOTFOUND"); } })
    );
    expect(r).toEqual({ ok: false, code: "unreachable" });
  });

  test("AC13 차단·오류 응답(4xx/5xx)", async () => {
    const r403 = await convertUrl("https://www.nytimes.com/", deps(async () => html("Please enable JS", { status: 403 })));
    expect(r403).toEqual({ ok: false, code: "blocked" });
    const r500 = await convertUrl("https://example.com/", deps(async () => html("oops", { status: 500 })));
    expect(r500).toEqual({ ok: false, code: "blocked" });
  });

  test("AC13 HTML이 아닌 응답", async () => {
    const r = await convertUrl(
      "https://files.example.com/report",
      deps(async () => new Response("%PDF", { headers: { "content-type": "application/pdf" } }))
    );
    expect(r).toEqual({ ok: false, code: "nothtml" });
  });

  test("AC13 시간 초과", async () => {
    const r = await convertUrl(
      "https://slow.example.com/",
      deps(
        (_input, init) =>
          new Promise((_, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(new DOMException("aborted", "TimeoutError"))
            );
          }),
        { timeoutMs: 20 }
      )
    );
    expect(r).toEqual({ ok: false, code: "timeout" });
  });

  test("AC13 본문이 너무 큼: content-length", async () => {
    const r = await convertUrl(
      "https://huge.example.com/",
      deps(async () => html("x", { headers: { "content-type": "text/html", "content-length": String(6 * 1024 * 1024) } }))
    );
    expect(r).toEqual({ ok: false, code: "toolarge" });
  });

  test("AC13 본문이 너무 큼: 스트림이 한도를 넘음", async () => {
    const r = await convertUrl(
      "https://huge.example.com/",
      deps(async () => html("a".repeat(2000)), { maxBytes: 1000 })
    );
    expect(r).toEqual({ ok: false, code: "toolarge" });
  });

  test("AC13 본문을 찾지 못함", async () => {
    const r = await convertUrl(
      "https://spa.example.com/",
      deps(async () => html("<html><head><title>App</title></head><body><div id='root'></div><script>x()</script></body></html>"))
    );
    expect(r).toEqual({ ok: false, code: "nocontent" });
  });

  test("EUC-KR 등 UTF-8이 아닌 인코딩도 선언된 charset으로 읽는다", async () => {
    const euckr = new Uint8Array([0xb0, 0xa1, 0xb3, 0xaa, 0xb4, 0xd9]); // 가나다
    const head = new TextEncoder().encode(
      '<html><head><meta charset="euc-kr"><title>'
    );
    const tail = new TextEncoder().encode(
      "</title></head><body><article><p>본문 문단이 충분히 길어야 추출됩니다. 이 문장은 길이를 채우기 위한 문장입니다 정말로요.</p></article></body></html>"
    );
    const body = new Uint8Array([...head, ...euckr, ...tail]);
    const r = await convertUrl(
      "https://kr.example.com/",
      deps(async () => new Response(body, { headers: { "content-type": "text/html" } }))
    );
    expect(r.ok && r.title).toBe("가나다");
  });
});
