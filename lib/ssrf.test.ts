// @vitest-environment node
import { describe, expect, test } from "vitest";

import { isPublicAddress } from "@/lib/ssrf";

describe("isPublicAddress", () => {
  test.each([
    "8.8.8.8",
    "93.184.216.34",
    "172.32.0.1",
    "2606:4700:4700::1111",
  ])("공개 주소 %s는 허용한다", (ip) => {
    expect(isPublicAddress(ip)).toBe(true);
  });

  test.each([
    "127.0.0.1",
    "0.0.0.0",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.0.1",
    "169.254.169.254",
    "100.64.0.1",
    "224.0.0.1",
    "255.255.255.255",
    "::1",
    "::",
    "fe80::1",
    "fc00::1",
    "fd12:3456::1",
    "::ffff:127.0.0.1",
    "::ffff:169.254.169.254",
    "fd00:ec2::254",
  ])("내부 주소 %s는 거부한다", (ip) => {
    expect(isPublicAddress(ip)).toBe(false);
  });

  test("IP 형식이 아니면 거부한다", () => {
    expect(isPublicAddress("example.com")).toBe(false);
  });
});
