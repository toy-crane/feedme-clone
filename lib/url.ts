export type NormalizeResult =
  | { ok: true; url: string }
  | { ok: false; message: string };

const FORMAT_ERROR =
  "웹 페이지 주소 형식이 아니에요. https://로 시작하는 주소를 넣어 주세요.";

// "example.com:8080" 처럼 콜론 뒤가 포트 번호면 스킴으로 보지 않는다.
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d+(?:[/?#]|$))/i;

export function normalizeUrl(raw: string): NormalizeResult {
  const value = raw.trim();
  if (!value) return { ok: false, message: "주소를 입력해 주세요." };
  if (/\s/.test(value)) return { ok: false, message: FORMAT_ERROR };

  const hasScheme = HAS_SCHEME.test(value);
  const candidate = hasScheme ? value : `https://${value}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, message: FORMAT_ERROR };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, message: "http 또는 https 주소만 변환할 수 있어요." };
  }
  // 스킴 없이 붙여넣은 글에서 점도 콜론(IPv6)도 없는 호스트는 주소가 아니라
  // 일반 단어로 본다. http://localhost 처럼 스킴을 쓴 주소는 서버가 판단한다.
  if (!hasScheme && !/[.:]/.test(parsed.hostname)) {
    return { ok: false, message: FORMAT_ERROR };
  }
  return { ok: true, url: parsed.href };
}
