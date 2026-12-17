"use client";

import {
  AlertCircleIcon,
  BookmarkCheckIcon,
  BookmarkIcon,
  CheckIcon,
  ChevronDownIcon,
  ClipboardCheckIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  Loader2Icon,
  PlusIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { MarkdownView } from "@/components/markdown-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  bodyText,
  downloadFileName,
  handoffText,
  planOpen,
  targetName,
  type ConvertedDoc,
  type LlmTarget,
} from "@/lib/export";

const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"] as const;

/** 결과 카드 안의 안내. 내보내기, 저장, 삭제 안내가 같은 자리를 쓴다. */
export type DocNotice = {
  tone: "info" | "error";
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: { label: string; href: string; icon?: LucideIcon };
};

export type SaveState = "idle" | "saving" | "saved";

type DocCardProps = {
  doc: ConvertedDoc;
  promptOpen: boolean;
  onPromptOpenChange: (open: boolean) => void;
  promptText: string;
  onPromptTextChange: (text: string) => void;
  notice: DocNotice | null;
  onNoticeChange: (notice: DocNotice | null) => void;
  /** 있으면 내보내기 왼쪽에 저장 버튼을 둔다. */
  save?: { state: SaveState; onSave: () => void };
  /** 있으면 도메인 줄 오른쪽에 "… 저장"으로 보인다. */
  savedAt?: string;
};

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function DocCard({
  doc,
  promptOpen,
  onPromptOpenChange,
  promptText,
  onPromptTextChange,
  notice,
  onNoticeChange,
  save,
  savedAt,
}: DocCardProps) {
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  // 접혀 있거나 공백뿐이면 프롬프트를 붙이지 않는다.
  const activePrompt = promptOpen ? promptText.trim() : "";

  async function copy() {
    onNoticeChange(null);
    if (await writeClipboard(handoffText(doc, activePrompt))) {
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      onNoticeChange({
        tone: "error",
        title: "클립보드에 복사하지 못했어요",
        description: "브라우저가 클립보드 접근을 막았어요. 브라우저 권한을 확인하고 다시 시도해 주세요.",
      });
    }
  }

  function download() {
    const url = URL.createObjectURL(
      new Blob([bodyText(doc)], { type: "text/markdown;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadFileName(doc);
    link.click();
    URL.revokeObjectURL(url);
  }

  async function openIn(target: LlmTarget) {
    const name = targetName(target);
    const text = handoffText(doc, activePrompt);
    const plan = planOpen(target, text);
    if (plan.kind === "prefill") {
      onNoticeChange(null);
      window.open(plan.url, "_blank", "noopener");
      return;
    }
    if (!(await writeClipboard(text))) {
      onNoticeChange({
        tone: "error",
        title: "클립보드에 복사하지 못했어요",
        description: `브라우저가 클립보드 접근을 막았어요. ${name}을(를) 열지 않았어요. 복사하기 버튼으로 다시 시도해 주세요.`,
      });
      return;
    }
    window.open(plan.url, "_blank", "noopener");
    onNoticeChange({
      tone: "info",
      title: "글이 길어서 클립보드에 복사했어요",
      description: `${name} 새 채팅에 붙여넣기(⌘V / Ctrl+V) 하세요. ${
        activePrompt ? "프롬프트와 " : ""
      }본문 전체가 들어 있어요.`,
    });
  }

  function changePrompt(text: string) {
    onPromptTextChange(text);
    onNoticeChange(null);
  }

  const NoticeIcon =
    notice?.icon ?? (notice?.tone === "error" ? AlertCircleIcon : ClipboardCheckIcon);
  const ActionIcon = notice?.action?.icon;

  return (
    <Card>
      <CardHeader className="flex flex-col items-stretch gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <span
              aria-hidden
              className="grid size-4 shrink-0 place-items-center rounded-[4px] bg-muted text-[10px] font-semibold"
            >
              {doc.domain.charAt(0).toUpperCase()}
            </span>
            <span className="truncate">{doc.domain}</span>
          </span>
          {savedAt && <span className="tabular-nums">{savedAt} 저장</span>}
        </div>
        <h2 className="font-heading text-[22px] leading-snug font-semibold tracking-tight wrap-anywhere">
          {doc.title}
        </h2>

        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
            {doc.author && (
              <>
                <span>{doc.author}</span>
                <span aria-hidden className="opacity-60">
                  ·
                </span>
              </>
            )}
            <a
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-foreground underline underline-offset-3"
            >
              원문 보기
              <ExternalLinkIcon className="size-3" />
            </a>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {save && (
              <Button
                variant="outline"
                size="sm"
                disabled={save.state !== "idle"}
                onClick={save.onSave}
              >
                {save.state === "saving" ? (
                  <Loader2Icon className="animate-spin" />
                ) : save.state === "saved" ? (
                  <BookmarkCheckIcon />
                ) : (
                  <BookmarkIcon />
                )}
                {save.state === "saving" ? "저장 중…" : save.state === "saved" ? "저장됨" : "저장"}
              </Button>
            )}
            <ButtonGroup>
              <Button variant="outline" size="sm" onClick={() => void copy()}>
                {copied ? <CheckIcon /> : <CopyIcon />}
                {copied ? "복사됨" : "복사하기"}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" size="icon-sm" aria-label="내보내기 더 보기" />
                  }
                >
                  <ChevronDownIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-52">
                  <DropdownMenuItem onClick={download}>
                    <DownloadIcon />
                    마크다운 다운로드
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void openIn("chatgpt")}>
                    <ExternalLinkIcon />
                    ChatGPT에서 열기
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void openIn("claude")}>
                    <ExternalLinkIcon />
                    Claude에서 열기
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </ButtonGroup>
          </div>
        </div>

        <div className="mt-2.5 flex flex-col items-start gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={promptOpen}
            aria-controls="prompt-panel"
            onClick={() => {
              onPromptOpenChange(!promptOpen);
              onNoticeChange(null);
              if (!promptOpen) requestAnimationFrame(() => promptRef.current?.focus());
            }}
          >
            <PlusIcon />
            프롬프트 추가하기
            <ChevronDownIcon
              className={`size-3.5 transition-transform ${promptOpen ? "rotate-180" : ""}`}
            />
          </Button>
          <div
            id="prompt-panel"
            hidden={!promptOpen}
            className="flex flex-col gap-2.5 self-stretch"
          >
            <label htmlFor="prompt" className="sr-only">
              프롬프트
            </label>
            <Textarea
              id="prompt"
              ref={promptRef}
              rows={3}
              placeholder="ex) 이 글을 요약해줘"
              value={promptText}
              onChange={(event) => changePrompt(event.target.value)}
              className="min-h-19 text-sm"
            />
            <div role="group" aria-label="프롬프트 예시" className="flex flex-wrap gap-1.5">
              {PRESETS.map((preset) => (
                <Button
                  key={preset}
                  variant="outline"
                  size="sm"
                  aria-pressed={promptText.trim() === preset}
                  onClick={() => {
                    changePrompt(preset);
                    promptRef.current?.focus();
                  }}
                  className="rounded-full aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {preset}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {notice && (
          <Alert
            variant={notice.tone === "error" ? "destructive" : "default"}
            role="status"
            className="mt-2.5"
          >
            <NoticeIcon />
            <AlertTitle>{notice.title}</AlertTitle>
            <AlertDescription>
              {notice.description}
              {notice.action && (
                <div className="mt-2">
                  <Link
                    href={notice.action.href}
                    // 알림 설명은 안쪽 링크에 밑줄을 거므로, 버튼 모양 링크에서는 끈다.
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }), "no-underline!")}
                  >
                    {ActionIcon && <ActionIcon />}
                    {notice.action.label}
                  </Link>
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}
      </CardHeader>
      <Separator />
      <CardContent>
        <MarkdownView markdown={doc.markdown} />
      </CardContent>
    </Card>
  );
}
