"use client";

import { useEffect, useState } from "react";
import { ChevronDownIcon, CopyIcon, DownloadIcon, ExternalLinkIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import type { LlmTarget } from "../export-text";

type Props = {
  promptPreview: string;
  onOpen: (target: LlmTarget) => void;
  onCopy: () => void;
  onDownload: () => void;
};

export function ExportMenu({ promptPreview, onOpen, onCopy, onDownload }: Props) {
  const [open, setOpen] = useState(false);

  // 마우스로 열어도 첫 항목에 포커스가 가도록 한다. (AC11a)
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('[role="menu"] [role="menuitem"]')?.focus()
    );
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger className={cn(buttonVariants(), "shrink-0")}>
        내보내기
        <ChevronDownIcon data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex justify-between gap-3">
            <span>LLM으로 열기</span>
            {promptPreview ? (
              <em className="font-normal text-foreground not-italic">{promptPreview}</em>
            ) : null}
          </DropdownMenuLabel>
          <DropdownMenuItem onClick={() => onOpen("chatgpt")}>
            ChatGPT로 열기
            <ExternalLinkIcon className="ml-auto" />
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onOpen("claude")}>
            Claude로 열기
            <ExternalLinkIcon className="ml-auto" />
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onCopy}>
          복사하기
          <CopyIcon className="ml-auto" />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDownload}>
          .md 다운로드
          <DownloadIcon className="ml-auto" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
