"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { updateDisplayName, type UpdateDisplayNameState } from "../actions";

const initialState: UpdateDisplayNameState = { status: "idle" };

export function ProfileForm({ email, displayName }: { email: string; displayName: string }) {
  const [state, formAction, pending] = useActionState(updateDisplayName, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="grid gap-2">
        <Label htmlFor="email">이메일</Label>
        <Input id="email" type="email" value={email} readOnly disabled />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="display_name">표시 이름</Label>
        <Input id="display_name" name="display_name" defaultValue={displayName} maxLength={50} />
      </div>
      {state.status === "error" && <p className="text-sm text-destructive">{state.message}</p>}
      {state.status === "saved" && <p className="text-sm text-muted-foreground">저장했어요.</p>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "저장하는 중..." : "저장"}
      </Button>
    </form>
  );
}
