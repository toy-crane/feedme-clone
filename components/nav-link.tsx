"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 헤더 링크. 지금 화면이 그 링크 아래면 현재 위치로 표시한다. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(buttonVariants({ variant: "ghost", size: "sm" }), current && "bg-muted")}
    >
      {children}
    </Link>
  );
}
