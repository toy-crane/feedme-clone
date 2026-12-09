import { redirect } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/features/profile";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/settings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("id", userId)
    .single();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">설정</CardTitle>
          <CardDescription>내 프로필을 확인하고 표시 이름을 바꿀 수 있어요.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            email={profile?.email ?? String(data?.claims?.email ?? "")}
            displayName={profile?.display_name ?? ""}
          />
        </CardContent>
      </Card>
    </main>
  );
}
