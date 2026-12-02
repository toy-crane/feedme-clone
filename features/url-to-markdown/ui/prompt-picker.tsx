"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { PromptChoice } from "../export-text";

const OPTIONS: { value: PromptChoice; label: string }[] = [
  { value: "none", label: "없음" },
  { value: "summarize", label: "요약해줘" },
  { value: "translate", label: "한국어로 번역해줘" },
  { value: "explain", label: "쉽게 설명해줘" },
  { value: "custom", label: "직접 입력" },
];

type Props = {
  choice: PromptChoice;
  custom: string;
  onChoice: (c: PromptChoice) => void;
  onCustom: (v: string) => void;
};

export function PromptPicker({ choice, custom, onChoice, onCustom }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2.5">
        <span id="prompt-label" className="text-sm text-muted-foreground">
          LLM에 넘길 프롬프트
        </span>
        <Select
          value={choice}
          items={OPTIONS}
          onValueChange={(v) => onChoice(v as PromptChoice)}
        >
          <SelectTrigger aria-labelledby="prompt-label" size="sm" className="min-w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {choice === "custom" ? (
        <div className="flex flex-col gap-1.5">
          <Input
            autoFocus
            value={custom}
            onChange={(e) => onCustom(e.target.value)}
            placeholder="예: 핵심만 세 줄로 정리해줘"
            aria-label="직접 입력 프롬프트"
          />
          <p className="text-xs text-muted-foreground">
            이번 한 번만 쓰이고 저장하지 않아요. ChatGPT·Claude로 열 때 본문 앞에 붙어요.
          </p>
        </div>
      ) : null}
    </div>
  );
}
