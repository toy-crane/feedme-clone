"use client";

import { CheckIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  buildFileName,
  buildMarkdown,
  planLlmLaunch,
  type LlmService,
} from "../markdown-export";
import { ExportMenu } from "./export-menu";
import { MarkdownView } from "./markdown-view";
import { PromptPanel } from "./prompt-panel";

export type ConvertedArticle = { title: string; author: string; markdown: string; url: string };
type Status = { title: string; description: string };

/**
 * One converted article with its export actions. `action` fills the slot beside
 * the export menu; `prompt` is controlled when the caller passes it.
 */
export function ArticleCard({
  article,
  action,
  prompt: controlledPrompt,
  onPromptChange,
  children,
}: {
  article: ConvertedArticle;
  action?: ReactNode;
  prompt?: string;
  onPromptChange?: (value: string) => void;
  children?: ReactNode;
}) {
  const [ownPrompt, setOwnPrompt] = useState("");
  const prompt = controlledPrompt ?? ownPrompt;
  const setPrompt = onPromptChange ?? setOwnPrompt;
  const [status, setStatus] = useState<Status | null>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(statusTimer.current), []);

  function notify(next: Status) {
    setStatus(next);
    clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(null), 6000);
  }

  const markdown = buildMarkdown(article.title, article.markdown);

  async function copy(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(markdown);
      return true;
    } catch {
      notify({ title: "복사하지 못했어요", description: "브라우저가 클립보드 접근을 막았어요." });
      return false;
    }
  }

  function download() {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = buildFileName(article.title, article.url);
    a.click();
    URL.revokeObjectURL(href);
  }

  function openLlm(service: LlmService) {
    const launch = planLlmLaunch(service, prompt, markdown);
    // 팝업 차단을 피하려고 클릭 직후 동기적으로 먼저 연다.
    window.open(launch.url, "_blank", "noopener");
    if (launch.clipboardText === null) return;
    navigator.clipboard.writeText(launch.clipboardText).then(
      () =>
        notify({
          title: "본문을 복사했어요. 붙여넣기 하세요",
          description:
            "본문이 길어서 주소에 담을 수 없었어요. 새 탭에 프롬프트만 채워 열었어요. 입력창에 붙여넣으면 돼요.",
        }),
      () =>
        notify({
          title: "본문을 복사하지 못했어요",
          description: "복사하기 버튼으로 직접 복사한 뒤 붙여넣어 주세요.",
        })
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl leading-snug">{article.title || article.url}</CardTitle>
        {article.author && <CardDescription>저자 {article.author}</CardDescription>}
        {children}
      </CardHeader>
      <CardContent className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-start justify-end gap-2">
          {action}
          <ExportMenu onCopy={copy} onDownload={download} onOpenLlm={openLlm} />
        </div>
        <PromptPanel value={prompt} onChange={setPrompt} />
        <MarkdownView markdown={article.markdown} />
        {status && (
          <Alert role="status">
            <CheckIcon />
            <AlertTitle>{status.title}</AlertTitle>
            <AlertDescription>{status.description}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
