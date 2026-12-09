import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 변환 입력이 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("URL → Markdown");
  await expect(page.getByLabel("웹 페이지 주소")).toBeVisible();
  await expect(page.getByRole("button", { name: "변환" })).toBeVisible();
});
