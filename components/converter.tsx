"use client";

import {
  AlertCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ClipboardCheckIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  Loader2Icon,
  PlusIcon,
  SparklesIcon,
  LinkIcon,
  XIcon,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { MarkdownView } from "@/components/markdown-view";
import { ThemeToggle } from "@/components/theme-toggle";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  ERROR_COPY,
  isApiErrorCode,
  type ErrorCopy,
} from "@/lib/errors";
import {
  bodyText,
  downloadFileName,
  handoffText,
  planOpen,
  targetName,
  type ConvertedDoc,
  type LlmTarget,
} from "@/lib/export";
import { normalizeUrl } from "@/lib/url";

const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"] as const;

type Phase =
  | { name: "idle" }
  | { name: "invalid"; message: string }
  | { name: "loading" }
  | { name: "error"; copy: ErrorCopy }
  | { name: "result"; doc: ConvertedDoc };

type Notice = { tone: "info" | "error"; title: string; description: string };

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function Converter() {
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [lastUrl, setLastUrl] = useState("");
  const [promptOpen, setPromptOpen] = useState(false);
  const [promptText, setPromptText] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [copied, setCopied] = useState(false);
  const requestId = useRef(0);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loading = phase.name === "loading";
  const doc = phase.name === "result" ? phase.doc : null;
  // 접혀 있거나 공백뿐이면 프롬프트를 붙이지 않는다.
  const activePrompt = promptOpen ? promptText.trim() : "";

  async function convert(raw: string) {
    if (loading) return;
    const normalized = normalizeUrl(raw);
    if (!normalized.ok) {
      setPhase({ name: "invalid", message: normalized.message });
      return;
    }
    const id = ++requestId.current;
    setInput(normalized.url);
    setLastUrl(normalized.url);
    setNotice(null);
    setPhase({ name: "loading" });

    let next: Phase;
    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: normalized.url }),
      });
      const data = await response.json();
      if (response.ok) {
        next = { name: "result", doc: data as ConvertedDoc };
      } else {
        const raw: unknown = data?.code;
        const code = isApiErrorCode(raw) ? raw : "internal";
        next = { name: "error", copy: ERROR_COPY[code] };
      }
    } catch {
      next = {
        name: "error",
        copy: {
          title: "서버에 연결하지 못했어요",
          description: "네트워크 연결을 확인하고 다시 시도해 주세요.",
        },
      };
    }
    // 지우기를 누르거나 새 요청이 시작됐다면 이 응답은 버린다.
    if (id === requestId.current) setPhase(next);
  }

  function reset() {
    requestId.current++;
    clearTimeout(copiedTimer.current);
    setInput("");
    setLastUrl("");
    setPhase({ name: "idle" });
    setPromptOpen(false);
    setPromptText("");
    setNotice(null);
    setCopied(false);
    inputRef.current?.focus();
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void convert(input);
  }

  async function copy() {
    if (!doc) return;
    setNotice(null);
    if (await writeClipboard(handoffText(doc, activePrompt))) {
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      setNotice({
        tone: "error",
        title: "클립보드에 복사하지 못했어요",
        description: "브라우저가 클립보드 접근을 막았어요. 브라우저 권한을 확인하고 다시 시도해 주세요.",
      });
    }
  }

  function download() {
    if (!doc) return;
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
    if (!doc) return;
    const name = targetName(target);
    const text = handoffText(doc, activePrompt);
    const plan = planOpen(target, text);
    if (plan.kind === "prefill") {
      setNotice(null);
      window.open(plan.url, "_blank", "noopener");
      return;
    }
    if (!(await writeClipboard(text))) {
      setNotice({
        tone: "error",
        title: "클립보드에 복사하지 못했어요",
        description: `브라우저가 클립보드 접근을 막았어요. ${name}을(를) 열지 않았어요. 복사하기 버튼으로 다시 시도해 주세요.`,
      });
      return;
    }
    window.open(plan.url, "_blank", "noopener");
    setNotice({
      tone: "info",
      title: "글이 길어서 클립보드에 복사했어요",
      description: `${name} 새 채팅에 붙여넣기(⌘V / Ctrl+V) 하세요. ${
        activePrompt ? "프롬프트와 " : ""
      }본문 전체가 들어 있어요.`,
    });
  }

  function changePrompt(text: string) {
    setPromptText(text);
    setNotice(null);
  }

  return (
    <div className="flex flex-col gap-6 text-sm">
      <header className="flex h-12 items-center justify-between">
        <div className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <span
            aria-hidden
            className="grid size-6 place-items-center rounded-sm bg-primary font-mono text-xs text-primary-foreground"
          >
            M↓
          </span>
          feedme
        </div>
        <ThemeToggle />
      </header>

      <section className="flex flex-col gap-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight max-sm:text-[22px]">
          웹 페이지를 Markdown으로
        </h1>
        <p className="text-[15px] text-muted-foreground">
          주소를 붙여넣으면 본문만 깔끔하게 뽑아 ChatGPT나 Claude로 바로 넘길 수 있어요.
        </p>
      </section>

      <div>
        <form onSubmit={onSubmit} noValidate className="flex gap-2 max-sm:flex-col">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="url" className="sr-only">
              웹 페이지 주소
            </label>
            <Input
              id="url"
              ref={inputRef}
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://example.com/article"
              value={input}
              aria-invalid={phase.name === "invalid"}
              aria-describedby={phase.name === "invalid" ? "url-error" : undefined}
              onChange={(event) => {
                setInput(event.target.value);
                if (phase.name === "invalid") setPhase({ name: "idle" });
              }}
              className="h-10 pr-10 text-[15px]"
            />
            {(input || phase.name !== "idle") && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="지우기"
                onClick={reset}
                className="absolute top-1 right-1 size-8 text-muted-foreground"
              >
                <XIcon />
              </Button>
            )}
          </div>
          <Button type="submit" size="lg" disabled={loading} className="px-3.5 max-sm:w-full">
            {loading ? (
              <>
                <Loader2Icon className="animate-spin" />
                변환 중…
              </>
            ) : (
              "변환"
            )}
          </Button>
        </form>
        {phase.name === "invalid" && (
          <p id="url-error" role="alert" className="mt-1.5 text-[13px] text-destructive">
            {phase.message}
          </p>
        )}
      </div>

      {(phase.name === "idle" || phase.name === "invalid") && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>변환할 페이지 주소를 넣어 주세요</EmptyTitle>
            <EmptyDescription>
              블로그 글, 기술 문서, 뉴스 기사처럼 본문이 있는 페이지에서 잘 동작해요.
            </EmptyDescription>
          </EmptyHeader>
          <ul className="flex flex-wrap justify-center gap-x-3.5 gap-y-1.5 text-[13px] text-muted-foreground">
            <li className="inline-flex items-center gap-1.5">
              <LinkIcon className="size-4" />
              주소 붙여넣기
            </li>
            <li className="inline-flex items-center gap-1.5">
              <FileTextIcon className="size-4" />
              본문 확인
            </li>
            <li className="inline-flex items-center gap-1.5">
              <SparklesIcon className="size-4" />
              LLM으로 열기
            </li>
          </ul>
        </Empty>
      )}

      {phase.name === "error" && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>{phase.copy.title}</AlertTitle>
          <AlertDescription>
            {phase.copy.description}
            <div className="mt-2">
              <Button variant="outline" onClick={() => void convert(lastUrl || input)}>
                다시 시도
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {loading && (
        <Card aria-busy="true" aria-label="변환 중">
          <CardHeader className="flex flex-col items-stretch gap-1.5">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="mt-1 h-6 w-[70%]" />
            <Skeleton className="h-3.5 w-56" />
          </CardHeader>
          <Separator />
          <CardContent className="flex flex-col gap-2.5">
            <Skeleton className="h-3.5" />
            <Skeleton className="h-3.5 w-[92%]" />
            <Skeleton className="h-3.5 w-[85%]" />
            <Skeleton className="h-3.5 w-[60%]" />
          </CardContent>
        </Card>
      )}

      {doc && (
        <Card>
          <CardHeader className="flex flex-col items-stretch gap-1.5">
            <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <span
                aria-hidden
                className="grid size-4 place-items-center rounded-[4px] bg-muted text-[10px] font-semibold"
              >
                {doc.domain.charAt(0).toUpperCase()}
              </span>
              {doc.domain}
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

              <ButtonGroup className="ml-auto">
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

            <div className="mt-2.5 flex flex-col items-start gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                aria-expanded={promptOpen}
                aria-controls="prompt-panel"
                onClick={() => {
                  setPromptOpen(!promptOpen);
                  setNotice(null);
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
                {notice.tone === "error" ? <AlertCircleIcon /> : <ClipboardCheckIcon />}
                <AlertTitle>{notice.title}</AlertTitle>
                <AlertDescription>{notice.description}</AlertDescription>
              </Alert>
            )}
          </CardHeader>
          <Separator />
          <CardContent>
            <MarkdownView markdown={doc.markdown} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
