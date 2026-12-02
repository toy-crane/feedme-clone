import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import { MarkdownBody } from "./markdown-body";

test("AC14: 원본의 스크립트와 이벤트 속성은 실행 가능한 요소로 나오지 않는다", () => {
  const { container } = render(
    <MarkdownBody
      markdown={`<script>window.__pwned = 1</script>\n\n<img src=x onerror="window.__pwned=1">\n\n<p onclick="x()">hi</p>\n\n[bad](javascript:alert(1))`}
    />
  );
  expect(container.querySelector("script")).toBeNull();
  expect(container.querySelector("img")).toBeNull();
  expect(container.querySelector("[onclick]")).toBeNull();
  expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
  expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
});

test("AC1: 문단, 제목, 링크, 목록, 코드 블록이 렌더링된다", () => {
  const { container } = render(
    <MarkdownBody markdown={"## 제목\n\n문단 [링크](https://a.example)\n\n- 하나\n\n```\ncode\n```"} />
  );
  expect(container.querySelector("h2")?.textContent).toBe("제목");
  expect(container.querySelector("a")?.getAttribute("href")).toBe("https://a.example");
  expect(container.querySelector("li")?.textContent).toBe("하나");
  expect(container.querySelector("pre code")?.textContent).toContain("code");
});
