"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";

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

type Props = {
  title: string;
  author: string;
  meta?: ReactNode;
  actions?: ReactNode;
  markdown: string;
};

// 변환 결과와 저장한 글이 같은 읽기 화면과 내보내기를 쓰도록 묶는다.
export function ResultPanel({ title, author, meta, actions, markdown }: Props) {
  const [choice, setChoice] = useState<PromptChoice>("none");
  const [custom, setCustom] = useState("");

  const exportMarkdown = buildExportMarkdown(title, markdown);
  const prompt = promptText(choice, custom);

  async function copy() {
    toast.dismiss();
    await navigator.clipboard.writeText(exportMarkdown);
    toast.success("복사했어요");
  }

  function download() {
    toast.dismiss();
    const name = downloadFileName(title);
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
    <ResultView
      title={title}
      author={author}
      meta={meta}
      actions={actions}
      markdown={markdown}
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
  );
}
