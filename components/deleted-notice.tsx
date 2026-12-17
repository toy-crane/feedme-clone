"use client";

import { CheckIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Alert, AlertTitle } from "@/components/ui/alert";

/**
 * 삭제 직후 한 번만 보이는 안내. 보여 준 뒤 주소에서 ?deleted=를 지워,
 * 뒤로 가기나 새로고침으로 돌아왔을 때 다시 뜨지 않게 한다.
 */
export function DeletedNotice({ title }: { title: string }) {
  const params = useSearchParams();
  const [shown] = useState(() => params.has("deleted"));

  useEffect(() => {
    if (shown) window.history.replaceState(null, "", "/saved");
  }, [shown]);

  if (!shown) return null;
  return (
    <Alert role="status">
      <CheckIcon />
      <AlertTitle>“{title}”을(를) 삭제했어요</AlertTitle>
    </Alert>
  );
}
