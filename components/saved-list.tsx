import { AlertCircleIcon, BookmarkIcon, CheckIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { RetryButton } from "@/components/retry-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { formatSavedDate } from "@/lib/saved-docs";

export type SavedDocSummary = { id: string; title: string; domain: string; saved_at: string };

type SavedListProps = {
  /** null이면 목록을 불러오지 못한 상태다. */
  docs: SavedDocSummary[] | null;
  /** 방금 삭제한 글의 제목. */
  deletedTitle?: string;
};

export function SavedList({ docs, deletedTitle }: SavedListProps) {
  return (
    <>
      {deletedTitle && (
        <Alert role="status">
          <CheckIcon />
          <AlertTitle>“{deletedTitle}”을(를) 삭제했어요</AlertTitle>
        </Alert>
      )}

      {docs === null ? (
        <Alert variant="destructive" role="alert">
          <AlertCircleIcon />
          <AlertTitle>저장한 글을 불러오지 못했어요</AlertTitle>
          <AlertDescription>
            네트워크 연결을 확인하고 다시 시도해 주세요.
            <div className="mt-2">
              <RetryButton />
            </div>
          </AlertDescription>
        </Alert>
      ) : docs.length === 0 ? (
        <Empty className="flex-none border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookmarkIcon />
            </EmptyMedia>
            <EmptyTitle>아직 저장한 글이 없어요</EmptyTitle>
            <EmptyDescription>변환 결과에서 저장을 누르면 여기에 모여요.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              변환하러 가기
            </Link>
          </EmptyContent>
        </Empty>
      ) : (
        <Card className="gap-0 py-0">
          <ul aria-label="저장한 글 목록" className="divide-y">
            {docs.map((doc) => (
              <li key={doc.id}>
                <Item
                  render={<Link href={`/saved/${doc.id}`} />}
                  className="rounded-none px-4 py-3.5"
                >
                  <ItemMedia
                    aria-hidden
                    className="size-7 rounded-md bg-muted text-xs font-semibold text-muted-foreground"
                  >
                    {doc.domain.charAt(0).toUpperCase()}
                  </ItemMedia>
                  <ItemContent className="min-w-0">
                    <ItemTitle className="line-clamp-2 w-auto text-[15px] wrap-anywhere">
                      {doc.title}
                    </ItemTitle>
                    <ItemDescription className="flex min-w-0 items-center gap-1.5 text-[13px]">
                      <span className="truncate">{doc.domain}</span>
                      <span aria-hidden className="opacity-60">
                        ·
                      </span>
                      <span className="shrink-0 tabular-nums">{formatSavedDate(doc.saved_at)}</span>
                    </ItemDescription>
                  </ItemContent>
                  <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Item>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
