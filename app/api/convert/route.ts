import { ConvertError, htmlToDocument } from "@/lib/convert";
import type { ApiErrorCode } from "@/lib/errors";
import { FetchPageError, fetchPage } from "@/lib/fetch-page";
import { normalizeUrl } from "@/lib/url";

const MAX_URL_LENGTH = 2048;
const MAX_BODY_BYTES = 8 * 1024;

const STATUS: Record<ApiErrorCode, number> = {
  "invalid-url": 400,
  blocked: 400,
  unreachable: 502,
  "http-error": 502,
  timeout: 504,
  "not-html": 422,
  "too-large": 422,
  "too-many-redirects": 502,
  empty: 422,
  internal: 500,
};

function fail(code: ApiErrorCode) {
  return Response.json({ code }, { status: STATUS[code] });
}

export async function POST(request: Request) {
  // 주소 하나를 담는 요청이므로 본문이 크면 읽기 전에 거부한다.
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return fail("invalid-url");
  }
  let raw: unknown;
  try {
    raw = (await request.json())?.url;
  } catch {
    return fail("invalid-url");
  }
  if (typeof raw !== "string" || raw.length > MAX_URL_LENGTH) {
    return fail("invalid-url");
  }
  const normalized = normalizeUrl(raw);
  if (!normalized.ok) return fail("invalid-url");

  try {
    const page = await fetchPage(normalized.url);
    const doc = await htmlToDocument(page.html, page.finalUrl);
    // 화면에는 사용자가 넣은 주소를 원문 주소로 보여 준다.
    return Response.json({
      ...doc,
      url: normalized.url,
      domain: new URL(normalized.url).hostname,
    });
  } catch (error) {
    if (error instanceof FetchPageError) return fail(error.code);
    if (error instanceof ConvertError) return fail(error.code);
    console.error("convert failed", error);
    return fail("internal");
  }
}
