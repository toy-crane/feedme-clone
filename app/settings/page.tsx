import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/profile-form";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "설정 · feedme" };

export default async function SettingsPage() {
  const supabase = await createClient();

  // 클라이언트 상태가 아니라 서버가 검증한 신원으로 접근을 정한다.
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    redirect("/auth/login?next=/settings");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name, created_at, updated_at")
    .eq("id", auth.claims.sub)
    .single();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <section className="flex flex-col gap-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          설정
        </h1>
        <p className="text-[15px] text-muted-foreground">
          내 프로필을 확인하고 표시 이름을 고칠 수 있어요.
        </p>
      </section>
      {profile ? (
        <ProfileForm
          email={profile.email}
          displayName={profile.display_name ?? ""}
          updatedAt={profile.updated_at}
        />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          프로필을 불러오지 못했어요.
        </p>
      )}
    </main>
  );
}
