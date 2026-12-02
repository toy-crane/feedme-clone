# 저장·삭제 중 예외가 나면 버튼 상태가 풀리지 않음

- 증상: `onSave`나 `deleteSavedPost` 호출이 예외를 던지면 저장 버튼이 계속 비활성으로 남고, 삭제 확인 창은 취소도 막힌 채 열려 있다.
- 근거: `features/url-to-markdown/ui/save-button.tsx`의 `save`와 `features/saved-posts/ui/delete-post-button.tsx`의 `confirm`에 try/finally가 없다. (코드 리뷰 지적, 재현은 하지 않음. 일반적인 네트워크 실패는 supabase-js가 error로 돌려줘 이 경로에 닿지 않는다.)
- 추정 원인: 실패 경로를 반환값(`failed`, `false`)으로만 다뤘다.
- 시도한 것: 없음.
- 다음 단계: await 호출을 try/finally로 감싸 예외도 실패로 처리하고 `busy`와 상태를 항상 되돌린다.
