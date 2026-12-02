import Link from "next/link";
import { BookmarkIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export default function SavedPostNotFound() {
  return (
    <main className="flex flex-col gap-5">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookmarkIcon />
          </EmptyMedia>
          <EmptyTitle>찾을 수 없는 글이에요</EmptyTitle>
          <EmptyDescription>지웠거나 내 계정에 없는 글이에요.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/saved" className={buttonVariants()}>
            저장한 글로 돌아가기
          </Link>
        </EmptyContent>
      </Empty>
    </main>
  );
}
