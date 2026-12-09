import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

import { LogoutButton } from "./logout-button";

export async function AuthNav() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (!signedIn) {
    return (
      <Link href="/auth/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        로그인
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Link href="/saved" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        저장한 글
      </Link>
      <Link href="/settings" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        설정
      </Link>
      <LogoutButton />
    </div>
  );
}
