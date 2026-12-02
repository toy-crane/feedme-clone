import type { ConvertErrorCode } from "./convert";

export const ERROR_MESSAGES: Record<ConvertErrorCode, { title: string; description: string }> = {
  format: {
    title: "올바른 주소가 아니에요",
    description: "http:// 또는 https://로 시작하는 웹 페이지 주소를 넣어 주세요.",
  },
  unreachable: {
    title: "서버에 연결할 수 없어요",
    description: "주소를 다시 확인하거나 잠시 뒤에 시도해 주세요.",
  },
  blocked: {
    title: "사이트가 요청을 거절했어요",
    description:
      "이 페이지는 접근을 막았어요. 로그인이 필요하거나 자동 접근을 허용하지 않는 사이트일 수 있어요.",
  },
  nothtml: {
    title: "웹 페이지가 아니에요",
    description: "이 주소는 HTML이 아닌 파일(PDF, 이미지 등)을 가리켜요.",
  },
  timeout: {
    title: "응답이 너무 늦어요",
    description: "15초 안에 페이지가 응답하지 않았어요. 잠시 뒤에 다시 시도해 주세요.",
  },
  toolarge: {
    title: "페이지가 너무 커요",
    description: "5MB를 넘는 페이지는 변환하지 않아요.",
  },
  nocontent: {
    title: "본문을 찾지 못했어요",
    description: "자바스크립트로 그려지는 페이지이거나 본문이 없는 페이지일 수 있어요.",
  },
  private: {
    title: "이 주소는 열 수 없어요",
    description: "내 컴퓨터나 내부망을 가리키는 주소는 변환하지 않아요.",
  },
};
