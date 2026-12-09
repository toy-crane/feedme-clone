import { ConvertError } from "./errors";
import { BlockedHostError, assertPublicUrl } from "./public-host";

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;

async function readLimited(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new ConvertError("TOO_LARGE", "페이지가 너무 커요(5MB 초과).");
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

// 공개 주소의 HTML을 가져온다. 리다이렉트는 따라가되 매번 공개 주소인지 다시 확인한다.
export async function fetchPage(
  startUrl: string
): Promise<{ html: string; finalUrl: string }> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = new URL(startUrl);

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertPublicUrl(url);
      const res = await fetch(url, {
        redirect: "manual",
        signal,
        headers: {
          accept: "text/html,application/xhtml+xml",
          "user-agent": "Mozilla/5.0 (compatible; url-to-markdown/1.0)",
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) {
          throw new ConvertError("FETCH_FAILED", "리다이렉트 주소를 알 수 없어요.");
        }
        url = new URL(location, url);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          throw new ConvertError("INVALID_URL", "http 또는 https 주소만 가져올 수 있어요.", 400);
        }
        await res.body?.cancel();
        continue;
      }

      if (!res.ok) {
        await res.body?.cancel();
        throw new ConvertError(
          "FETCH_FAILED",
          `사이트가 요청을 거절했거나 열 수 없어요(${res.status}).`
        );
      }
      const type = res.headers.get("content-type") ?? "";
      if (type && !/html|xml/i.test(type)) {
        await res.body?.cancel();
        throw new ConvertError("NOT_HTML", "HTML 페이지가 아니라서 본문을 찾지 못했어요.");
      }
      return { html: await readLimited(res), finalUrl: url.toString() };
    }
    throw new ConvertError("FETCH_FAILED", "리다이렉트가 너무 많아요.");
  } catch (error) {
    if (error instanceof ConvertError) throw error;
    if (error instanceof BlockedHostError) {
      throw new ConvertError("BLOCKED_HOST", "내부 주소는 가져올 수 없어요.", 400);
    }
    if (signal.aborted) {
      throw new ConvertError("TIMEOUT", "응답이 너무 오래 걸려요(10초 초과).");
    }
    throw new ConvertError("FETCH_FAILED", "페이지를 가져오지 못했어요.");
  }
}
