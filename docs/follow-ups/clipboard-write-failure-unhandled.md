# 클립보드 쓰기 실패가 처리되지 않음

- 증상: `navigator.clipboard.writeText`가 거부되면 `복사하기`가 아무 안내 없이 끝나고, 긴 글 `LLM으로 열기`는 붙여넣기 안내 없이 빈 새 탭만 연다.
- 근거: `features/url-to-markdown/ui/converter.tsx`의 `copy`, `openLlm`에 try/catch가 없다. (코드 리뷰 지적, 재현은 하지 않음)
- 추정 원인: 실패 경로를 스펙이 다루지 않았다.
- 시도한 것: 없음.
- 다음 단계: try/catch로 감싸 실패 토스트를 보이고, 성공일 때만 안내를 띄운다.
