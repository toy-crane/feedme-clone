export type ConvertedDoc = {
  title: string;
  author: string;
  url: string;
  domain: string;
  markdown: string;
};

export type LlmTarget = "chatgpt" | "claude";

/** 인코딩된 전체 주소 길이의 안전한 한도. 실제 서비스 한도는 확인하지 못한 가정값이다. */
export const OPEN_URL_LIMIT = 6000;

const TARGETS: Record<LlmTarget, { name: string; blank: string; prefill: string }> = {
  chatgpt: {
    name: "ChatGPT",
    blank: "https://chatgpt.com/",
    prefill: "https://chatgpt.com/?q=",
  },
  claude: {
    name: "Claude",
    blank: "https://claude.ai/new",
    prefill: "https://claude.ai/new?q=",
  },
};

export function targetName(target: LlmTarget): string {
  return TARGETS[target].name;
}

/** 본문 텍스트: `# 제목`, 저자와 원문 주소 한 줄, 빈 줄, 본문 Markdown. */
export function bodyText(doc: ConvertedDoc): string {
  const meta = [doc.author, doc.url].filter(Boolean).join(" · ");
  return `# ${doc.title}\n\n${meta}\n\n${doc.markdown}\n`;
}

/** 넘기는 텍스트: 프롬프트가 있으면 앞에 붙인다. */
export function handoffText(doc: ConvertedDoc, prompt: string): string {
  const trimmed = prompt.trim();
  return trimmed ? `${trimmed}\n\n${bodyText(doc)}` : bodyText(doc);
}

export function downloadFileName(doc: Pick<ConvertedDoc, "title" | "domain">): string {
  const base = (doc.title || doc.domain).replace(/[\\/:*?"<>|]/g, "").trim();
  return `${base || doc.domain}.md`;
}

export type OpenPlan =
  | { kind: "prefill"; url: string }
  | { kind: "clipboard"; url: string };

/** 짧으면 ?q=로 바로 채우고, 길면 클립보드로 넘기고 빈 새 채팅을 연다. */
export function planOpen(target: LlmTarget, text: string): OpenPlan {
  const { blank, prefill } = TARGETS[target];
  const full = prefill + encodeURIComponent(text);
  return full.length <= OPEN_URL_LIMIT
    ? { kind: "prefill", url: full }
    : { kind: "clipboard", url: blank };
}
