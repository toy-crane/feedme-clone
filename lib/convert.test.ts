// @vitest-environment node
import { describe, expect, test } from "vitest";

import { ConvertError, htmlToDocument } from "@/lib/convert";

const ARTICLE = `<!doctype html><html><head>
<title>Use the saw, fear the saw | Test Site</title>
<meta name="author" content="Steph Ango">
<meta property="og:title" content="Use the saw, fear the saw">
</head><body>
<nav><a href="/">Home</a><a href="/about">About</a></nav>
<article>
<h1>Use the saw, fear the saw</h1>
<p>Power tools reward respect. A saw is only dangerous when you stop paying attention to it, and that applies to any tool you use every day.</p>
<h2>Keep a steady hand</h2>
<ul><li>Measure twice</li><li>Cut once</li></ul>
<p>Read the <a href="https://example.com/manual">manual</a> before you start. It takes ten minutes and saves you a trip to the hospital, which is a fair trade.</p>
<pre><code class="language-js">const cut = measure() * 2;</code></pre>
<p>Then wash your hands, put the saw away, and stop for the day. Fatigue causes more accidents than ignorance does in most workshops.</p>
</article>
<footer>Copyright 2026 Subscribe to our newsletter</footer>
<script>window.evil = 1</script>
</body></html>`;

describe("htmlToDocument", () => {
  test("제목, 저자, 본문 Markdown을 뽑고 메뉴와 푸터는 뺀다", async () => {
    const doc = await htmlToDocument(ARTICLE, "https://example.com/saw");
    expect(doc.title).toBe("Use the saw, fear the saw");
    expect(doc.author).toBe("Steph Ango");
    expect(doc.domain).toBe("example.com");
    expect(doc.markdown).toContain("## Keep a steady hand");
    expect(doc.markdown).toMatch(/^- Measure twice/m);
    expect(doc.markdown).toContain("[manual](https://example.com/manual)");
    expect(doc.markdown).toContain("const cut = measure() * 2;");
    expect(doc.markdown).not.toContain("Subscribe to our newsletter");
    expect(doc.markdown).not.toContain("window.evil");
  });

  test("저자가 없으면 빈 문자열이다", async () => {
    const html = ARTICLE.replace('<meta name="author" content="Steph Ango">', "");
    const doc = await htmlToDocument(html, "https://example.com/saw");
    expect(doc.author).toBe("");
  });

  test("제목이 없으면 도메인을 제목으로 쓴다", async () => {
    const html = `<html><body><article><p>${"본문이 충분히 긴 문단입니다. ".repeat(12)}</p></article></body></html>`;
    const doc = await htmlToDocument(html, "https://blog.example.com/x");
    expect(doc.title).toBe("blog.example.com");
  });

  test("본문이 비어 있으면 empty 오류를 던진다", async () => {
    const html = "<html><head><title>앱</title></head><body><div id='root'></div></body></html>";
    await expect(htmlToDocument(html, "https://app.example.com/")).rejects.toMatchObject({
      name: "ConvertError",
      code: "empty",
    });
    expect(new ConvertError("empty")).toBeInstanceOf(Error);
  });
});
