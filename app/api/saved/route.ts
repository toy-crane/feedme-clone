import { parseSavedDoc } from "@/lib/saved-docs";
import { createClient } from "@/lib/supabase/server";

/**
 * 변환 결과를 저장한 글로 남긴다. 같은 원문 주소를 이미 저장했으면 새 내용으로 바꾼다.
 * 응답의 status는 처음 저장이면 "saved", 바꿨으면 "updated"다.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    return Response.json({ code: "unauthenticated" }, { status: 401 });
  }

  let doc;
  try {
    doc = parseSavedDoc(await request.json());
  } catch {
    doc = null;
  }
  if (!doc) return Response.json({ code: "invalid" }, { status: 400 });

  const { data: existing, error: findError } = await supabase
    .from("saved_docs")
    .select("id")
    .eq("user_id", auth.claims.sub)
    .eq("url", doc.url)
    .maybeSingle();
  if (findError) return failed(findError);

  if (existing) {
    // 저장 시각은 DB 트리거가 새로 고친다.
    const { error } = await supabase
      .from("saved_docs")
      .update({ title: doc.title, author: doc.author, domain: doc.domain, markdown: doc.markdown })
      .eq("id", existing.id);
    if (error) return failed(error);
    return Response.json({ id: existing.id, status: "updated" });
  }

  const { data: created, error } = await supabase
    .from("saved_docs")
    .insert(doc)
    .select("id")
    .single();
  if (error) return failed(error);
  return Response.json({ id: created.id, status: "saved" }, { status: 201 });
}

function failed(error: unknown) {
  console.error("save failed", error);
  return Response.json({ code: "internal" }, { status: 500 });
}
