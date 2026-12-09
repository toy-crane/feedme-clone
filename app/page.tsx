import { createClient } from "@/lib/supabase/server";

import { HomeConverter } from "./_components/home-converter";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:py-10">
      <header className="flex flex-col gap-0.5">
        <h1 className="font-heading text-lg font-semibold tracking-tight">
          URL → Markdown
        </h1>
        <p className="text-sm text-muted-foreground">
          웹 페이지를 Markdown으로 바꿔 LLM에 바로 넘겨요.
        </p>
      </header>
      <HomeConverter signedIn={Boolean(data?.claims)} />
    </main>
  );
}
