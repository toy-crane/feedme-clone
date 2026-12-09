"use client";

import { CheckIcon, ChevronDownIcon, PlusIcon } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"];

export function PromptPanel({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const applied = value.trim().length > 0;
  const label = applied ? (open ? "프롬프트" : "프롬프트 적용됨") : "프롬프트 추가하기";

  return (
    <div className="flex flex-col items-start gap-2.5">
      <Button
        variant="secondary"
        size="sm"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        {applied ? <CheckIcon /> : <PlusIcon />}
        {label}
        <ChevronDownIcon
          className={open ? "rotate-180 transition-transform" : "transition-transform"}
        />
      </Button>
      <div id={panelId} hidden={!open} className="flex w-full flex-col gap-2.5">
        <Textarea
          aria-label="프롬프트"
          rows={3}
          placeholder="ex) 이 글을 요약해줘"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => {
            const pressed = value.trim() === preset;
            return (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={pressed ? "default" : "outline"}
                className="rounded-full"
                aria-pressed={pressed}
                onClick={() => onChange(pressed ? "" : preset)}
              >
                {preset}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
