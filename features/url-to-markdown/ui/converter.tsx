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
import { normalizeUrl } from "../normalize-url";
import { ResultPanel } from "./result-panel";
import { SaveButton, type SaveOutcome } from "./save-button";

export type SaveRequest = { url: string; title: string; author: string; markdown: string };

type Phase =
  | { name: "idle" }
  | { name: "loading" }
  | { name: "error"; code: ConvertErrorCode }
  | { name: "result"; url: string; title: string; author: string; markdown: string };

type Props = {
  // 있으면 결과 화면에 저장 버튼이 생긴다. 저장하는 방법은 부모가 정한다.
  onSave?: (post: SaveRequest) => Promise<SaveOutcome>;
};

export function Converter({ onSave }: Props) {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>({ name: "idle" });

  const busy = phase.name === "loading";

  function clear() {
    toast.dismiss();
    setUrl("");
    setPhase({ name: "idle" });
  }

  async function convert(e: FormEvent) {
    e.preventDefault();
    if (!url.trim() || busy) return;
    toast.dismiss();
    setPhase({ name: "loading" });
    // 저장할 때는 입력창이 아니라 변환한 그 주소를 쓴다.
    const normalized = normalizeUrl(url);
    const converted = normalized.ok ? normalized.url : url.trim();
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as ConvertResult;
      setPhase(
        data.ok
          ? {
              name: "result",
              url: converted,
              title: data.title,
              author: data.author,
              markdown: data.markdown,
            }
          : { name: "error", code: data.code }
      );
    } catch {
      setPhase({ name: "error", code: "unreachable" });
    }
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
        <ResultPanel
          title={phase.title}
          author={phase.author}
          markdown={phase.markdown}
          actions={
            onSave ? (
              <SaveButton
                onSave={() =>
                  onSave({
                    url: phase.url,
                    title: phase.title,
                    author: phase.author,
                    markdown: phase.markdown,
                  })
                }
              />
            ) : undefined
          }
        />
      ) : null}
    </div>
  );
}
