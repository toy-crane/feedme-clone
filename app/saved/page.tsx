import { redirect } from "next/navigation";

import { SavedList, type SavedDocSummary } from "@/components/saved-list";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "저장한 글 · feedme" };

export default async function SavedPage({ searchParams }: PageProps<"/saved">) {
  const supabase = await createClient();

  // 클라이언트 상태가 아니라 서버가 검증한 신원으로 접근을 정한다.
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    redirect("/auth/login?next=/saved");
  }

  const { data, error } = await supabase
    .from("saved_docs")
    .select("id, title, domain, saved_at")
    .eq("user_id", auth.claims.sub)
    .order("saved_at", { ascending: false });
  if (error) console.error("saved list failed", error);

  const { deleted } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <section className="flex flex-col gap-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight max-sm:text-[22px]">
          저장한 글
        </h1>
        <p className="text-[15px] text-muted-foreground">
          저장해 둔 변환 결과를 원문을 다시 가져오지 않고 그대로 열어 볼 수 있어요.
        </p>
      </section>
      <SavedList
        docs={error ? null : (data as SavedDocSummary[])}
        deletedTitle={typeof deleted === "string" && deleted ? deleted : undefined}
      />
    </main>
  );
}
