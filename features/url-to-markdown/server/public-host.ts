import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export class BlockedHostError extends Error {}

function ipv4Blocked(ip: string): boolean {
  const [a, b, c] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

export function isBlockedIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return ipv4Blocked(ip);
  if (version !== 6) return true;
  const lower = ip.toLowerCase();
  const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return ipv4Blocked(mapped[1]);
  const mappedHex = lower.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1], 16);
    const lo = parseInt(mappedHex[2], 16);
    return ipv4Blocked(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  return (
    lower === "::" ||
    lower === "::1" ||
    /^f[cd]/.test(lower) || // fc00::/7
    /^fe[89ab]/.test(lower) || // fe80::/10
    lower.startsWith("ff")
  );
}

function isBlockedName(host: string): boolean {
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  );
}

// 로컬·사설망으로 이어지는 주소면 BlockedHostError를 던진다.
export async function assertPublicUrl(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (isBlockedName(host)) throw new BlockedHostError(host);
  if (isIP(host)) {
    if (isBlockedIp(host)) throw new BlockedHostError(host);
    return;
  }
  const records = await lookup(host, { all: true });
  if (records.length === 0 || records.some((r) => isBlockedIp(r.address))) {
    throw new BlockedHostError(host);
  }
}
