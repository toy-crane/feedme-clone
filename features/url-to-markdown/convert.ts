import { lookup as dnsLookup } from "node:dns/promises";

import { parseHTML } from "linkedom";
import { Defuddle } from "defuddle/node";

import { isPrivateHost, normalizeUrl } from "./normalize-url";

export type ConvertErrorCode =
  | "format"
  | "unreachable"
  | "blocked"
  | "nothtml"
  | "timeout"
  | "toolarge"
  | "nocontent"
  | "private";

export type ConvertResult =
  | { ok: true; title: string; author: string; markdown: string }
  | { ok: false; code: ConvertErrorCode };

export type ConvertDeps = {
  fetch: (input: string, init?: RequestInit) => Promise<Response>;
  lookup: (hostname: string) => Promise<string[]>;
  timeoutMs?: number;
  maxBytes?: number;
};

const MAX_REDIRECTS = 5;

const defaultDeps: ConvertDeps = {
  fetch: (input, init) => fetch(input, init),
  lookup: async (hostname) =>
    (await dnsLookup(hostname, { all: true })).map((a) => a.address),
};

class Failure extends Error {
  constructor(readonly code: ConvertErrorCode) {
    super(code);
  }
}

async function assertPublicHost(url: URL, deps: ConvertDeps) {
  if (isPrivateHost(url.hostname)) throw new Failure("private");
  // IP 리터럴은 위에서 이미 걸렀다. 이름이면 풀린 주소도 확인한다.
  if (/^[\d.]+$/.test(url.hostname) || url.hostname.includes(":")) return;
  let addresses: string[];
  try {
    addresses = await deps.lookup(url.hostname);
  } catch {
    throw new Failure("unreachable");
  }
  if (addresses.some(isPrivateHost)) throw new Failure("private");
}

function decodeBody(bytes: Uint8Array, contentType: string): string {
  // 헤더의 charset을 먼저 보고, 없으면 HTML 앞부분의 <meta> 선언을 본다.
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 2048));
  const label =
    contentType.match(/charset=["']?([\w-]+)/i)?.[1] ??
    head.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ??
    "utf-8";
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

async function readLimited(res: Response, maxBytes: number): Promise<string> {
  const declared = Number(res.headers.get("content-length"));
  if (declared > maxBytes) throw new Failure("toolarge");
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Failure("toolarge");
    }
    chunks.push(value);
  }
  return decodeBody(Buffer.concat(chunks), res.headers.get("content-type") ?? "");
}

async function fetchHtml(start: string, deps: ConvertDeps): Promise<string> {
  const signal = AbortSignal.timeout(deps.timeoutMs ?? 15_000);
  const maxBytes = deps.maxBytes ?? 5 * 1024 * 1024;
  let current = new URL(start);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHost(current, deps);
    const res = await deps.fetch(current.toString(), {
      redirect: "manual",
      signal,
      headers: { accept: "text/html,application/xhtml+xml", "user-agent": "Mozilla/5.0 (compatible; url-to-markdown)" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      current = new URL(res.headers.get("location")!, current);
      if (current.protocol !== "http:" && current.protocol !== "https:") {
        throw new Failure("format");
      }
      continue;
    }
    if (res.status >= 400) throw new Failure("blocked");
    const type = res.headers.get("content-type") ?? "";
    if (!/html|xhtml/i.test(type)) throw new Failure("nothtml");
    return readLimited(res, maxBytes);
  }
  throw new Failure("unreachable");
}

export async function convertUrl(
  raw: string,
  deps: ConvertDeps = defaultDeps
): Promise<ConvertResult> {
  const normalized = normalizeUrl(raw);
  if (!normalized.ok) return normalized;

  try {
    const html = await fetchHtml(normalized.url, deps);
    const { document } = parseHTML(html);
    const parsed = await Defuddle(document, normalized.url, { markdown: true });
    const markdown = (parsed.content ?? "").trim();
    if (!markdown) throw new Failure("nocontent");
    return {
      ok: true,
      title: (parsed.title ?? "").trim(),
      author: (parsed.author ?? "").trim(),
      markdown,
    };
  } catch (e) {
    if (e instanceof Failure) return { ok: false, code: e.code };
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
      return { ok: false, code: "timeout" };
    }
    return { ok: false, code: "unreachable" };
  }
}
