import { expect, type Page } from "@playwright/test";

export async function openConfigurator(page: Page) {
  if (process.env.PLAYWRIGHT_API_BASE_URL) {
    await page.route("**/api/trpc/cakeConfigurator.getSettings**", async (route) => {
      const upstream = new URL(route.request().url());
      const productionApi = new URL(process.env.PLAYWRIGHT_API_BASE_URL!);
      upstream.protocol = productionApi.protocol;
      upstream.hostname = productionApi.hostname;
      upstream.port = productionApi.port;
      const response = await route.fetch({ url: upstream.toString() });
      await route.fulfill({ response });
    });
  }

  if (process.env.PLAYWRIGHT_USE_MOCK_PRICING === "1") {
    const pricing = {
      basePriceByLayers: { "1": 90, "2": 175, "3": 260 },
      servingsByLayers: { "1": 12, "2": 24, "3": 36 },
      massSurcharge: { white: 5, chocolate: 8, butter: 0, "pao-de-lo": 5, "red-velvet": 12, carrot: 7 },
      fillingPerLayer: { brigadeiro: 18, beijinho: 18, "doce-de-leite": 20, chocolate: 20, "ninho-morango": 26, "frutas-vermelhas": 25, ninho: 22, nutella: 28, "ninho-nutella": 30, "mousse-maracuja": 18 },
      coveragePerLayer: { brigadeiro: 20, chantilly: 12, chantininho: 16, chocolate: 18, "american-paste": 30, churros: 20, ganache: 22, naked: 10 },
      finishOnce: { sprinkles: 12, strawberries: 22, "edible-flowers": 25, "raspas-chocolate": 18, "suspiros-artesanais": 16, "gold-drip": 24 },
      topperOnce: { candles: 8, "happy-birthday": 15, number: 12 },
    };
    await page.route("**/api/trpc/cakeConfigurator.getSettings**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", json: [{ result: { data: { json: pricing } } }] }),
    );
  }
  const target = new URL("/#configurador-de-bolos", process.env.PLAYWRIGHT_BASE_URL);
  const bypass = process.env.VERCEL_PROTECTION_BYPASS;
  if (bypass) await page.setExtraHTTPHeaders({ "x-vercel-protection-bypass": bypass });
  await page.goto(target.toString());
  await page.locator("#configurador-de-bolos").scrollIntoViewIfNeeded();
  const configurator = page.locator(".cake-configurator");
  await expect(configurator).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Etapa 1 de 10")).toBeVisible();
  return configurator;
}

export const continueStep = (page: Page) =>
  page.getByRole("button", { name: /Continuar/ }).click();
