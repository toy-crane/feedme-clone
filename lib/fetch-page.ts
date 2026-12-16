import { lookup as dnsLookup } from "node:dns";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { Readable } from "node:stream";
import {
  createBrotliDecompress,
  createGunzip,
  createInflate,
} from "node:zlib";

import { isPublicAddress } from "@/lib/ssrf";

export const MAX_BYTES = 5 * 1024 * 1024;
export const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 5;

export type FetchPageErrorCode =
  | "blocked"
  | "unreachable"
  | "http-error"
  | "timeout"
  | "not-html"
  | "too-large"
  | "too-many-redirects";

export class FetchPageError extends Error {
  constructor(
    readonly code: FetchPageErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "FetchPageError";
  }
}

export type FetchPageOptions = {
  maxBytes?: number;
  timeoutMs?: number;
  /** 접속을 허용할 주소인지 판단한다. 테스트가 아니면 바꾸지 않는다. */
  isAllowedAddress?: (address: string) => boolean;
};

export type FetchedPage = { html: string; finalUrl: string };

/**
 * 공개 웹 페이지의 HTML을 가져온다. 접속 직전에 연결할 IP를 검사하므로
 * DNS를 이용한 우회(리바인딩)와 리다이렉트로 내부망에 가는 경로를 모두 막는다.
 */
export async function fetchPage(
  url: string,
  options: FetchPageOptions = {},
): Promise<FetchedPage> {
  const maxBytes = options.maxBytes ?? MAX_BYTES;
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;
  const isAllowed = options.isAllowedAddress ?? isPublicAddress;
  const deadline = Date.now() + timeoutMs;

  let current = new URL(url);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new FetchPageError("timeout");

    const response = await get(current, isAllowed, remaining);
    const status = response.statusCode ?? 0;

    if (status >= 300 && status < 400 && response.headers.location) {
      response.destroy();
      try {
        current = new URL(response.headers.location, current);
      } catch {
        throw new FetchPageError("http-error", "잘못된 리다이렉트 주소");
      }
      continue;
    }
    if (status < 200 || status >= 300) {
      response.destroy();
      throw new FetchPageError("http-error", `HTTP ${status}`);
    }

    const type = String(response.headers["content-type"] ?? "").toLowerCase();
    if (!/\b(text\/html|application\/xhtml\+xml)\b/.test(type)) {
      response.destroy();
      throw new FetchPageError("not-html", type);
    }

    const html = await readBody(
      response,
      maxBytes,
      deadline - Date.now(),
      headerCharset(type),
    );
    return { html, finalUrl: current.href };
  }
  throw new FetchPageError("too-many-redirects");
}

function get(
  url: URL,
  isAllowed: (address: string) => boolean,
  timeoutMs: number,
): Promise<IncomingMessage> {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return Promise.reject(new FetchPageError("blocked", "지원하지 않는 스킴"));
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  // IP 리터럴은 DNS 조회를 거치지 않으므로 여기서 직접 검사한다.
  if (isIP(hostname) !== 0 && !isAllowed(hostname)) {
    return Promise.reject(new FetchPageError("blocked", "내부 주소"));
  }

  const request = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method: "GET",
        headers: {
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-encoding": "gzip, deflate, br",
          "accept-language": "ko,en;q=0.8",
          "user-agent": "Mozilla/5.0 (compatible; feedme/0.1)",
        },
        // 이름으로 접속할 때, 실제로 연결할 주소를 이 자리에서 검사한다.
        lookup: (host, opts, callback) => {
          dnsLookup(host, { ...opts, all: true }, (error, addresses) => {
            if (error) return callback(error, "", 4);
            const list = addresses as Array<{ address: string; family: number }>;
            if (list.length === 0 || !list.every((a) => isAllowed(a.address))) {
              return callback(new FetchPageError("blocked", "내부 주소"), "", 4);
            }
            if (opts.all) {
              (callback as unknown as (e: null, a: typeof list) => void)(null, list);
            } else {
              callback(null, list[0].address, list[0].family);
            }
          });
        },
      },
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
    );
    // 헤더를 조금씩 흘려 보내는 서버에도 걸리도록 유휴 시간이 아니라 총 시간으로 센다.
    const timer = setTimeout(
      () => req.destroy(new FetchPageError("timeout")),
      timeoutMs,
    );
    req.on("error", (error) => {
      clearTimeout(timer);
      reject(toFetchError(error));
    });
    req.end();
  });
}

function toFetchError(error: unknown): FetchPageError {
  if (error instanceof FetchPageError) return error;
  const cause = (error as { cause?: unknown }).cause;
  if (cause instanceof FetchPageError) return cause;
  return new FetchPageError("unreachable", (error as Error).message);
}

function decoderFor(encoding: string | undefined) {
  switch ((encoding ?? "").toLowerCase()) {
    case "gzip":
    case "x-gzip":
      return createGunzip();
    case "deflate":
      return createInflate();
    case "br":
      return createBrotliDecompress();
    default:
      return null;
  }
}

function headerCharset(contentType: string): string | null {
  return /charset=["']?([\w-]+)/.exec(contentType)?.[1] ?? null;
}

// 헤더에 charset이 없으면 앞부분의 <meta charset>을 따른다(EUC-KR 등 옛 사이트).
function sniffCharset(bytes: Buffer): string | null {
  const head = bytes.subarray(0, 2048).toString("latin1");
  return (
    /<meta[^>]+charset=["']?\s*([\w-]+)/i.exec(head)?.[1] ?? null
  );
}

function readBody(
  response: IncomingMessage,
  maxBytes: number,
  timeoutMs: number,
  charset: string | null,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const declared = Number(response.headers["content-length"]);
    if (declared > maxBytes && !response.headers["content-encoding"]) {
      response.destroy();
      return reject(new FetchPageError("too-large"));
    }

    const decoder = decoderFor(response.headers["content-encoding"] as string);
    const source: Readable = decoder ? response.pipe(decoder) : response;
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;

    const finish = (error: FetchPageError | null, value = "") => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) {
        source.destroy();
        response.destroy();
        reject(error);
      } else {
        resolve(value);
      }
    };
    const timer = setTimeout(
      () => finish(new FetchPageError("timeout")),
      Math.max(timeoutMs, 0),
    );

    source.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBytes) return finish(new FetchPageError("too-large"));
      chunks.push(chunk);
    });
    source.on("end", () => {
      const bytes = Buffer.concat(chunks);
      let label = charset ?? sniffCharset(bytes) ?? "utf-8";
      try {
        new TextDecoder(label);
      } catch {
        label = "utf-8";
      }
      finish(null, new TextDecoder(label).decode(bytes));
    });
    const onError = (error: Error) =>
      finish(new FetchPageError("unreachable", error.message));
    source.on("error", onError);
    response.on("error", onError);
  });
}
