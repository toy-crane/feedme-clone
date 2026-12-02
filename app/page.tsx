import { createClient } from "@/lib/supabase/server";

import { HomeConverter } from "./home-converter";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  return (
    <main className="flex flex-col gap-5">
      <div>
        <h1 className="font-heading text-2xl break-keep font-semibold tracking-tight text-balance sm:text-3xl">
          웹 페이지를 Markdown으로 바꿔 LLM에 바로 넘기세요
        </h1>
        <p className="mt-2 break-keep leading-relaxed text-muted-foreground">
          URL을 붙여 넣으면 본문만 뽑아 Markdown으로 보여 드려요. 복사하거나 파일로 받고,
          ChatGPT·Claude로 바로 열 수도 있어요.
        </p>
      </div>
      <HomeConverter userId={data?.claims?.sub ?? null} />
    </main>
  );
}
