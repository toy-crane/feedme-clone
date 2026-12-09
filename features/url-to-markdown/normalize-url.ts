// 사용자가 입력한 주소를 http(s) URL 문자열로 다듬는다. 변환할 수 없으면 null.
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  // `javascript:`, `mailto:` 같은 scheme은 거부한다. `host:8080`은 scheme이 아니다.
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  const hasAuthority = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  const isHostPort = /^[a-z0-9.-]+:\d+(\/|$)/i.test(trimmed);
  if (hasScheme && !hasAuthority && !isHostPort) return null;

  const candidate = hasAuthority ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const host = url.hostname;
  const looksLikeHost =
    host.includes(".") || host.includes(":") || host === "localhost";
  if (!looksLikeHost) return null;

  return url.toString();
}
