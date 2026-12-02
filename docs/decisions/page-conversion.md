# 페이지 변환 방식

## Decisions

- 본문 추출은 defuddle 라이브러리를 서버에서 직접 실행합니다(`defuddle` + `linkedom`, `markdown: true`). 호스팅 API(`https://defuddle.md/`)는 쓰지 않습니다.
- 페이지는 브라우저가 아니라 서버가 대신 가져옵니다.
- 입력한 URL과 변환 결과는 서버에 저장하지 않습니다.
- defuddle에 넘기기 전에 응답 상태를 먼저 확인하고, 4xx/5xx는 차단 오류로 처리합니다.

## Why

호스팅 API는 요청 수 제한이 있고 초과분은 유료입니다(2026-12-01 문서 확인). 브라우저에서 임의 사이트를 직접 가져오면 CORS로 막힙니다.

차단된 페이지(예: `nytimes.com`의 403)도 defuddle은 오류 없이 "Please enable JS…" 같은 쓰레기 본문을 돌려줍니다. 상태를 먼저 보지 않으면 실패가 정상 결과처럼 보입니다.

## Boundaries

- 서버가 받은 HTML만 변환합니다. 로그인·구독벽 뒤의 글이나 자바스크립트로 그려지는 페이지는 본문을 찾지 못한 것으로 안내합니다.

## Reconsider when

- defuddle은 0.x라 마이너 업데이트도 동작을 바꿀 수 있습니다. 올릴 때 저자가 있는 페이지(`https://stephango.com/saw`)와 저자가 없는 페이지(`https://react.dev/learn`)의 변환을 다시 확인합니다.

## Evidence worth preserving

- Node 26.5.0에서 `defuddle@0.19.13` + `linkedom@0.18.15` 조합이 Next.js 16.4.5 개발 서버와 `next build` 안에서 정상 동작했습니다.
