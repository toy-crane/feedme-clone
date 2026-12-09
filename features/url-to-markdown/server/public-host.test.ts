// @vitest-environment node
import { expect, test } from "vitest";

import { BlockedHostError, assertPublicUrl, isBlockedIp } from "./public-host";

test.each([
  "127.0.0.1",
  "10.1.2.3",
  "192.168.0.5",
  "169.254.169.254",
  "172.16.0.1",
  "0.0.0.0",
  "::1",
  "fe80::1",
  "fd00::1",
  "::ffff:127.0.0.1",
  "::ffff:7f00:1",
])("%s는 막는다", (ip) => {
  expect(isBlockedIp(ip)).toBe(true);
});

test.each(["93.184.216.34", "8.8.8.8", "2606:4700:4700::1111"])(
  "%s는 허용한다",
  (ip) => {
    expect(isBlockedIp(ip)).toBe(false);
  }
);

test.each([
  "http://localhost:3000/",
  "http://127.0.0.1/",
  "http://10.0.0.1/",
  "http://192.168.1.1/",
  "http://169.254.169.254/latest",
  "http://[::1]/",
  "http://foo.localhost/",
  "http://2130706433/", // 127.0.0.1의 정수 표기(URL이 정규화한다)
])("%s 주소는 가져오지 않는다", async (href) => {
  await expect(assertPublicUrl(new URL(href))).rejects.toBeInstanceOf(
    BlockedHostError
  );
});
