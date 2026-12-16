export type ApiErrorCode =
  | "invalid-url"
  | "blocked"
  | "unreachable"
  | "http-error"
  | "timeout"
  | "not-html"
  | "too-large"
  | "too-many-redirects"
  | "empty"
  | "internal";

export type ErrorCopy = { title: string; description: string };

const FETCH_FAILED = "페이지를 가져오지 못했어요";

/** 화면에 보여 줄 한국어 오류 문구. 서버는 코드만 보내고 문구는 여기서 고른다. */
export const ERROR_COPY: Record<ApiErrorCode, ErrorCopy> = {
  "invalid-url": {
    title: "주소를 확인해 주세요",
    description: "웹 페이지 주소 형식이 아니에요. https://로 시작하는 주소를 넣어 주세요.",
  },
  blocked: {
    title: "변환할 수 없는 주소예요",
    description: "내부 네트워크 주소는 변환할 수 없어요. 공개된 웹 페이지 주소를 넣어 주세요.",
  },
  unreachable: {
    title: FETCH_FAILED,
    description: "사이트에 접속하지 못했어요. 주소가 맞는지 확인하고 잠시 뒤 다시 시도해 주세요.",
  },
  "http-error": {
    title: FETCH_FAILED,
    description: "사이트가 오류로 응답했거나 접속을 막고 있어요. 주소가 맞는지 확인하고 잠시 뒤 다시 시도해 주세요.",
  },
  timeout: {
    title: FETCH_FAILED,
    description: "사이트가 제때 응답하지 않았어요. 잠시 뒤 다시 시도해 주세요.",
  },
  "not-html": {
    title: "웹 페이지가 아니에요",
    description: "HTML 웹 페이지만 변환할 수 있어요. PDF나 이미지 같은 파일은 지원하지 않아요.",
  },
  "too-large": {
    title: "페이지가 너무 커요",
    description: "변환할 수 있는 크기를 넘었어요. 더 짧은 페이지로 시도해 보세요.",
  },
  "too-many-redirects": {
    title: FETCH_FAILED,
    description: "주소가 계속 다른 주소로 넘어가요. 최종 페이지 주소를 넣어 주세요.",
  },
  empty: {
    title: "본문을 찾지 못했어요",
    description: "로그인이 필요하거나, 화면을 스크립트로 그리는 페이지일 수 있어요. 다른 페이지로 시도해 보세요.",
  },
  internal: {
    title: "변환하지 못했어요",
    description: "서버에서 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.",
  },
};

export function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return typeof value === "string" && Object.hasOwn(ERROR_COPY, value);
}
