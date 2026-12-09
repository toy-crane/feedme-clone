import { redirect } from "next/navigation";

import { SavedArticleList } from "@/features/saved-articles";
import { listSavedArticles } from "@/features/saved-articles/server";
import { createClient } from "@/lib/supabase/server";

export default async function SavedPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/auth/login?next=/saved");

  const articles = await listSavedArticles();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:py-10">
      <header className="flex flex-col gap-0.5">
        <h1 className="font-heading text-lg font-semibold tracking-tight">저장한 글</h1>
        <p className="text-sm text-muted-foreground">저장할 때의 내용 그대로 다시 볼 수 있어요.</p>
      </header>
      <SavedArticleList articles={articles} />
    </main>
  );
}
