import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { continueStep, openConfigurator } from "./helpers";

test("cálculo dinâmico, remoção de adicionais, cores da massa e WhatsApp", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium");

  await openConfigurator(page);
  const continueButton = page.getByRole("button", { name: /Continuar/ });
  await expect(continueButton).toBeDisabled();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Salvar imagem do bolo/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("bolo-personalizado-chocolicia.svg");
  const svgPath = testInfo.outputPath("bolo-personalizado.svg");
  await download.saveAs(svgPath);
  expect(await readFile(svgPath, "utf8")).toContain("<svg");

  await page.locator(".cake-layer-card").first().click();
  await expect(page.locator(".cake-numeric").filter({ hasText: "R$ 90,00" }).first()).toBeVisible();
  await expect(page.getByText("Pendente de configuração")).toHaveCount(0);
  await continueStep(page);

  const massColors = [
    ["Massa amanteigada", "#F2E3C7"],
    ["Baunilha", "#F5E8C9"],
    ["Chocolate", "#4A2C22"],
    ["Red Velvet", "#A7474C"],
    ["Cenoura", "#D98A35"],
    ["Pão de ló", "#F2DDB0"],
  ] as const;
  for (const [label, color] of massColors) {
    await page.getByRole("button", { name: new RegExp(label, "i") }).click();
    const massLayers = page.locator(".cake-mass-layer");
    await expect(massLayers).toHaveCount(1);
    await expect(massLayers.first()).toHaveAttribute("fill", color);
  }
  await page.getByRole("button", { name: /Massa amanteigada/ }).click();
  await continueStep(page);
  await continueStep(page);
  await page.getByRole("button", { name: /Chantininho/ }).click();
  await continueStep(page);

  const price = page.locator(".cake-numeric").filter({ hasText: "R$" }).first();
  await expect(price).toContainText("R$ 106,00");

  const raspas = page.getByRole("button", { name: /Raspas de chocolate/ });
  const suspiros = page.getByRole("button", { name: /Suspiros artesanais/ });
  await raspas.click();
  await expect(price).toContainText("R$ 124,00");
  await suspiros.click();
  await expect(price).toContainText("R$ 140,00");

  await raspas.click();
  await expect(price).toContainText("R$ 122,00");
  await suspiros.click();
  await expect(price).toContainText("R$ 106,00");

  await raspas.click();
  await suspiros.click();
  await expect(price).toContainText("R$ 140,00");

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
  await page.locator("#cake-customer-name").fill("A");
  await page.locator("#cake-contact-phone").fill("");
  await expect(whatsapp).toHaveAttribute("aria-disabled", "true");

  await page.locator("#cake-customer-name").fill("Cliente Teste");
  await page.locator("#cake-contact-phone").fill("(00) 99999-9999");
  await expect(whatsapp).toHaveAttribute("aria-disabled", "true");
  await page.locator("#cake-contact-phone").fill("(21) 12345-6789");
  await expect(whatsapp).toHaveAttribute("aria-disabled", "true");

  await page.locator("#cake-contact-phone").fill("(21) 99999-9999");
  await expect(whatsapp).toHaveAttribute("aria-disabled", "false");
  await expect(whatsapp).toHaveAttribute("href", /wa\.me/);

  const whatsappUrl = new URL((await whatsapp.getAttribute("href"))!);
  const whatsappMessage = whatsappUrl.searchParams.get("text") ?? "";
  expect(whatsappMessage).toContain("Cliente: Cliente Teste");
  expect(whatsappMessage).toContain("Telefone: (21) 99999-9999");
  expect(whatsappMessage).toContain("Camadas: 1 camada de massa, sem recheio");
  expect(whatsappMessage).toContain("Massa: Massa amanteigada");
  expect(whatsappMessage).toContain("Cobertura: Chantininho");
  expect(whatsappMessage).toContain("Acabamentos: Raspas de chocolate, Suspiros artesanais");
  expect(whatsappMessage.replaceAll(String.fromCharCode(160), " ")).toContain("Total estimado: R$ 140,00");
});

test("bloqueia a progressão quando faltam escolhas obrigatórias", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium");
  await openConfigurator(page);
  const continueButton = page.getByRole("button", { name: /Continuar/ });
  await expect(continueButton).toBeDisabled();

  await page.locator(".cake-layer-card").nth(1).click();
  await continueStep(page);
  await page.getByRole("button", { name: /Massa amanteigada/ }).click();
  await continueStep(page);
  await expect(continueButton).toBeDisabled();
});
