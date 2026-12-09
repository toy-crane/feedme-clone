"use client";

import { CheckIcon, CircleAlertIcon, Loader2Icon, XIcon } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import {
  buildFileName,
  buildMarkdown,
  planLlmLaunch,
  type LlmService,
} from "../markdown-export";
import { normalizeUrl } from "../normalize-url";
import { ExportMenu } from "./export-menu";
import { MarkdownView } from "./markdown-view";
import { PromptPanel } from "./prompt-panel";

type Result = { title: string; author: string; markdown: string; url: string };
type Status = { title: string; description: string };

const INPUT_ERROR = "올바른 웹 주소(http 또는 https)를 입력해 주세요.";

export function Converter() {
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const requestId = useRef(0);
  const statusTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(statusTimer.current), []);

  function notify(next: Status) {
    setStatus(next);
    clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(null), 6000);
  }

  async function convert() {
    const url = normalizeUrl(input);
    if (!url) {
      setInputError(INPUT_ERROR);
      return;
    }
    const id = ++requestId.current;
    setInputError(null);
    setError(null);
    setResult(null);
    setStatus(null);
    setLoading(true);
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (id !== requestId.current) return;
      if (!res.ok) {
        setError(data?.error?.message ?? "변환하지 못했어요.");
      } else {
        setResult({ ...data, url });
      }
    } catch {
      if (id === requestId.current) setError("네트워크 오류로 변환하지 못했어요.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!loading) void convert();
  }

  function clear() {
    requestId.current++;
    setInput("");
    setInputError(null);
    setError(null);
    setResult(null);
    setStatus(null);
    setLoading(false);
  }

  const markdown = result ? buildMarkdown(result.title, result.markdown) : "";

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
    if (!result) return;
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = buildFileName(result.title, result.url);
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
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent>
          <form onSubmit={onSubmit} className="flex flex-col gap-2" noValidate>
            <Label htmlFor="url">웹 페이지 주소</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="url"
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder="https://stephango.com/saw"
                className="h-10 min-w-0 flex-[1_1_100%] sm:flex-1"
                value={input}
                aria-invalid={inputError ? true : undefined}
                aria-describedby={inputError ? "url-error" : undefined}
                onChange={(e) => setInput(e.target.value)}
              />
              <Button type="submit" size="lg" className="flex-1 sm:flex-none" disabled={loading}>
                {loading && <Loader2Icon className="animate-spin" />}
                변환
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="flex-1 sm:flex-none"
                onClick={clear}
                disabled={!input && !result && !error && !inputError && !loading}
              >
                <XIcon />
                지우기
              </Button>
            </div>
            {inputError && (
              <p id="url-error" className="text-sm text-destructive">
                {inputError}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <Card aria-busy="true" aria-live="polite" aria-label="변환 중">
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-6.5 w-3/5" />
            <Skeleton className="h-3.5 w-[30%]" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-[94%]" />
            <Skeleton className="h-3.5 w-[98%]" />
            <Skeleton className="h-3.5 w-[62%]" />
          </CardContent>
        </Card>
      ) : error ? (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>페이지를 가져오지 못했어요</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
          <Button
            variant="outline"
            className="mt-2 w-full justify-self-start sm:w-auto"
            onClick={() => void convert()}
          >
            다시 시도
          </Button>
        </Alert>
      ) : result ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl leading-snug">{result.title || result.url}</CardTitle>
            {result.author && <CardDescription>저자 {result.author}</CardDescription>}
          </CardHeader>
          <CardContent className="flex flex-col gap-3.5">
            <div className="flex justify-end">
              <ExportMenu onCopy={copy} onDownload={download} onOpenLlm={openLlm} />
            </div>
            <PromptPanel value={prompt} onChange={setPrompt} />
            <MarkdownView markdown={result.markdown} />
            {status && (
              <Alert role="status">
                <CheckIcon />
                <AlertTitle>{status.title}</AlertTitle>
                <AlertDescription>{status.description}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      ) : (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyTitle>변환한 결과가 여기에 보여요</EmptyTitle>
            <EmptyDescription>주소를 붙여넣고 변환을 눌러 보세요.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  );
}
