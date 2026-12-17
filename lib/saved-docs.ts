import type { ConvertedDoc } from "@/lib/export";

/** 저장 요청에서 변환 결과의 다섯 필드만 꺼낸다. 프롬프트처럼 다른 값은 버린다. */
export function parseSavedDoc(body: unknown): ConvertedDoc | null {
  if (typeof body !== "object" || body === null) return null;
  const { title, author, url, domain, markdown } = body as Record<string, unknown>;
  if (
    typeof title !== "string" ||
    typeof author !== "string" ||
    typeof url !== "string" ||
    typeof domain !== "string" ||
    typeof markdown !== "string" ||
    !domain
  ) {
    return null;
  }
  // 원문 보기 링크로 다시 그려지므로 http(s) 주소만 받는다.
  try {
    const { protocol } = new URL(url);
    if (protocol !== "http:" && protocol !== "https:") return null;
  } catch {
    return null;
  }
  return { title, author, url, domain, markdown };
}

// 서버에서 그리는 날짜라 서버 시간대에 기대지 않고 한국 시각으로 고정한다.
const TIME_ZONE = "Asia/Seoul";
const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  timeZone: TIME_ZONE,
});
const timeFormat = new Intl.DateTimeFormat("ko-KR", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

/** 목록의 저장한 날짜: "2026. 12. 16." */
export function formatSavedDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** 다시 보기의 저장 시각: "2026. 12. 16. 오후 9:41" */
export function formatSavedAt(iso: string): string {
  const date = new Date(iso);
  return `${dateFormat.format(date)} ${timeFormat.format(date)}`;
}
