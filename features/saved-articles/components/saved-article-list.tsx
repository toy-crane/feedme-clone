import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";

export type SavedArticleSummary = { id: string; title: string; url: string; createdAt: string };

const savedDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });

function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function SavedArticleList({ articles }: { articles: SavedArticleSummary[] }) {
  if (articles.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>아직 저장한 글이 없어요</EmptyTitle>
          <EmptyDescription>홈에서 웹 페이지를 변환한 뒤 저장을 눌러 보세요.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            변환하러 가기
          </Link>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <ItemGroup className="gap-2">
      {articles.map((article) => (
        <Item key={article.id} variant="outline" render={<Link href={`/saved/${article.id}`} />}>
          <ItemContent className="min-w-0">
            <ItemTitle className="line-clamp-2 break-all">{article.title || article.url}</ItemTitle>
            <ItemDescription className="flex gap-2">
              <span className="truncate">{hostOf(article.url)}</span>
              <span aria-hidden>·</span>
              <time dateTime={article.createdAt} className="shrink-0">
                {savedDate.format(new Date(article.createdAt))}
              </time>
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <ChevronRightIcon className="size-4 text-muted-foreground" />
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
}
