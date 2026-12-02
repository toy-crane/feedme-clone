export type PromptChoice = "none" | "summarize" | "translate" | "explain" | "custom";
export type LlmTarget = "chatgpt" | "claude";

export const URL_LIMIT = 8000;

const PRESETS: Record<Exclude<PromptChoice, "none" | "custom">, string> = {
  summarize: "요약해줘",
  translate: "한국어로 번역해줘",
  explain: "쉽게 설명해줘",
};

const TARGETS: Record<LlmTarget, string> = {
  chatgpt: "https://chatgpt.com/",
  claude: "https://claude.ai/new",
};

export function buildExportMarkdown(title: string, body: string): string {
  return `# ${title}\n\n${body}`;
}

export function promptText(choice: PromptChoice, custom: string): string {
  if (choice === "none") return "";
  if (choice === "custom") return custom.trim();
  return PRESETS[choice];
}

export function promptPreview(text: string): string {
  return Array.from(text).slice(0, 12).join("");
}

export type Handoff =
  | { mode: "url"; url: string }
  | { mode: "clipboard"; text: string; openUrl: string };

export function buildHandoff(
  target: LlmTarget,
  prompt: string,
  markdown: string
): Handoff {
  const base = TARGETS[target];
  const text = prompt ? `${prompt}\n\n${markdown}` : markdown;
  const url = `${base}?q=${encodeURIComponent(text)}`;
  if (url.length <= URL_LIMIT) return { mode: "url", url };
  return { mode: "clipboard", text, openUrl: base };
}

export function downloadFileName(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${slug || "page"}.md`;
}
