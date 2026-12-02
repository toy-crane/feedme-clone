"use client";

import { useState } from "react";
import { Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

import { deleteSavedPost } from "../saved-posts";

type Props = {
  id: number;
  title: string;
  // true면 글자가 있는 버튼, false면 휴지통 아이콘 버튼
  labeled?: boolean;
  onDeleted: () => void;
};

export function DeletePostButton({ id, title, labeled = false, onDeleted }: Props) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function confirm() {
    setDeleting(true);
    toast.dismiss();
    const ok = await deleteSavedPost(createClient(), id);
    setDeleting(false);
    setOpen(false);
    if (!ok) {
      toast.error("지우지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
      return;
    }
    toast.success("삭제했어요");
    onDeleted();
  }

  return (
    <>
      {labeled ? (
        <Button variant="outline" aria-label={`${title} 삭제`} onClick={() => setOpen(true)}>
          <Trash2Icon data-icon="inline-start" />
          삭제
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${title} 삭제`}
          title="삭제"
          onClick={() => setOpen(true)}
          className="shrink-0 text-muted-foreground"
        >
          <Trash2Icon />
        </Button>
      )}
      <AlertDialog open={open} onOpenChange={(next) => !deleting && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>이 글을 지울까요?</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              「{title}」 글을 저장한 글에서 지워요. 되돌릴 수 없어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>취소</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deleting} onClick={confirm}>
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
