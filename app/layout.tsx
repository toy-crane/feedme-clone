import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { AuthNav } from "@/features/auth/ui/auth-nav";
import { ThemeToggle } from "@/features/url-to-markdown/ui/theme-toggle";
import { cn } from "@/lib/utils";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "URL → Markdown",
  description: "웹 페이지 URL을 Markdown으로 바꿔 LLM에 바로 넘기세요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 pb-24 sm:px-6">
            <header className="flex items-center justify-between gap-3 py-3">
              <Link href="/" className="flex shrink-0 items-center gap-2 text-sm font-semibold">
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
                  md
                </span>
                {/* 좁은 화면에서는 저장한 글 링크가 들어갈 자리를 위해 글자를 숨긴다. */}
                <span className="whitespace-nowrap max-sm:sr-only">URL → Markdown</span>
              </Link>
              <div className="flex items-center gap-1">
                <AuthNav />
                <ThemeToggle />
              </div>
            </header>
            {children}
          </div>
          <Toaster closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
