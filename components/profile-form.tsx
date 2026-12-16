"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type Props = {
  email: string;
  displayName: string;
  updatedAt: string;
};

export function ProfileForm({ email, displayName, updatedAt }: Props) {
  const [name, setName] = useState(displayName);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSaved(false);

    const supabase = createClient();
    const { data: auth } = await supabase.auth.getClaims();
    const userId = auth?.claims?.sub;
    if (!userId) {
      setError("로그인이 필요해요.");
      setIsLoading(false);
      return;
    }

    // RLS가 본인 행만 허용하므로, 영향받은 행이 없으면 저장되지 않은 것이다.
    const { data, error } = await supabase
      .from("profiles")
      .update({ display_name: name.trim() || null })
      .eq("id", userId)
      .select("id");

    if (error || !data?.length) {
      setError(error?.message ?? "저장하지 못했어요.");
    } else {
      setSaved(true);
      router.refresh();
    }
    setIsLoading(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-medium tracking-normal">
          프로필
        </CardTitle>
        <CardDescription>
          마지막 수정: {new Date(updatedAt).toLocaleString("ko-KR")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="email">이메일</Label>
              <Input id="email" type="email" value={email} readOnly />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="display-name">표시 이름</Label>
              <Input
                id="display-name"
                type="text"
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {saved && (
              <p role="status" className="text-sm text-muted-foreground">
                저장했어요.
              </p>
            )}
            <Button type="submit" disabled={isLoading} className="self-start">
              {isLoading ? "저장하는 중..." : "저장"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
