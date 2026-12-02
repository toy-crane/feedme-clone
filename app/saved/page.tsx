import Link from "next/link";
import { redirect } from "next/navigation";
import { BookmarkIcon, TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { SavedPostList } from "@/features/saved-posts/ui/saved-post-list";
import { createClient } from "@/lib/supabase/server";

export default async function SavedPage() {
  const supabase = await createClient();

  // 서버에서 검증된 신원으로만 판단한다. proxy의 보호와 별개로 한 번 더 확인한다.
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/saved");

  const { data, error } = await supabase
    .from("saved_posts")
    .select("id, title, author, url, saved_at")
    .eq("user_id", userId)
    .order("saved_at", { ascending: false });

  const posts = (data ?? []).map((row) => ({
    id: row.id as number,
    title: row.title as string,
    author: row.author as string,
    url: row.url as string,
    savedAt: row.saved_at as string,
  }));

  return (
    <main className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
          저장한 글
        </h1>
        {!error && posts.length > 0 ? (
          <span className="text-sm text-muted-foreground">{posts.length}개</span>
        ) : null}
      </div>

      {error ? (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>저장한 글을 불러오지 못했어요</AlertTitle>
          <AlertDescription>잠시 뒤에 다시 시도해 주세요.</AlertDescription>
        </Alert>
      ) : posts.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookmarkIcon />
            </EmptyMedia>
            <EmptyTitle>아직 저장한 글이 없어요</EmptyTitle>
            <EmptyDescription>변환한 글에서 저장을 누르면 여기에 모여요.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/" className={buttonVariants()}>
              변환하러 가기
            </Link>
          </EmptyContent>
        </Empty>
      ) : (
        <SavedPostList posts={posts} />
      )}
    </main>
  );
}
