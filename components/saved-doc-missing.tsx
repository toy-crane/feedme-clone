import { ChevronLeftIcon, SearchXIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

/** 없는 글이나 남의 글 주소로 들어왔을 때의 화면. 남의 글이 있다는 사실도 드러내지 않는다. */
export function SavedDocMissing() {
  return (
    <>
      <div>
        <Link href="/saved" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ChevronLeftIcon />
          저장한 글
        </Link>
      </div>
      <Empty className="flex-none border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>글을 찾을 수 없어요</EmptyTitle>
          <EmptyDescription>삭제했거나 주소가 잘못된 글이에요.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/saved" className={buttonVariants({ variant: "outline" })}>
            저장한 글로 돌아가기
          </Link>
        </EmptyContent>
      </Empty>
    </>
  );
}
