import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { AuthNav } from "@/features/auth";
import { themeInitScript } from "@/features/theme/theme-script";
import { ThemeToggle } from "@/features/theme/theme-toggle";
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
  description: "웹 페이지를 Markdown으로 바꿔 LLM에 바로 넘겨요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-4">
          <Link href="/" className="font-heading text-sm font-semibold tracking-tight">
            URL → Markdown
          </Link>
          <nav className="flex items-center gap-1">
            <AuthNav />
            <ThemeToggle />
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
