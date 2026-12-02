"use client";

import { useRef, useState } from "react";
import { BookmarkCheckIcon, BookmarkIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

// saved: 저장됨, failed: 저장하지 못함, skipped: 저장하지 않고 다른 화면으로 보냄(로그인)
export type SaveOutcome = "saved" | "failed" | "skipped";

export function SaveButton({ onSave }: { onSave: () => Promise<SaveOutcome> }) {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const busy = useRef(false);

  async function save() {
    if (busy.current) return;
    busy.current = true;
    toast.dismiss();
    setState("saving");
    const outcome = await onSave();
    busy.current = false;
    setState(outcome === "saved" ? "saved" : "idle");
    if (outcome === "saved") toast.success("저장했어요");
    if (outcome === "failed") toast.error("저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
  }

  return (
    <Button variant="outline" disabled={state !== "idle"} onClick={save} className="shrink-0">
      {state === "saved" ? (
        <>
          <BookmarkCheckIcon data-icon="inline-start" />
          저장됨
        </>
      ) : (
        <>
          <BookmarkIcon data-icon="inline-start" />
          저장
        </>
      )}
    </Button>
  );
}
