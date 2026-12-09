// 복사·다운로드·LLM 전달에 쓰는 Markdown 문서를 만든다. 저자는 넣지 않는다.
export function buildMarkdown(title: string, body: string): string {
  const heading = title.trim();
  return heading ? `# ${heading}\n\n${body}` : body;
}

// 프롬프트가 있으면 `프롬프트 + 빈 줄 + 본문`, 없으면 본문만.
export function buildPayload(prompt: string, markdown: string): string {
  const p = prompt.trim();
  return p ? `${p}\n\n${markdown}` : markdown;
}

export function buildFileName(title: string, pageUrl: string): string {
  const fromTitle = title
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 80);
  if (fromTitle) return `${fromTitle}.md`;
  let host = "page";
  try {
    host = new URL(pageUrl).hostname || host;
  } catch {}
  return `${host}.md`;
}

export type LlmService = "chatgpt" | "claude";

const LLM_ENDPOINTS: Record<LlmService, string> = {
  chatgpt: "https://chatgpt.com/",
  claude: "https://claude.ai/new",
};

// 주소에 담을 수 있는 인코딩된 `q` 값의 길이 한도. 서비스별 실제 한도를 확인하지
// 못해 보수적으로 잡았다(한글은 글자당 9자로 늘어난다).
export const MAX_ENCODED_QUERY_LENGTH = 6000;

export type LlmLaunch = {
  url: string;
  // 값이 있으면 열기 전에 이 본문을 클립보드에 복사해야 한다(너무 길 때).
  clipboardText: string | null;
};

export function planLlmLaunch(
  service: LlmService,
  prompt: string,
  markdown: string
): LlmLaunch {
  const base = LLM_ENDPOINTS[service];
  const full = encodeURIComponent(buildPayload(prompt, markdown));
  if (full.length <= MAX_ENCODED_QUERY_LENGTH) {
    return { url: `${base}?q=${full}`, clipboardText: null };
  }
  const p = prompt.trim();
  const promptOnly = p ? `?q=${encodeURIComponent(p)}` : "";
  return { url: `${base}${promptOnly}`, clipboardText: markdown };
}
