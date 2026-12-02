"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();

  async function handleSignOut() {
    await createClient().auth.signOut();
    router.push("/");
    // 공유 헤더는 서버 레이아웃이라 이동만으로는 로그인 상태가 바뀌지 않는다.
    router.refresh();
  }

  return (
    <Button type="button" variant="ghost" size="sm" onClick={handleSignOut}>
      로그아웃
    </Button>
  );
}
