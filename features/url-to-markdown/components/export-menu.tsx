"use client";

import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { LlmService } from "../markdown-export";

export function ExportMenu({
  onCopy,
  onDownload,
  onOpenLlm,
}: {
  onCopy: () => Promise<boolean>;
  onDownload: () => void;
  onOpenLlm: (service: LlmService) => void;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    if (!(await onCopy())) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  }

  return (
    <ButtonGroup>
      <Button variant="outline" onClick={copy}>
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? "복사됨" : "복사하기"}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="icon" aria-label="더 보기" />
          }
        >
          <ChevronDownIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuItem onClick={onDownload}>
            <DownloadIcon />
            마크다운 다운로드
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onOpenLlm("chatgpt")}>
            <ExternalLinkIcon />
            ChatGPT에서 열기
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onOpenLlm("claude")}>
            <ExternalLinkIcon />
            Claude에서 열기
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}
