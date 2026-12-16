import { createClient } from "@/lib/supabase/server";

/** 저장한 글 한 건을 지운다. RLS가 본인 글만 지우게 하고, 이미 없는 글이어도 성공으로 본다. */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/saved/[id]">) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    return Response.json({ code: "unauthenticated" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const { error } = await supabase
    .from("saved_docs")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.claims.sub);
  if (error) {
    console.error("delete failed", error);
    return Response.json({ code: "internal" }, { status: 500 });
  }
  return new Response(null, { status: 204 });
}
