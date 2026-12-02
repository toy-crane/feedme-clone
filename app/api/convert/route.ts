import { convertUrl } from "@/features/url-to-markdown/convert";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 입력한 URL과 변환 결과는 어디에도 저장하지 않는다.
export async function POST(request: Request) {
  let url = "";
  try {
    const body = (await request.json()) as { url?: unknown };
    url = typeof body.url === "string" ? body.url : "";
  } catch {
    return Response.json({ ok: false, code: "format" });
  }
  return Response.json(await convertUrl(url));
}
