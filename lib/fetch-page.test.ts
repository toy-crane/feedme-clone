// @vitest-environment node
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import { FetchPageError, fetchPage } from "@/lib/fetch-page";

let server: Server;
let endlessClosed = false;
let base: string;

beforeAll(async () => {
  server = createServer((req, res) => {
    const path = req.url ?? "/";
    if (path === "/html") {
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end("<html><body>안녕</body></html>");
    } else if (path === "/gzip") {
      res.setHeader("content-type", "text/html");
      res.setHeader("content-encoding", "gzip");
      res.end(gzipSync("<p>zipped</p>"));
    } else if (path === "/json") {
      res.setHeader("content-type", "application/json");
      res.end("{}");
    } else if (path === "/404") {
      res.statusCode = 404;
      res.setHeader("content-type", "text/html");
      res.end("no");
    } else if (path === "/redirect") {
      res.statusCode = 302;
      res.setHeader("location", "/html");
      res.end();
    } else if (path === "/redirect-endless") {
      // 리다이렉트 응답의 본문을 끝내지 않는다. 클라이언트가 연결을 끊어야 한다.
      res.statusCode = 302;
      res.setHeader("location", "/html");
      res.write("x");
      const timer = setInterval(() => res.write("x".repeat(1000)), 20);
      res.on("close", () => {
        clearInterval(timer);
        endlessClosed = true;
      });
    } else if (path === "/to-metadata") {
      res.statusCode = 302;
      res.setHeader("location", "http://169.254.169.254/latest/meta-data/");
      res.end();
    } else if (path === "/loop") {
      res.statusCode = 302;
      res.setHeader("location", "/loop");
      res.end();
    } else if (path === "/big") {
      res.setHeader("content-type", "text/html");
      res.write("x".repeat(2000));
      res.end("x".repeat(2000));
    } else if (path === "/euckr") {
      // "한글"의 EUC-KR 바이트. 헤더에는 charset이 없고 meta에만 있다.
      res.setHeader("content-type", "text/html");
      res.end(
        Buffer.concat([
          Buffer.from('<html><head><meta charset="euc-kr"></head><body>'),
          Buffer.from([0xc7, 0xd1, 0xb1, 0xdb]),
          Buffer.from("</body></html>"),
        ]),
      );
    } else if (path === "/slow-headers") {
      const socket = res.socket!;
      socket.write("HTTP/1.1 200 OK\r\n");
      const timer = setInterval(() => socket.write("X-Drip: 1\r\n"), 50);
      socket.on("close", () => clearInterval(timer));
    } else if (path === "/slow") {
      res.setHeader("content-type", "text/html");
      res.write("<p>");
      // 끝내지 않는다.
    } else {
      res.statusCode = 500;
      res.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

// 테스트 서버가 loopback이라, 메타데이터 대역만 막는 검사로 바꿔 끼운다.
const allowLoopback = { isAllowedAddress: (ip: string) => !ip.startsWith("169.254.") };

async function codeOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (error instanceof FetchPageError) return error.code;
    throw error;
  }
  return "no-error";
}

describe("fetchPage", () => {
  test("HTML 본문과 최종 주소를 돌려준다", async () => {
    const page = await fetchPage(`${base}/html`, allowLoopback);
    expect(page.html).toContain("안녕");
    expect(page.finalUrl).toBe(`${base}/html`);
  });

  test("압축된 응답을 풀어서 읽는다", async () => {
    const page = await fetchPage(`${base}/gzip`, allowLoopback);
    expect(page.html).toBe("<p>zipped</p>");
  });

  test("같은 호스트 안의 리다이렉트는 따라간다", async () => {
    const page = await fetchPage(`${base}/redirect`, allowLoopback);
    expect(page.finalUrl).toBe(`${base}/html`);
  });

  test("읽지 않을 리다이렉트 응답의 연결은 끊는다", async () => {
    endlessClosed = false;
    const page = await fetchPage(`${base}/redirect-endless`, allowLoopback);
    expect(page.finalUrl).toBe(`${base}/html`);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(endlessClosed).toBe(true);
  });

  test("기본 설정에서는 loopback 주소를 거부한다", async () => {
    expect(await codeOf(fetchPage(`${base}/html`))).toBe("blocked");
    expect(await codeOf(fetchPage("http://localhost:1/"))).toBe("blocked");
  });

  test("IP 리터럴로 된 사설망, 메타데이터 주소를 거부한다", async () => {
    for (const url of [
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.1/",
      "http://[::1]/",
      "http://[::ffff:127.0.0.1]/",
    ]) {
      expect(await codeOf(fetchPage(url))).toBe("blocked");
    }
  });

  test("메타데이터 주소로 향하는 리다이렉트를 거부한다", async () => {
    expect(await codeOf(fetchPage(`${base}/to-metadata`, allowLoopback))).toBe("blocked");
  });

  test("리다이렉트가 너무 많으면 실패한다", async () => {
    expect(await codeOf(fetchPage(`${base}/loop`, allowLoopback))).toBe("too-many-redirects");
  });

  test("HTML이 아닌 응답을 거부한다", async () => {
    expect(await codeOf(fetchPage(`${base}/json`, allowLoopback))).toBe("not-html");
  });

  test("오류 상태 코드를 알린다", async () => {
    expect(await codeOf(fetchPage(`${base}/404`, allowLoopback))).toBe("http-error");
  });

  test("크기 상한을 넘으면 중단한다", async () => {
    expect(await codeOf(fetchPage(`${base}/big`, { ...allowLoopback, maxBytes: 1000 }))).toBe("too-large");
  });

  test("시간 상한을 넘으면 중단한다", async () => {
    expect(await codeOf(fetchPage(`${base}/slow`, { ...allowLoopback, timeoutMs: 200 }))).toBe("timeout");
  });

  test("헤더에 charset이 없으면 meta charset으로 해석한다", async () => {
    const page = await fetchPage(`${base}/euckr`, allowLoopback);
    expect(page.html).toContain("한글");
  });

  test("헤더를 조금씩 흘려 보내도 전체 시간 상한이 적용된다", async () => {
    const started = Date.now();
    expect(await codeOf(fetchPage(`${base}/slow-headers`, { ...allowLoopback, timeoutMs: 300 }))).toBe("timeout");
    expect(Date.now() - started).toBeLessThan(2000);
  });

  test("접속할 수 없는 서버는 접속 불가로 알린다", async () => {
    expect(await codeOf(fetchPage("http://127.0.0.1:1/", allowLoopback))).toBe("unreachable");
  });
});
