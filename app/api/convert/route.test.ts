// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";

import { FetchPageError } from "@/lib/fetch-page";

// vi.fn()이 던진 오류를 vitest가 테스트 실패로 보고하므로, 일반 함수로 감싸 위임한다.
type Handler = (url: string) => Promise<unknown>;
const state = vi.hoisted(() => ({ handler: null as null | Handler, calls: [] as string[] }));
vi.mock("@/lib/fetch-page", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/fetch-page")>()),
  fetchPage: (url: string) => {
    state.calls.push(url);
    return state.handler!(url);
  },
}));

import { POST } from "@/app/api/convert/route";

const HTML = `<html><head><title>글 제목</title><meta name="author" content="김저자"></head>
<body><article><h1>글 제목</h1><p>${"본문이 충분히 긴 문단입니다. ".repeat(15)}</p></article></body></html>`;

function call(body: unknown, raw = false) {
  return POST(
    new Request("http://localhost/api/convert", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: raw ? (body as string) : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  state.handler = null;
  state.calls = [];
});

function respondWith(handler: Handler) {
  state.handler = handler;
}

describe("POST /api/convert", () => {
  test("변환에 성공하면 제목, 저자, 본문, 주소를 돌려준다", async () => {
    respondWith(async () => ({ html: HTML, finalUrl: "https://example.com/final" }));
    const response = await call({ url: "example.com/post" });
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toMatchObject({
      title: "글 제목",
      author: "김저자",
      url: "https://example.com/post",
      domain: "example.com",
    });
    expect(data.markdown).toContain("본문이 충분히 긴 문단입니다.");
    expect(state.calls).toEqual(["https://example.com/post"]);
  });

  test("주소가 잘못되면 가져오지 않고 invalid-url로 답한다", async () => {
    const response = await call({ url: "ftp://example.com" });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: "invalid-url" });
    expect(state.calls).toEqual([]);
  });

  test("content-length 없이 보낸 큰 본문도 상한을 넘으면 읽다가 거부한다", async () => {
    let pulled = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(new TextEncoder().encode("x".repeat(4096)));
        if (pulled > 1000) controller.close();
      },
    });
    const response = await POST(
      new Request("http://localhost/api/convert", {
        method: "POST",
        body,
        // @ts-expect-error Node의 fetch는 스트림 본문에 duplex가 필요하다.
        duplex: "half",
      }),
    );
    expect(response.status).toBe(400);
    expect(pulled).toBeLessThan(10);
    expect(state.calls).toEqual([]);
  });

  test("JSON이 아니거나 url이 문자열이 아니면 invalid-url이다", async () => {
    expect((await call("{", true)).status).toBe(400);
    expect((await call({ url: 3 })).status).toBe(400);
    expect((await call({ url: "https://a.com/" + "x".repeat(3000) })).status).toBe(400);
  });

  test.each([
    ["blocked", 400],
    ["unreachable", 502],
    ["http-error", 502],
    ["timeout", 504],
    ["not-html", 422],
    ["too-large", 422],
    ["too-many-redirects", 502],
  ] as const)("가져오기 오류 %s를 %i로 바꿔 답한다", async (code, status) => {
    respondWith(async () => {
      throw new FetchPageError(code);
    });
    const response = await call({ url: "https://example.com/" });
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ code });
  });

  test("본문이 비면 empty로 답한다", async () => {
    respondWith(async () => ({
      html: "<html><body><div id='root'></div></body></html>",
      finalUrl: "https://example.com/",
    }));
    const response = await call({ url: "https://example.com/" });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ code: "empty" });
  });

  test("예상하지 못한 오류는 내부 사정을 드러내지 않고 internal로 답한다", async () => {
    respondWith(async () => {
      throw new Error("secret detail");
    });
    const response = await call({ url: "https://example.com/" });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: "internal" });
  });
});
