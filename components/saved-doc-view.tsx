"use client";

import { ChevronLeftIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { DocCard, type DocNotice } from "@/components/doc-card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ConvertedDoc } from "@/lib/export";
import { formatSavedAt } from "@/lib/saved-docs";

type SavedDoc = ConvertedDoc & { id: string; saved_at: string };

const DELETE_FAILED: DocNotice = {
  tone: "error",
  title: "삭제하지 못했어요",
  description: "잠시 뒤 다시 시도해 주세요. 글은 그대로 남아 있어요.",
};

async function requestDelete(id: string): Promise<boolean> {
  try {
    const response = await fetch(`/api/saved/${id}`, { method: "DELETE" });
    return response.ok;
  } catch {
    return false;
  }
}

export function SavedDocView({ doc }: { doc: SavedDoc }) {
  const router = useRouter();
  const [promptOpen, setPromptOpen] = useState(false);
  const [promptText, setPromptText] = useState("");
  const [notice, setNotice] = useState<DocNotice | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    setDeleting(true);
    if (await requestDelete(doc.id)) {
      router.push(`/saved?deleted=${encodeURIComponent(doc.title)}`);
      return;
    }
    setDeleting(false);
    setConfirmOpen(false);
    setNotice(DELETE_FAILED);
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <Link href="/saved" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ChevronLeftIcon />
          저장한 글
        </Link>
        <AlertDialog open={confirmOpen} onOpenChange={(open) => !deleting && setConfirmOpen(open)}>
          <AlertDialogTrigger
            render={<Button variant="destructive" size="sm" />}
            onClick={() => setNotice(null)}
          >
            <Trash2Icon />
            삭제
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>이 글을 삭제할까요?</AlertDialogTitle>
              <AlertDialogDescription>
                “{doc.title}”을(를) 저장한 글에서 지워요. 지운 글은 되돌릴 수 없어요.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>취소</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={deleting}
                onClick={() => void remove()}
              >
                {deleting && <Loader2Icon className="animate-spin" />}
                삭제
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <DocCard
        doc={doc}
        promptOpen={promptOpen}
        onPromptOpenChange={setPromptOpen}
        promptText={promptText}
        onPromptTextChange={setPromptText}
        notice={notice}
        onNoticeChange={setNotice}
        savedAt={formatSavedAt(doc.saved_at)}
      />
    </>
  );
}
