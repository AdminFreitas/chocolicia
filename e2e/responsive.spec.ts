import { test, expect } from "@playwright/test";
import { continueStep, openConfigurator } from "./helpers";

test("layout mobile sem rolagem horizontal e com paleta em duas colunas", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium");
  await page.setViewportSize({ width: 390, height: 844 });
  const configurator = await openConfigurator(page);
  await page.locator(".cake-layer-card").first().click();
  await continueStep(page);
  await page.getByRole("button", { name: /Massa amanteigada/ }).click();
  await continueStep(page);
  await continueStep(page);
  await page.getByRole("button", { name: /Chantilly/ }).click();
  await continueStep(page);
  const grid = page.locator(".cake-party-color-grid");
  await expect(grid).toBeVisible();
  const columns = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(2);
  expect(await configurator.evaluate((el) => el.scrollWidth > el.clientWidth + 1)).toBe(false);
  await page.screenshot({ path: testInfo.outputPath("cake-configurator-mobile.png") });
});
