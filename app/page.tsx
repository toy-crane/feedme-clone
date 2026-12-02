import { Converter } from "@/features/url-to-markdown/ui/converter";
import { ThemeToggle } from "@/features/url-to-markdown/ui/theme-toggle";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 pb-24 sm:px-6">
      <header className="flex items-center justify-between gap-3 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            md
          </span>
          URL → Markdown
        </div>
        <ThemeToggle />
      </header>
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
        <Converter />
      </main>
    </div>
  );
}
