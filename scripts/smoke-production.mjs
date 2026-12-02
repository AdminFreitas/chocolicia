import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE_URL = "https://www.chocolicia.site";
const TIP_TITLE = "Dica prática para usar termômetros de chocolate corretamente";
const TIP_SLUG = "dica-pratica-para-usar-termometros-de-chocolate-corretamente";
const RECIPE_TITLE = "Mousse de Maracujá com Textura Aerada";
const RECIPE_SLUG = "mousse-de-maracuja-com-textura-aerada";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  const apiFailures = [];

  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("response", (response) => {
    if (response.url().includes("/api/") && response.status() >= 400) {
      apiFailures.push({ url: response.url(), status: response.status() });
    }
  });

  try {
    await page.goto(`${BASE_URL}/dicas`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Dicas para fazer melhor" }).waitFor({ state: "visible", timeout: 45000 });
    await page.getByRole("heading", { name: TIP_TITLE }).waitFor({ state: "visible", timeout: 45000 });
    const tipLink = page.locator(`a[href="/dicas/${TIP_SLUG}"]`);
    await tipLink.waitFor({ state: "visible" });
    console.log("DICAS_LIST_OK: título e cartão da dica visíveis; link correto.");

    await page.goto(`${BASE_URL}/dicas/${TIP_SLUG}`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: TIP_TITLE }).waitFor({ state: "visible", timeout: 45000 });
    console.log("DICA_DETAIL_OK: conteúdo individual visível.");

    await page.goto(`${BASE_URL}/receitas`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: RECIPE_TITLE }).waitFor({ state: "visible", timeout: 45000 });
    console.log("RECIPE_LIST_OK: receita recuperada visível na listagem.");

    await page.goto(`${BASE_URL}/receitas/${RECIPE_SLUG}`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: RECIPE_TITLE }).waitFor({ state: "visible", timeout: 45000 });
    console.log("RECIPE_DETAIL_OK: página individual da receita visível.");

    if (pageErrors.length || apiFailures.length) {
      throw new Error(JSON.stringify({ pageErrors, apiFailures }, null, 2));
    }
    console.log("PRODUCTION_SMOKE_OK");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
