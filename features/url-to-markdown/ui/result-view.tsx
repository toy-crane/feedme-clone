"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { MarkdownBody } from "./markdown-body";
import { ExportMenu } from "./export-menu";
import { PromptPicker } from "./prompt-picker";
import type { LlmTarget, PromptChoice } from "../export-text";

type Props = {
  title: string;
  author: string;
  markdown: string;
  promptChoice: PromptChoice;
  customPrompt: string;
  promptPreview: string;
  onPromptChoice: (c: PromptChoice) => void;
  onCustomPrompt: (v: string) => void;
  onOpen: (target: LlmTarget) => void;
  onCopy: () => void;
  onDownload: () => void;
};

export function ResultView(props: Props) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <article className="flex flex-col gap-4">
      <div ref={sentinel} aria-hidden className="h-px" />
      <header
        data-stuck={stuck}
        className={cn(
          "sticky top-0 z-20 -mt-4 flex gap-4 bg-background py-3 max-sm:flex-col",
          stuck ? "items-center border-b max-sm:items-stretch" : "items-start"
        )}
      >
        <div className={cn("min-w-0 flex-1", stuck && "max-sm:hidden")}>
          <h2
            className={cn(
              "font-heading font-semibold tracking-tight text-balance",
              stuck ? "truncate text-base" : "text-2xl"
            )}
          >
            {props.title}
          </h2>
          {props.author && !stuck ? (
            <p className="mt-1.5 text-sm text-muted-foreground">{props.author}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 max-sm:[&>button]:flex-1">
          <ExportMenu
            promptPreview={props.promptPreview}
            onOpen={props.onOpen}
            onCopy={props.onCopy}
            onDownload={props.onDownload}
          />
        </div>
      </header>
      <PromptPicker
        choice={props.promptChoice}
        custom={props.customPrompt}
        onChoice={props.onPromptChoice}
        onCustom={props.onCustomPrompt}
      />
      <MarkdownBody markdown={props.markdown} />
    </article>
  );
}
