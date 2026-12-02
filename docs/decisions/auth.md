# 인증과 프로필

## Decisions

- 로그인 방식은 Supabase Auth의 이메일과 비밀번호 하나만 씁니다. 가입 시 이메일 확인은 끕니다. 그래서 가입하면 바로 로그인되고, 확인 메일 화면과 콜백 라우트는 없습니다.
- 클라이언트에는 `NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`만 둡니다. 두 값은 `.env.local`에 넣고 커밋하지 않습니다. secret과 service-role 키는 클라이언트 코드와 저장소에 두지 않습니다.
- 세션은 `proxy.ts`가 쿠키 기반으로 갱신합니다. 접근 판단은 서버에서 `getClaims()`로 검증한 신원으로만 하고, `/settings`와 저장한 글 목록만 로그인을 요구합니다. 변환 화면은 로그인 없이 쓸 수 있습니다.
- 공유 헤더는 서버 레이아웃에서 로그인 상태를 읽습니다. 가입, 로그인, 로그아웃 뒤에는 `router.refresh()`를 불러야 헤더가 바뀝니다.
- `public.profiles`는 Auth 사용자와 1:1이고 `on delete cascade`입니다. 가입 트리거가 행을 만들고 이메일은 그때 한 번만 복사합니다. 수정 시각은 DB 트리거가 갱신하고 생성 시각은 바뀌지 않습니다.
- `authenticated`는 자기 행만 읽고, `display_name`만 고칠 수 있습니다. `anon`은 접근할 수 없습니다.
- 스키마 변경은 `supabase/migrations/`의 마이그레이션 파일로 만들고 `supabase db push`로 호스팅 프로젝트에 적용합니다.

## Boundaries

- 비밀번호 재설정, Magic Link, OTP, 소셜 로그인, 역할 구분, 계정 삭제, 사용자 정의 SMTP는 정하지 않았습니다.
- 이메일 변경 경로가 없어서 `profiles.email`은 Auth 이메일과 동기화하지 않습니다.

## Why

강의 시간에 호스팅 기본 메일 서비스는 발송이 막히거나 늦어질 수 있습니다. 이메일 확인을 켜 두면 가입 직후 흐름이 메일에 걸려 멈출 수 있어서 껐습니다.

## Reconsider when

- 이메일 변경이나 소셜 로그인을 추가할 때. `profiles.email` 동기화와 가입 트리거를 다시 봅니다.
- 이메일 확인을 켜야 할 때. 확인 콜백 라우트와 안내 화면을 함께 만들어야 합니다.
