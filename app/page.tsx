import { ThemeToggle } from "@/features/theme/theme-toggle";
import { Converter } from "@/features/url-to-markdown/components/converter";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:py-10">
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-heading text-lg font-semibold tracking-tight">
            URL → Markdown
          </h1>
          <p className="text-sm text-muted-foreground">
            웹 페이지를 Markdown으로 바꿔 LLM에 바로 넘겨요.
          </p>
        </div>
        <ThemeToggle />
      </header>
      <Converter />
    </main>
  );
}
