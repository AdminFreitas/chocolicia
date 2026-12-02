import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE_URL = "https://www.chocolicia.site";
const TIPS_HEADING = "Pequenos segredos para criar doces extraordinários.";
const TIP_TITLE = "Dica prática para usar termômetros de chocolate corretamente";
const TIP_SLUG = "dica-pratica-para-usar-termometros-de-chocolate-corretamente";
const TIP_TOPIC = "Uso de equipamentos";
const RECIPE_TITLE = "Mousse de Maracujá com Textura Aerada";
const RECIPE_SLUG = "mousse-de-maracuja-com-textura-aerada";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  const apiFailures = [];
  let currentPhase = "startup";

  page.on("pageerror", (error) => { const detail = { phase: currentPhase, url: page.url(), message: error.message }; pageErrors.push(detail); console.log("BROWSER_PAGEERROR", JSON.stringify(detail)); });
  page.on("console", (message) => { if (message.type() === "error") console.log("BROWSER_CONSOLE_ERROR", message.text()); });
  page.on("requestfailed", (request) => console.log("BROWSER_REQUEST_FAILED", request.url(), request.failure()?.errorText));
  page.on("response", (response) => {
    if (response.url().includes("/api/") && response.status() >= 400) {
      apiFailures.push({ url: response.url(), status: response.status() });
    }
  });

  try {
    const tipsResponse = await page.goto(`${BASE_URL}/dicas`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(1500);
    console.log("DICAS_INITIAL", JSON.stringify({ status: tipsResponse?.status(), title: await page.title(), body: (await page.locator("body").innerText()).slice(0, 1600) }));
    await page.getByRole("heading", { name: TIPS_HEADING }).waitFor({ state: "visible", timeout: 20000 });
    await page.getByText("Dica em destaque", { exact: true }).waitFor({ state: "visible", timeout: 45000 });
    await page.getByRole("heading", { name: TIP_TITLE }).waitFor({ state: "visible", timeout: 45000 });
    const tipLink = page.locator(`a[href="/dicas/${TIP_SLUG}"]`);
    await tipLink.waitFor({ state: "visible" });

    const search = page.getByPlaceholder("O que você quer aprender?");
    await search.fill("termômetros");
    await page.getByRole("heading", { name: TIP_TITLE }).waitFor({ state: "visible" });
    await search.fill("");

    const topicFilter = page.getByRole("button", { name: TIP_TOPIC });
    await topicFilter.waitFor({ state: "visible" });
    await topicFilter.click();
    await page.getByRole("heading", { name: TIP_TITLE }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Todos os assuntos" }).click();
    console.log("DICAS_LIST_OK: novo cabeçalho, destaque, dica publicada, busca, filtro por assunto e link verificados.");

    currentPhase = "tip-detail";
    await page.goto(`${BASE_URL}/dicas/${TIP_SLUG}`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: TIP_TITLE }).waitFor({ state: "visible", timeout: 45000 });
    console.log("DICA_DETAIL_OK: conteúdo individual visível.");

    currentPhase = "recipe-list";
    await page.goto(`${BASE_URL}/receitas`, { waitUntil: "domcontentloaded" });
    await page.locator("#todas-as-receitas").getByRole("heading", { name: RECIPE_TITLE }).waitFor({ state: "visible", timeout: 45000 });
    console.log("RECIPE_LIST_OK: receita recuperada visível na listagem de todas as receitas.");

    currentPhase = "recipe-detail";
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
