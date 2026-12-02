"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type Props = {
  userId: string;
  email: string;
  displayName: string;
};

export function SettingsForm({ userId, email, displayName: initialName }: Props) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialName);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);

    const { data, error } = await createClient()
      .from("profiles")
      .update({ display_name: displayName.trim() || null })
      .eq("id", userId)
      .select("id");

    setIsSaving(false);
    if (error || !data?.length) {
      toast.error("저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
      return;
    }
    toast.success("저장했어요.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-medium">프로필</CardTitle>
        <CardDescription>표시 이름을 바꿀 수 있어요.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="grid gap-2">
            <Label htmlFor="email">이메일</Label>
            <Input id="email" type="email" value={email} readOnly disabled />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="display-name">표시 이름</Label>
            <Input
              id="display-name"
              maxLength={50}
              placeholder="이름을 입력하세요"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>
          <Button type="submit" disabled={isSaving} className="self-start">
            {isSaving ? "저장 중..." : "저장"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
