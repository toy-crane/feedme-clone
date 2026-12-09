import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

export default function SavedArticleNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:py-10">
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>찾을 수 없는 글이에요</EmptyTitle>
          <EmptyDescription>삭제했거나 주소가 잘못된 글이에요.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/saved" className={buttonVariants({ variant: "outline" })}>
            저장한 글 목록으로
          </Link>
        </EmptyContent>
      </Empty>
    </main>
  );
}
