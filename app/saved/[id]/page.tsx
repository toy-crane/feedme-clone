import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { DeleteArticleButton } from "@/features/saved-articles";
import { getSavedArticle } from "@/features/saved-articles/server";
import { ArticleCard } from "@/features/url-to-markdown";
import { createClient } from "@/lib/supabase/server";

export default async function SavedArticlePage({ params }: PageProps<"/saved/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect(`/auth/login?next=${encodeURIComponent(`/saved/${id}`)}`);

  const article = await getSavedArticle(id);
  if (!article) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:py-10">
      <Link
        href="/saved"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "self-start" })}
      >
        <ArrowLeftIcon />
        저장한 글
      </Link>
      <ArticleCard article={article} action={<DeleteArticleButton id={article.id} />}>
        <a
          href={article.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-w-0 items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          <span className="truncate">{article.url}</span>
          <ExternalLinkIcon className="size-3.5 shrink-0" />
        </a>
      </ArticleCard>
    </main>
  );
}
