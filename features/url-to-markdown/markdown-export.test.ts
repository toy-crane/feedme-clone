import { expect, test } from "vitest";

import {
  MAX_ENCODED_QUERY_LENGTH,
  buildFileName,
  buildMarkdown,
  buildPayload,
  planLlmLaunch,
} from "./markdown-export";

test("제목은 # 한 줄과 빈 줄 뒤에 본문을 붙인다", () => {
  expect(buildMarkdown("제목", "본문")).toBe("# 제목\n\n본문");
  expect(buildMarkdown("", "본문")).toBe("본문");
});

test("프롬프트가 비면 본문만, 있으면 빈 줄을 두고 앞에 붙인다", () => {
  expect(buildPayload("  ", "본문")).toBe("본문");
  expect(buildPayload("요약해줘", "본문")).toBe("요약해줘\n\n본문");
});

test("파일명은 제목에서, 제목이 없으면 도메인에서 만든다", () => {
  expect(buildFileName("Use the saw: fear it?", "https://a.com")).toBe(
    "Use-the-saw-fear-it.md"
  );
  expect(buildFileName("", "https://example.com/x")).toBe("example.com.md");
});

test("짧으면 프롬프트와 본문을 주소에 모두 채운다", () => {
  const launch = planLlmLaunch("chatgpt", "요약해줘", "본문");
  expect(launch.clipboardText).toBeNull();
  const url = new URL(launch.url);
  expect(url.origin + url.pathname).toBe("https://chatgpt.com/");
  expect(url.searchParams.get("q")).toBe("요약해줘\n\n본문");
});

test("Claude는 claude.ai/new를 연다", () => {
  const url = new URL(planLlmLaunch("claude", "", "본문").url);
  expect(url.origin + url.pathname).toBe("https://claude.ai/new");
  expect(url.searchParams.get("q")).toBe("본문");
});

test("길면 본문은 클립보드로, 주소에는 프롬프트만 채운다", () => {
  const body = "가".repeat(MAX_ENCODED_QUERY_LENGTH);
  const launch = planLlmLaunch("claude", "요약해줘", body);
  expect(launch.clipboardText).toBe(body);
  expect(new URL(launch.url).searchParams.get("q")).toBe("요약해줘");
});

test("길고 프롬프트도 없으면 q 없이 연다", () => {
  const launch = planLlmLaunch("chatgpt", "", "가".repeat(5000));
  expect(launch.url).toBe("https://chatgpt.com/");
  expect(launch.clipboardText).not.toBeNull();
});
