"use client";

import { BookmarkCheckIcon, BookmarkIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

import { saveArticle, type ArticleToSave, type SaveArticleResult } from "../actions";

type State = { status: "idle" | "saving" } | SaveArticleResult;

export function SaveArticleButton({
  article,
  signedIn,
}: {
  article: ArticleToSave;
  signedIn: boolean;
}) {
  const [state, setState] = useState<State>({ status: "idle" });

  if (!signedIn) {
    return (
      <p className="flex min-h-9 items-center gap-1 text-sm text-muted-foreground">
        로그인하면 저장할 수 있어요.
        <Link
          href="/auth/login?next=%2F"
          className={buttonVariants({ variant: "link", size: "sm", className: "px-1" })}
        >
          로그인
        </Link>
      </p>
    );
  }

  async function save() {
    setState({ status: "saving" });
    try {
      setState(await saveArticle(article));
    } catch {
      setState({ status: "error", message: "저장하지 못했어요. 다시 시도해 주세요." });
    }
  }

  const savedId = state.status === "saved" || state.status === "duplicate" ? state.id : null;

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      {state.status === "duplicate" && (
        <p role="status" className="text-sm text-muted-foreground">
          이미 저장한 글이에요
        </p>
      )}
      {savedId && (
        <Link
          href={`/saved/${savedId}`}
          className={buttonVariants({ variant: "link", size: "sm", className: "px-1" })}
        >
          저장한 글 보기
        </Link>
      )}
      <Button
        variant="outline"
        onClick={() => void save()}
        disabled={state.status === "saving" || savedId !== null}
      >
        {state.status === "saving" ? (
          <Loader2Icon className="animate-spin" />
        ) : savedId ? (
          <BookmarkCheckIcon />
        ) : (
          <BookmarkIcon />
        )}
        {savedId ? "저장됨" : "저장"}
      </Button>
    </div>
  );
}
