"use client";

import {
  AlertCircleIcon,
  BookmarkCheckIcon,
  BookmarkIcon,
  FileTextIcon,
  Loader2Icon,
  LogInIcon,
  SparklesIcon,
  LinkIcon,
  XIcon,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { DocCard, type DocNotice, type SaveState } from "@/components/doc-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
import {
  ERROR_COPY,
  isApiErrorCode,
  type ErrorCopy,
} from "@/lib/errors";
import type { ConvertedDoc } from "@/lib/export";
import { normalizeUrl } from "@/lib/url";

type Phase =
  | { name: "idle" }
  | { name: "invalid"; message: string }
  | { name: "loading" }
  | { name: "error"; copy: ErrorCopy }
  | { name: "result"; doc: ConvertedDoc };

type SaveOutcome = "saved" | "updated" | "unauthenticated" | "failed";

const SAVE_NOTICES: Record<SaveOutcome, DocNotice> = {
  saved: {
    tone: "info",
    icon: BookmarkCheckIcon,
    title: "저장했어요",
    description: "저장한 글 목록에서 언제든 다시 열어 볼 수 있어요.",
    action: { label: "저장한 글 보기", href: "/saved" },
  },
  updated: {
    tone: "info",
    icon: BookmarkCheckIcon,
    title: "이미 저장한 글이라 새 내용으로 바꿨어요",
    description: "예전에 저장한 내용 대신 방금 변환한 내용이 남아요. 목록 맨 위로 올라갔어요.",
    action: { label: "저장한 글 보기", href: "/saved" },
  },
  unauthenticated: {
    tone: "info",
    icon: BookmarkIcon,
    title: "로그인하면 저장할 수 있어요",
    description: "저장한 글은 내 계정에 남아 언제든 다시 열어 볼 수 있어요.",
    action: { label: "로그인", href: "/auth/login", icon: LogInIcon },
  },
  failed: {
    tone: "error",
    title: "저장하지 못했어요",
    description: "네트워크 연결을 확인하고 다시 저장해 주세요. 변환 결과는 그대로 남아 있어요.",
  },
};

async function requestSave(doc: ConvertedDoc): Promise<SaveOutcome> {
  try {
    const { title, author, url, domain, markdown } = doc;
    const response = await fetch("/api/saved", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title, author, url, domain, markdown }),
    });
    if (response.status === 401) return "unauthenticated";
    if (!response.ok) return "failed";
    const data = await response.json();
    return data?.status === "updated" ? "updated" : "saved";
  } catch {
    return "failed";
  }
}

export function Converter() {
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [lastUrl, setLastUrl] = useState("");
  const [promptOpen, setPromptOpen] = useState(false);
  const [promptText, setPromptText] = useState("");
  const [notice, setNotice] = useState<DocNotice | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const requestId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const loading = phase.name === "loading";
  const doc = phase.name === "result" ? phase.doc : null;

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
    setSaveState("idle");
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
    setInput("");
    setLastUrl("");
    setPhase({ name: "idle" });
    setPromptOpen(false);
    setPromptText("");
    setNotice(null);
    setSaveState("idle");
    inputRef.current?.focus();
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void convert(input);
  }

  async function save() {
    if (!doc || saveState !== "idle") return;
    const id = requestId.current;
    setNotice(null);
    setSaveState("saving");
    const outcome = await requestSave(doc);
    // 지우기를 누르거나 새 변환이 시작됐다면 이 결과는 버린다.
    if (id !== requestId.current) return;
    setSaveState(outcome === "saved" || outcome === "updated" ? "saved" : "idle");
    setNotice(SAVE_NOTICES[outcome]);
  }

  return (
    <div className="flex flex-col gap-6 text-sm">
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
        <DocCard
          doc={doc}
          promptOpen={promptOpen}
          onPromptOpenChange={setPromptOpen}
          promptText={promptText}
          onPromptTextChange={setPromptText}
          notice={notice}
          onNoticeChange={setNotice}
          save={{ state: saveState, onSave: () => void save() }}
        />
      )}
    </div>
  );
}
