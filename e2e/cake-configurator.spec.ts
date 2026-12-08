import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { continueStep, openConfigurator } from "./helpers";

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
  await continueStep(page);
  await page.getByRole("button", { name: /Massa amanteigada/ }).click();
  await continueStep(page);
  await continueStep(page);
  await page.getByRole("button", { name: /Chantininho/ }).click();
  await continueStep(page);
  await expect(page.locator(".cake-numeric").filter({ hasText: "R$" }).first()).toContainText("R$ 106,00");
  await page.getByRole("button", { name: /Raspas de chocolate/ }).click();
  await page.getByRole("button", { name: /Suspiros artesanais/ }).click();
  await expect(page.locator(".cake-numeric").filter({ hasText: "R$" }).first()).toContainText("R$ 140,00");

  const lilac = page.getByRole("button", { name: "Lilás" });
  await lilac.click();
  await expect(lilac).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#cake-preview-illustration ellipse").nth(1)).toHaveAttribute("stroke", "#9876BD");
  await page.screenshot({ path: testInfo.outputPath("cake-configurator-desktop.png") });

  await continueStep(page);
  await page.getByRole("button", { name: /Sem topo/ }).click();
  await continueStep(page);
  await page.locator(".cake-calendar-day:not([disabled])").first().click();
  await continueStep(page);
  await page.locator("#cake-message").fill("Feliz aniversário!");
  await continueStep(page);
  await page.getByRole("button", { name: "Retirada" }).click();
  await continueStep(page);

  const whatsapp = page.locator(".cake-order-whatsapp");
  await expect(whatsapp).toHaveAttribute("aria-disabled", "true");
  await page.locator("#cake-customer-name").fill("Cliente Teste");
  await page.locator("#cake-contact-phone").fill("(21) 99999-9999");
  await expect(whatsapp).toHaveAttribute("aria-disabled", "false");
  await expect(whatsapp).toHaveAttribute("href", /wa\.me/);
  const whatsappUrl = new URL((await whatsapp.getAttribute("href"))!);
  expect(whatsappUrl.searchParams.get("text")).toContain("Cor da festa: Lilás");
});
