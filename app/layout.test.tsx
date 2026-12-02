import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

vi.mock("next/font/google", () => {
  const font = (name: string) => () => ({ variable: `var-${name}` });
  return { Inter: font("inter"), Geist: font("geist"), Geist_Mono: font("mono") };
});
// jsdom에는 matchMedia가 없어 실제 ThemeProvider가 서버 렌더에서 죽는다. 테마 동작은 theme-toggle 테스트가 맡는다.
vi.mock("next-themes", () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useTheme: () => ({ resolvedTheme: "light", setTheme: () => {} }),
}));
vi.mock("@/features/auth/ui/auth-nav", () => ({ AuthNav: () => <span>인증 메뉴</span> }));

import RootLayout, { metadata } from "./layout";

test("한국어 문서에 헤더(홈 링크, 인증 메뉴, 테마 토글)와 본문을 그린다", () => {
  const html = renderToStaticMarkup(<RootLayout params={Promise.resolve({})}>
      <p>본문 내용</p>
    </RootLayout>);
  expect(html).toContain('lang="ko"');
  expect(html).toContain('href="/"');
  expect(html).toContain("URL → Markdown");
  expect(html).toContain("인증 메뉴");
  expect(html).toContain("다크모드 전환");
  expect(html).toContain("본문 내용");
  expect(html).toContain("var-geist");
});

test("메타데이터에 제목과 설명이 있다", () => {
  expect(metadata.title).toBe("URL → Markdown");
  expect(metadata.description).toContain("Markdown");
});
