"use client";

import { useState, type FormEvent } from "react";
import { Loader2Icon, TriangleAlertIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import type { ConvertErrorCode, ConvertResult } from "../convert";
import { ERROR_MESSAGES } from "../error-messages";
import {
  buildExportMarkdown,
  buildHandoff,
  downloadFileName,
  promptPreview,
  promptText,
  type LlmTarget,
  type PromptChoice,
} from "../export-text";
import { ResultView } from "./result-view";

type Phase =
  | { name: "idle" }
  | { name: "loading" }
  | { name: "error"; code: ConvertErrorCode }
  | { name: "result"; title: string; author: string; markdown: string };

export function Converter() {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [choice, setChoice] = useState<PromptChoice>("none");
  const [custom, setCustom] = useState("");

  const busy = phase.name === "loading";

  function resetPrompt() {
    setChoice("none");
    setCustom("");
  }

  function clear() {
    toast.dismiss();
    setUrl("");
    setPhase({ name: "idle" });
    resetPrompt();
  }

  async function convert(e: FormEvent) {
    e.preventDefault();
    if (!url.trim() || busy) return;
    toast.dismiss();
    resetPrompt();
    setPhase({ name: "loading" });
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as ConvertResult;
      setPhase(
        data.ok
          ? { name: "result", title: data.title, author: data.author, markdown: data.markdown }
          : { name: "error", code: data.code }
      );
    } catch {
      setPhase({ name: "error", code: "unreachable" });
    }
  }

  const exportMarkdown =
    phase.name === "result" ? buildExportMarkdown(phase.title, phase.markdown) : "";
  const prompt = promptText(choice, custom);

  async function copy() {
    toast.dismiss();
    await navigator.clipboard.writeText(exportMarkdown);
    toast.success("복사했어요");
  }

  function download() {
    if (phase.name !== "result") return;
    toast.dismiss();
    const name = downloadFileName(phase.title);
    const link = document.createElement("a");
    const blobUrl = URL.createObjectURL(new Blob([exportMarkdown], { type: "text/markdown" }));
    link.href = blobUrl;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
    toast.success(`${name} 파일을 저장했어요`);
  }

  async function openLlm(target: LlmTarget) {
    toast.dismiss();
    const handoff = buildHandoff(target, prompt, exportMarkdown);
    const label = target === "chatgpt" ? "ChatGPT" : "Claude";
    if (handoff.mode === "url") {
      window.open(handoff.url, "_blank", "noopener,noreferrer");
      toast.success(`${label} 새 탭을 열었어요`);
      return;
    }
    // 팝업 차단을 피하려고 탭을 먼저 연 뒤 클립보드에 복사한다.
    window.open(handoff.openUrl, "_blank", "noopener,noreferrer");
    await navigator.clipboard.writeText(handoff.text);
    toast.info("복사했어요. 새 대화에 붙여넣으세요 (⌘V / Ctrl+V)", {
      description: `본문이 길어 주소에 담을 수 없어서, ${prompt ? "프롬프트와 " : ""}본문 전체를 클립보드에 넣고 ${label} 새 대화를 열었어요.`,
      duration: Infinity,
      closeButton: true,
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={convert} className="flex gap-2" autoComplete="off" noValidate>
        <div className="relative min-w-0 flex-1">
          <Input
            type="text"
            inputMode="url"
            value={url}
            disabled={busy}
            onChange={(e) => {
              setUrl(e.target.value);
              if (phase.name === "error") setPhase({ name: "idle" });
            }}
            placeholder="https://example.com/article"
            aria-label="웹 페이지 URL"
            aria-invalid={phase.name === "error"}
            className="h-10 pr-10"
          />
          {url && !busy ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="지우기"
              title="지우기"
              onClick={clear}
              className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
            >
              <XIcon />
            </Button>
          ) : null}
        </div>
        <Button type="submit" size="lg" disabled={busy || !url.trim()}>
          {busy ? (
            <>
              <Loader2Icon className="animate-spin" data-icon="inline-start" />
              변환 중
            </>
          ) : (
            "변환"
          )}
        </Button>
      </form>

      <div aria-live="polite">
        {phase.name === "error" ? (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertTitle>{ERROR_MESSAGES[phase.code].title}</AlertTitle>
            <AlertDescription>{ERROR_MESSAGES[phase.code].description}</AlertDescription>
          </Alert>
        ) : null}
      </div>

      {phase.name === "loading" ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-1/4" />
          </div>
          <Skeleton className="h-32" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-3.5" />
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3.5 w-3/5" />
          </div>
        </div>
      ) : null}

      {phase.name === "result" ? (
        <ResultView
          title={phase.title}
          author={phase.author}
          markdown={phase.markdown}
          promptChoice={choice}
          customPrompt={custom}
          promptPreview={promptPreview(prompt)}
          onPromptChoice={(c) => {
            toast.dismiss();
            setChoice(c);
          }}
          onCustomPrompt={setCustom}
          onOpen={openLlm}
          onCopy={copy}
          onDownload={download}
        />
      ) : null}
    </div>
  );
}
