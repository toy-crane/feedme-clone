import { notFound, redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { SavedPostView } from "./saved-post-view";

export default async function SavedPostPage(props: PageProps<"/saved/[id]">) {
  const { id } = await props.params;
  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect(`/auth/login?next=/saved/${encodeURIComponent(id)}`);

  // 숫자가 아닌 주소는 DB에 묻지 않고 찾을 수 없는 글로 본다.
  if (!/^\d+$/.test(id)) notFound();

  // 접근 규칙이 남의 글을 가린다. 없는 글과 남의 글은 똑같이 빈 결과로 돌아온다.
  const { data, error } = await supabase
    .from("saved_posts")
    .select("id, title, author, url, markdown, saved_at")
    .eq("id", Number(id))
    .maybeSingle();
  if (error) throw error;
  if (!data) notFound();

  return (
    <main className="flex flex-col gap-5">
      <SavedPostView
        post={{
          id: data.id as number,
          title: data.title as string,
          author: data.author as string,
          url: data.url as string,
          markdown: data.markdown as string,
          savedAt: data.saved_at as string,
        }}
      />
    </main>
  );
}
