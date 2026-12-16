import { BlockList, isIP } from "node:net";

// 서버가 접속해서는 안 되는 주소 대역. 사설망, loopback, 링크 로컬(클라우드
// 메타데이터 169.254.169.254 포함), 공유 주소 공간, 멀티캐스트, 예약 대역이다.
const blocked = new BlockList();

const IPV4: Array<[string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];
for (const [net, prefix] of IPV4) blocked.addSubnet(net, prefix, "ipv4");

const IPV6: Array<[string, number]> = [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7], // 고유 로컬 (AWS의 fd00:ec2::254 포함)
  ["fe80::", 10], // 링크 로컬
  ["fec0::", 10], // 폐기된 사이트 로컬
  ["ff00::", 8], // 멀티캐스트
  ["2001:db8::", 32], // 문서용
  ["64:ff9b::", 96], // NAT64: 안에 든 IPv4를 따로 확인하지 않고 막는다.
];
for (const [net, prefix] of IPV6) blocked.addSubnet(net, prefix, "ipv6");

/** IP 주소가 공개 인터넷 주소일 때만 true. IP가 아닌 문자열은 false다. */
export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 0) return false;
  return !blocked.check(address, family === 4 ? "ipv4" : "ipv6");
}
