import { normalizeUrl } from "@/features/url-to-markdown/normalize-url";
import { convertUrl } from "@/features/url-to-markdown/server/convert-page";
import { ConvertError } from "@/features/url-to-markdown/server/errors";

export const runtime = "nodejs";

function fail(error: ConvertError) {
  return Response.json(
    { error: { code: error.code, message: error.message } },
    { status: error.status }
  );
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const url = typeof body?.url === "string" ? normalizeUrl(body.url) : null;
  if (!url) {
    return fail(
      new ConvertError("INVALID_URL", "올바른 웹 주소(http 또는 https)를 입력해 주세요.", 400)
    );
  }
  try {
    return Response.json(await convertUrl(url));
  } catch (error) {
    if (error instanceof ConvertError) return fail(error);
    return fail(new ConvertError("FETCH_FAILED", "변환하지 못했어요."));
  }
}
