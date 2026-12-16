"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

/** 서버에서 그린 화면을 다시 받아온다. */
export function RetryButton() {
  const router = useRouter();
  return (
    <Button variant="outline" onClick={() => router.refresh()}>
      다시 시도
    </Button>
  );
}
