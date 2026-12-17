import { redirect } from "next/navigation";

import { SavedDocMissing } from "@/components/saved-doc-missing";
import { SavedDocView } from "@/components/saved-doc-view";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "저장한 글 · feedme" };

// 형식이 틀린 식별자는 DB에 묻지 않고 찾을 수 없는 글로 본다.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function SavedDocPage({ params }: PageProps<"/saved/[id]">) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    redirect(`/auth/login?next=${encodeURIComponent(`/saved/${id}`)}`);
  }

  // RLS가 본인 글만 돌려주므로, 남의 글은 없는 글과 똑같이 보인다.
  const { data: doc, error } = UUID.test(id)
    ? await supabase
        .from("saved_docs")
        .select("id, title, author, url, domain, markdown, saved_at")
        .eq("id", id)
        .eq("user_id", auth.claims.sub)
        .maybeSingle()
    : { data: null, error: null };
  if (error) throw error;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-6 text-sm sm:px-6">
      {doc ? <SavedDocView doc={doc} /> : <SavedDocMissing />}
    </main>
  );
}
