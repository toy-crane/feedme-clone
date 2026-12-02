import { redirect } from "next/navigation";

import { SettingsForm } from "@/features/profile/ui/settings-form";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();

  // 서버에서 검증된 신원으로만 판단한다. proxy의 보호와 별개로 한 번 더 확인한다.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/settings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("id", userId)
    .single();

  return (
    <main className="flex flex-col gap-5">
      <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">설정</h1>
      <SettingsForm
        userId={userId}
        email={profile?.email ?? ""}
        displayName={profile?.display_name ?? ""}
      />
    </main>
  );
}
