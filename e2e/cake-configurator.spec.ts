import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";

async function openConfigurator(page: import("@playwright/test").Page) {
  await page.goto("/#configurador-de-bolos");
  const configurator = page.locator(".cake-configurator");
  await configurator.scrollIntoViewIfNeeded();
  await expect(configurator).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Etapa 1 de 10")).toBeVisible();
  return configurator;
}

test("fluxo completo, cor da festa, download SVG e validação do WhatsApp", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium");
  await openConfigurator(page);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Salvar imagem do bolo/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("bolo-personalizado-chocolicia.svg");
  const svgPath = testInfo.outputPath("bolo-personalizado.svg");
  await download.saveAs(svgPath);
  expect(await readFile(svgPath, "utf8")).toContain("<svg");

  await page.locator(".cake-layer-card").first().click();
  const next = () => page.getByRole("button", { name: /Continuar/ }).click();
  await next();
  await page.getByRole("button", { name: /Massa amanteigada/ }).click();
  await next();
  await next(); // um andar não exige recheio
  await page.getByRole("button", { name: /Chantilly/ }).click();
  await next();
  const lilac = page.getByRole("button", { name: "Lilás" });
  await lilac.click();
  await expect(lilac).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#cake-preview-illustration ellipse").nth(1)).toHaveAttribute("stroke", "#9876BD");
  await page.screenshot({ path: testInfo.outputPath("cake-configurator-desktop.png") });

  await next();
  await page.getByRole("button", { name: /Sem topo/ }).click();
  await next();
  await page.locator(".cake-calendar-day:not([disabled])").first().click();
  await next();
  await page.locator("#cake-message").fill("Feliz aniversário!");
  await next();
  await page.getByRole("button", { name: "Retirada" }).click();
  await next();

  const whatsapp = page.locator(".cake-order-whatsapp");
  await expect(whatsapp).toHaveAttribute("aria-disabled", "true");
  await page.locator("#cake-customer-name").fill("Cliente Teste");
  await page.locator("#cake-contact-phone").fill("(21) 99999-9999");
  await expect(whatsapp).toHaveAttribute("aria-disabled", "false");
  await expect(whatsapp).toHaveAttribute("href", /wa\.me/);
  const whatsappUrl = new URL((await whatsapp.getAttribute("href"))!);
  expect(whatsappUrl.searchParams.get("text")).toContain("Cor da festa: Lilás");
});

test("layout mobile sem rolagem horizontal", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium");
  await page.setViewportSize({ width: 390, height: 844 });
  const configurator = await openConfigurator(page);
  const overflow = await configurator.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(overflow).toBe(false);
  await expect(page.locator(".cake-party-color-grid")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("cake-configurator-mobile.png") });
});
