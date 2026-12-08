import { describe, expect, it } from "vitest";
import {
  addFillingSelection, removeFillingSelection, requiredFillingCount,
  getCakePriceBreakdown, getPriceEstimate, getConfirmedCakePricing,
  getServingEstimate, INITIAL_CAKE_SELECTIONS, CAKE_CONFIG,
  formatBrazilianPhone, isValidBrazilianPhone, minimumDesiredDate, isValidDesiredDate,
  buildCakeQuoteMessage, canSendCakeQuote, type CakeSelections,
} from "../config/cakeConfigurator";
import { DEFAULT_CAKE_PRICING, parseCakePricingSettings } from "@shared/cakeConfigurator";

const full: CakeSelections = {
  layers: 3, mass: "chocolate", fillings: ["brigadeiro","brigadeiro"],
  coverage: "ganache", finishes: ["strawberries"], topper: "candles",
};

describe("configurador e precificação Chocolícia", () => {
  it("mantém as seis massas, dez recheios, oito coberturas, seis decorações e quatro opções de topo", () => {
    expect(CAKE_CONFIG.masses).toHaveLength(6);
    expect(CAKE_CONFIG.fillings).toHaveLength(10);
    expect(CAKE_CONFIG.coverages).toHaveLength(8);
    expect(CAKE_CONFIG.finishes).toHaveLength(6);
    expect(CAKE_CONFIG.partyColors).toHaveLength(8);
    expect(CAKE_CONFIG.partyColors.find((item) => item.id === "none")?.label).toBe("Sem preferência");
    expect(CAKE_CONFIG.coverages.find((item) => item.id === "chantininho")?.description).toBe("Cobertura completa");
    expect(CAKE_CONFIG.finishes.some((item) => item.id === "macarons")).toBe(false);
    expect(CAKE_CONFIG.finishes.find((item) => item.id === "raspas-chocolate")?.description).toBe("Clássico, ótimo custo-benefício para você e muito pedido para bolos de chocolate, ganache ou brigadeiro.");
    expect(CAKE_CONFIG.finishes.find((item) => item.id === "suspiros-artesanais")?.description).toBe("Ficam lindos em bolos coloridos, infantis ou com cobertura de chantininho/chantilly.");
    expect(CAKE_CONFIG.fillings.some((item) => item.id === "dois-amores")).toBe(false);
    expect(CAKE_CONFIG.masses.find((item) => item.id === "butter")?.previewColor).toBe("#F2E3C7");
    expect(CAKE_CONFIG.masses.find((item) => item.id === "white")?.previewColor).toBe("#F5E8C9");
    expect(CAKE_CONFIG.masses.find((item) => item.id === "pao-de-lo")?.previewColor).toBe("#F2DDB0");
    expect(CAKE_CONFIG.masses.find((item) => item.id === "chocolate")?.previewColor).toBe("#4A2C22");
    expect(CAKE_CONFIG.masses.find((item) => item.id === "red-velvet")?.previewColor).toBe("#A7474C");
    expect(CAKE_CONFIG.masses.find((item) => item.id === "carrot")?.previewColor).toBe("#D98A35");
    expect(CAKE_CONFIG.fillings.find((item) => item.id === "ninho")?.previewColor).toBe("#F4EAD8");
    expect(CAKE_CONFIG.fillings.find((item) => item.id === "brigadeiro")?.previewColor).toBe("#6A3F2E");
    expect(CAKE_CONFIG.fillings.find((item) => item.id ===