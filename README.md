# Claude Code Playbook Template

[![Claude Hunt](https://img.shields.io/badge/Claude_Hunt-강의-000000)](https://www.claude-hunt.com)
[![Docs](https://img.shields.io/badge/docs-claude--hunt-2563eb)](https://docs.claude-hunt.com)

> [Claude Hunt](https://www.claude-hunt.com) 강의용 Next.js 16 + React 19 템플릿.
> 사용법과 워크플로우 문서는 [docs.claude-hunt.com](https://docs.claude-hunt.com)에서 확인하세요.

## 기술 스택

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · shadcn/ui · Bun · Vitest · Playwright

## 시작하기

```bash
bun install
cp .env.example .env.local   # 아래 Supabase 설정에서 값을 채웁니다
bun dev
```

[http://localhost:3000](http://localhost:3000)에서 결과를 확인할 수 있습니다.

## Supabase 설정

로그인, `/settings`, 저장한 글(`/saved`)은 Supabase Cloud 프로젝트를 씁니다. `.env.local`이 비어 있으면 앱이 시작되지 않으니 먼저 채워 주세요.

1. [Supabase 대시보드](https://supabase.com/dashboard)에서 프로젝트를 만들고, **Connect**(또는 Project Settings → API Keys)에서 Project URL과 publishable key(`sb_publishable_...`)를 찾아 `.env.local`에 넣습니다. secret 키와 service_role 키는 넣지 않습니다.
2. 이메일·비밀번호 로그인을 바로 쓰려면 Authentication → Sign In / Providers → Email에서 **Confirm email**을 끕니다.
3. 프로필(`profiles`)과 저장한 글(`saved_docs`) 테이블은 `supabase/migrations/`의 마이그레이션으로 만듭니다. [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)로 로그인하고 프로젝트를 연결한 뒤 적용합니다.

```bash
supabase login
supabase link --project-ref <프로젝트 ref>
supabase db push --remote
```

결정 배경은 [docs/decisions/supabase-auth.md](docs/decisions/supabase-auth.md)에 있습니다.

## 스크립트

| 명령어 | 설명 |
|---|---|
| `bun dev` | 개발 서버 실행 |
| `bun run build` | 프로덕션 빌드 |
| `bun start` | 프로덕션 서버 실행 |
| `bun run lint` | ESLint 실행 |
| `bun run typecheck` | `tsc --noEmit` 타입 검사 |
| `bun run test` | Vitest 단위/컴포넌트 테스트 1회 실행 |
| `bun run test:watch` | Vitest watch 모드 |
| `bun run test:coverage` | 커버리지 측정. statements·branches·functions·lines가 90% 미만이면 실패 |
| `bun run test:e2e` | Playwright E2E 테스트 실행 |

## 테스트

- **단위·컴포넌트**: Vitest + Testing Library. 설정은 `vitest.config.mts`, 매처와 cleanup은 `vitest.setup.ts`에 있습니다. 테스트 파일은 소스 옆에 `*.test.ts(x)`로 둡니다(`components/converter.test.tsx`, `lib/utils.test.ts` 참고). `globals`를 켜지 않았으므로 `describe`/`it`/`expect`는 `vitest`에서 import 합니다.
- **E2E**: Playwright. 설정은 `playwright.config.ts`, 테스트는 `e2e/*.spec.ts`에 둡니다. `webServer`가 `bun run dev`를 자동으로 띄우므로 별도 서버 실행이 필요 없습니다.

E2E용 브라우저는 `bun install`이 함께 내려받습니다. `postinstall`의 `scripts/install-playwright-browser.ts`가 설치된 `@playwright/test` 버전에 맞는 Chromium을 받고, 이미 있으면 바로 끝납니다. CI와 Vercel에서는 건너뜁니다. 설치 중 실패했다는 경고가 나오면 직접 받습니다.

```bash
bunx playwright install chromium
```

브라우저가 이미 설치된 환경(예: Claude Code 원격 세션)에서는 내려받는 대신 실행 파일 경로를 지정할 수 있습니다.

```bash
PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium bun run test:e2e
```

`async` Server Component는 함수로 직접 호출해 반환된 화면을 그리는 방식으로 Vitest에서 검증합니다(`app/pages.test.tsx` 참고). 브라우저를 거쳐야 하는 변환 흐름은 E2E(`e2e/converter.spec.ts`)로 검증합니다.

- **런타임 검증(에이전트용)**: [agent-browser](https://github.com/vercel-labs/agent-browser). 에이전트가 `next-dev-loop` 스킬로 실행 중인 앱을 직접 조작해 변경을 확인할 때 씁니다. 프로젝트 의존성이 아니므로 한 번 전역으로 설치합니다.

```bash
npm i -g agent-browser
agent-browser install  # 설치된 Chrome이 없을 때만
```

## Claude Code 워크플로우

```mermaid
flowchart LR
    DP["define-product"] --> PRODUCT[/"PRODUCT.md"/]
    PRODUCT --> SI["shape-idea"]
    SI --> SPEC[/"docs/specs/&lt;slug&gt;/spec.md"/]
    SPEC --> IMP["implement"]
    IMP --> PR["pr"]
    FU[/"docs/follow-ups/*.md"/] --> RF["resolve-follow-ups"]
    RF --> PR
```

파이프라인 밖에서는 `project-knowledge`, `maintain-project-context`, `add-stack-context`, `build-prototype`, `explain-visually`, `tdd`, `llm-evals`가 각자의 조건에 따라 켜집니다. `project-knowledge`는 `GLOSSARY.md`, `docs/decisions/`, `docs/follow-ups/`에 다음 작업에서도 재사용할 지식과 후속 항목을 남깁니다. Git 작업은 `commit`, `pull`, `push`, `pr`, `merge`, `clean-branches`가 해당 요청에 맞춰 처리합니다.
