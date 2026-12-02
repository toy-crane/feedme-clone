"use client";

import { useRouter } from "next/navigation";

import { savePost } from "@/features/saved-posts/saved-posts";
import { Converter } from "@/features/url-to-markdown/ui/converter";
import { createClient } from "@/lib/supabase/client";

// 변환(url-to-markdown)과 저장(saved-posts)은 서로를 모른다. 여기서 이어 붙인다.
export function HomeConverter({ userId }: { userId: string | null }) {
  const router = useRouter();

  return (
    <Converter
      onSave={async (post) => {
        if (!userId) {
          router.push("/auth/login?next=/");
          return "skipped";
        }
        return (await savePost(createClient(), userId, post)) ? "saved" : "failed";
      }}
    />
  );
}
