import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

// 서버에서 검증한 신원(getClaims)으로 로그인 상태를 정한다.
export async function SiteHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  return (
    <header className="mx-auto flex h-12 w-full max-w-3xl items-center justify-between px-4 pt-3 sm:px-6">
      <Link
        href="/"
        className="flex items-center gap-2 text-[15px] font-semibold tracking-tight"
      >
        <span
          aria-hidden
          className="grid size-6 place-items-center rounded-sm bg-primary font-mono text-xs text-primary-foreground"
        >
          M↓
        </span>
        feedme
      </Link>
      <nav className="flex items-center gap-1">
        {signedIn ? (
          <>
            <Link
              href="/settings"
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              설정
            </Link>
            <LogoutButton />
          </>
        ) : (
          <Link
            href="/auth/login"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            로그인
          </Link>
        )}
        <ThemeToggle />
      </nav>
    </header>
  );
}
