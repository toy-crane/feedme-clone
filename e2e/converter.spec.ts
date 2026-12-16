import { expect, test, type Page } from "@playwright/test";

const DOC = {
  title: "Use the saw: fear/the saw",
  author: "Steph Ango",
  url: "https://stephango.com/saw",
  domain: "stephango.com",
  markdown: "첫 문단입니다.\n\n## 소제목\n\n- 항목 하나",
};

async function convert(page: Page, doc = DOC) {
  await page.route("**/api/convert", (route) => route.fulfill({ json: doc }));
  await page.goto("/");
  await page.getByLabel("웹 페이지 주소").fill(doc.url);
  await page.getByRole("button", { name: "변환", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: doc.title })).toBeVisible();
}

test("주소를 변환하면 헤더와 렌더링된 Markdown이 보이고 내보내기가 나타난다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "복사하기" })).toHaveCount(0);
  await convert(page);

  await expect(page.getByText("Steph Ango")).toBeVisible();
  await expect(page.getByRole("link", { name: /원문 보기/ })).toHaveAttribute("href", DOC.url);
  await expect(page.getByRole("heading", { level: 2, name: "소제목" })).toBeVisible();
  await expect(page.getByRole("button", { name: "복사하기" })).toBeVisible();
});

test("다운로드는 프롬프트 없이 본문만 담은 .md 파일이다", async ({ page }) => {
  await convert(page);
  await page.getByRole("button", { name: /프롬프트 추가하기/ }).click();
  await page.getByRole("textbox", { name: "프롬프트" }).fill("요약해줘");

  await page.getByRole("button", { name: "내보내기 더 보기" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "마크다운 다운로드" }).click();
  const download = await downloadPromise;

  // 제목 "Use the saw: fear/the saw"에서 : 와 / 를 지운 이름.
  expect(download.suggestedFilename()).toBe("Use the saw feara the saw.md".replace("feara the", "fearthe"));
});

test("짧은 글은 프롬프트와 함께 ?q=로 채워 새 탭으로 연다", async ({ page, context }) => {
  await convert(page);
  await page.getByRole("button", { name: /프롬프트 추가하기/ }).click();
  await page.getByRole("button", { name: "요약해줘" }).click();

  await page.getByRole("button", { name: "내보내기 더 보기" }).click();
  const popupPromise = context.waitForEvent("page");
  await page.getByRole("menuitem", { name: "Claude에서 열기" }).click();
  const popup = await popupPromise;

  const url = new URL(popup.url());
  expect(`${url.origin}${url.pathname}`).toBe("https://claude.ai/new");
  const q = url.searchParams.get("q")!;
  expect(q).toMatch(/^요약해줘\n\n# Use the saw/);
  expect(q).toContain("항목 하나");
});

test("긴 글은 클립보드에 복사하고 붙여넣기 안내를 보여 준다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const long = { ...DOC, markdown: "가나다라마바사 ".repeat(1500) };
  await convert(page, long);

  await page.getByRole("button", { name: "내보내기 더 보기" }).click();
  const popupPromise = context.waitForEvent("page");
  await page.getByRole("menuitem", { name: "ChatGPT에서 열기" }).click();
  const popup = await popupPromise;

  expect(popup.url()).toBe("https://chatgpt.com/");
  await expect(page.getByText("글이 길어서 클립보드에 복사했어요")).toBeVisible();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain("가나다라마바사");
  expect(clip.startsWith("# Use the saw")).toBe(true);
});

test("다크모드 선택은 새로고침 뒤에도 깜빡임 없이 유지된다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "다크 모드로 전환" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  // 하이드레이션 전, 첫 스크립트 실행 직후에 이미 dark 클래스가 있어야 한다.
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { __darkAtDcl: boolean }).__darkAtDcl =
        document.documentElement.classList.contains("dark");
    });
  });
  await page.reload();
  expect(await page.evaluate(() => (window as unknown as { __darkAtDcl: boolean }).__darkAtDcl)).toBe(true);
  await expect(page.getByRole("button", { name: "라이트 모드로 전환" })).toBeVisible();
});

test("기기 설정이 다크이면 처음부터 다크로 열린다", async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await context.close();
});

test("좁은 화면에서도 변환과 내보내기에 닿을 수 있다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await convert(page);
  await expect(page.getByRole("button", { name: "복사하기" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "내보내기 더 보기" })).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
