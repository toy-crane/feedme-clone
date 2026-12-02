export type NormalizeResult =
  | { ok: true; url: string }
  | { ok: false; code: "format" | "private" };

export function isPrivateHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host === "::1" || host === "::" || host.startsWith("fe80:")) return true;
  if (/^f[cd][0-9a-f]{2}:/.test(host)) return true;
  const dotted = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  // URL 파서는 ::ffff:127.0.0.1 을 ::ffff:7f00:1 로 바꿔 돌려준다.
  const hex = host.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  const v4 = dotted
    ? dotted[1]
    : hex
      ? [parseInt(hex[1], 16) >> 8, parseInt(hex[1], 16) & 255, parseInt(hex[2], 16) >> 8, parseInt(hex[2], 16) & 255].join(".")
      : host;
  const m = v4.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

export function normalizeUrl(raw: string): NormalizeResult {
  const value = raw.trim();
  if (!value || /\s/.test(value)) return { ok: false, code: "format" };

  let candidate = value;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    // 스킴이 없는 입력은 호스트에 점이 있을 때만 https를 붙여 본다.
    const host = value.split(/[/?#]/)[0];
    if (!host.includes(".")) return { ok: false, code: "format" };
    candidate = `https://${value}`;
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { ok: false, code: "format" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, code: "format" };
  }
  if (isPrivateHost(url.hostname)) return { ok: false, code: "private" };
  if (!url.hostname.includes(".") && !url.hostname.includes(":")) {
    return { ok: false, code: "format" };
  }
  return { ok: true, url: candidate };
}
