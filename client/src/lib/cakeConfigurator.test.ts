import { describe, expect, it } from "vitest";
import {
  buildCakeQuoteMessage,
  CAKE_CONFIG,
  getCakePriceBreakdown,
  getConfirmedCakePricing,
  getPriceEstimate,
  getServingEstimate,
  formatBrazilianPhone,
  isValidBrazilianPhone,
  INITIAL_CAKE_SELECTIONS,
  isValidDesiredDate,
  minimumDesiredDate,
  requiredFillingCount,
  addFillingSelection,
  removeFillingSelection,
  type CakeSelections,
} from "../config/cakeConfigurator";
import { DEFAULT_CAKE_PRICING, parseCakePricingSettings } from "@shared/cakeConfigurator";

const completeSelections: CakeSelections = {
  layers: 3,
  mass: "chocolate",
  fillings: ["brigadeiro", "beijinho"],
  coverage: "brigadeiro",
  finishes: ["sprinkles"],
  topper: "none",
};

describe("regras do configurador de bolo", () => {
  it("oferece no mínimo seis massas, nove recheios, seis coberturas e quatro acabamentos", () => {
    expect(CAKE_CONFIG.masses).toHaveLength(6);
    expect(CAKE_CONFIG.fillings).toHaveLength(10);
    expect(CAKE_CONFIG.coverages).toHaveLength(7);
    expect(CAKE_CONFIG.finishes).toHaveLength(5);
    expect(CAKE_CONFIG.fillings.map((item) => item.id)).not.toContain("dois-amores");
    expect(CAKE_CONFIG.finishes.map((item) => item.label)).toEqual([
      "Morangos", "Flores comestíveis", "Macarons", "Drip dourado", "Confeitos",
    ]);
    expect(CAKE_CONFIG.masses.map((item) => item.label)).toContain("Baunilha");
    expect(CAKE_CONFIG.masses.map((item) => item.label)).toContain("Red Velvet");
    expect(CAKE_CONFIG.masses.map((item) => item.label)).toContain("Cenoura");
    expect(CAKE_CONFIG.fillings.map((item) => item.id)).toContain("ninho-morango");
    expect(CAKE_CONFIG.fillings.map((item) => item.id)).toContain("frutas-vermelhas");
    expect(CAKE_CONFIG.fillings.map((item) => item.id)).toContain("ninho");
    expect(CAKE_CONFIG.fillings.map((item) => item.id)).toContain("nutella");
    expect(CAKE_CONFIG.coverages.map((item) => item.id)).toContain("american-paste");
    expect(CAKE_CONFIG.coverages.map((item) => item.id)).toContain("churros");
    expect(CAKE_CONFIG.coverages.map((item) => item.id)).toContain("naked");
  });

  it("não trata novos sabores sem preço como gratuitos", () => {
    expect(getPriceEstimate({ ...completeSelections, mass: "butter" }, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getPriceEstimate({ ...completeSelections, mass: "red-velvet" }, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getPriceEstimate({ ...completeSelections, fillings: ["ninho", "nutella"] }, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getPriceEstimate({ ...completeSelections, fillings: ["ninho-morango", "frutas-vermelhas"] }, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getPriceEstimate({ ...completeSelections, coverage: "ganache" }, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getPriceEstimate({ ...completeSelections, coverage: "naked" }, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getPriceEstimate({ ...completeSelections, finishes: ["macarons"] }, DEFAULT_CAKE_PRICING)).toBeNull();
  });

  it("calcula novas opções quando o administrador cadastra os respectivos preços", () => {
    const extendedPricing = parseCakePricingSettings({
      ...DEFAULT_CAKE_PRICING,
      massSurcharge: { ...DEFAULT_CAKE_PRICING.massSurcharge, butter: 18, "red-velvet": 30 },
      fillingPerLayer: { ...DEFAULT_CAKE_PRICING.fillingPerLayer, ninho: 25, nutella: 35, "ninho-morango": 26, "frutas-vermelhas": 32 },
      coveragePerLayer: { ...DEFAULT_CAKE_PRICING.coveragePerLayer, "american-paste": 40, naked: 0 },
      finishOnce: { ...DEFAULT_CAKE_PRICING.finishOnce, macarons: 12 },
      topperOnce: { candles: 6, "happy-birthday": 8, number: 6 },
    });
    const selections: CakeSelections = {
      layers: 3,
      mass: "butter",
      fillings: ["ninho", "nutella"],
      coverage: "american-paste",
      finishes: ["macarons"],
      topper: "none",
    };

    expect(getPriceEstimate(selections, extendedPricing)).toBe(589);

    const referenceOptions: CakeSelections = {
      layers: 2,
      mass: "red-velvet",
      fillings: ["ninho-morango"],
      coverage: "naked",
      finishes: [],
      topper: "none",
    };
    expect(getPriceEstimate(referenceOptions, extendedPricing)).toBe(325);
  });

  it("só calcula decoração e topo quando os preços foram cadastrados", () => {
    const decoratedSelections: CakeSelections = {
      ...completeSelections,
      finishes: ["strawberries", "gold-drip"],
      topper: "candles",
    };
    expect(getPriceEstimate(decoratedSelections, DEFAULT_CAKE_PRICING)).toBeNull();

    const configuredPricing = parseCakePricingSettings({
      ...DEFAULT_CAKE_PRICING,
      finishOnce: {
        ...DEFAULT_CAKE_PRICING.finishOnce,
        strawberries: 6,
        "gold-drip": 10,
      },
      topperOnce: { candles: 2 },
    });
    expect(getPriceEstimate(decoratedSelections, configuredPricing)).toBe(506);
  });

  it("exige zero, uma ou duas camadas de recheio conforme as camadas de massa", () => {
    expect(requiredFillingCount(1)).toBe(0);
    expect(requiredFillingCount(2)).toBe(1);
    expect(requiredFillingCount(3)).toBe(2);
    expect(requiredFillingCount(null)).toBe(0);
  });

  it("permite repetir o mesmo recheio ou escolher um segundo sabor", () => {
    const oneBrigadeiro = addFillingSelection([], "brigadeiro", 2);
    const twoBrigadeiros = addFillingSelection(oneBrigadeiro, "brigadeiro", 2);
    const twoFlavors = addFillingSelection(twoBrigadeiros, "ninho-morango", 2);

    expect(oneBrigadeiro).toEqual(["brigadeiro"]);
    expect(twoBrigadeiros).toEqual(["brigadeiro", "brigadeiro"]);
    expect(addFillingSelection(twoBrigadeiros, "nutella", 2)).toEqual(twoBrigadeiros);
    expect(twoFlavors).toEqual(["brigadeiro", "brigadeiro"]);
    expect(removeFillingSelection(twoFlavors, "brigadeiro")).toEqual(["brigadeiro"]);
    expect(addFillingSelection(["brigadeiro"], "ninho-morango", 2)).toEqual(["brigadeiro", "ninho-morango"]);
  });

  it("formata e valida telefone brasileiro com DDD, inclusive com código do país", () => {
    expect(formatBrazilianPhone("21999999999")).toBe("(21) 99999-9999");
    expect(formatBrazilianPhone("+55 (21) 99999-9999")).toBe("(21) 99999-9999");
    expect(isValidBrazilianPhone("(21) 99999-9999")).toBe(true);
    expect(isValidBrazilianPhone("21 3333-4444")).toBe(true);
    expect(isValidBrazilianPhone("99999-9999")).toBe(false);
  });

  it("calcula a antecedência mínima de três dias", () => {
    const today = new Date(2026, 11, 8, 12);
    expect(minimumDesiredDate(today)).toBe("2026-12-11");
    expect(isValidDesiredDate("2026-12-10", today)).toBe(false);
    expect(isValidDesiredDate("2026-12-11", today)).toBe(true);
  });

  it("rejeita segundas-feiras, datas impossíveis e datas em formato incorreto", () => {
    const today = new Date(2026, 11, 8, 12);
    expect(isValidDesiredDate("2026-12-14", today)).toBe(false);
    expect(isValidDesiredDate("2026-02-30", today)).toBe(false);
    expect(isValidDesiredDate("14/12/2026", today)).toBe(false);
  });

  it("calcula os componentes comerciais uma vez conforme a fórmula informada", () => {
    expect(getPriceEstimate(completeSelections, DEFAULT_CAKE_PRICING)).toBe(496);
    expect(getServingEstimate(3, DEFAULT_CAKE_PRICING)).toBe(36);
    expect(DEFAULT_CAKE_PRICING.basePriceByLayers[1]).toBe(159);
  });

  it("discrimina preço-base, adicionais e total com os preços persistidos recebidos", () => {
    expect(getCakePriceBreakdown(completeSelections, DEFAULT_CAKE_PRICING)).toEqual({
      basePrice: 379,
      massSurcharge: 15,
      fillingsTotal: 40,
      coverageTotal: 54,
      finishesTotal: 8,
      topperSurcharge: 0,
      extrasTotal: 117,
      total: 496,
    });
    expect(getCakePriceBreakdown(completeSelections, null)).toBeNull();
  });

  it("cobra o mesmo recheio em cada camada em que foi selecionado", () => {
    expect(
      getPriceEstimate({
        ...completeSelections,
        fillings: ["brigadeiro", "brigadeiro"],
        coverage: "chocolate",
      }, DEFAULT_CAKE_PRICING),
    ).toBe(518);
  });

  it("não cobra recheios ou acabamentos não selecionados", () => {
    const twoLayers: CakeSelections = {
      layers: 2,
      mass: "white",
      fillings: ["beijinho"],
      coverage: "chantilly",
      finishes: [],
      topper: "none",
    };
    expect(getPriceEstimate(twoLayers, DEFAULT_CAKE_PRICING)).toBe(317);
  });

  it("calcula todas as combinações de massas, sabores, coberturas e acabamentos", () => {
    const masses = ["white", "chocolate"] as const;
    const fillings = ["brigadeiro", "beijinho", "doce-de-leite", "chocolate"] as const;
    const coverages = ["brigadeiro", "chantilly", "chocolate"] as const;
    const finishes = ["sprinkles"] as const;
    let combinations = 0;

    for (const mass of masses) {
      for (const firstFilling of fillings) {
        for (const secondFilling of fillings) {
          for (const coverage of coverages) {
            for (let mask = 0; mask < 2 ** finishes.length; mask += 1) {
              const selectedFinishes = finishes.filter((_, index) => (mask & (1 << index)) !== 0);
              const selections: CakeSelections = {
                layers: 3,
                mass,
                fillings: [firstFilling, secondFilling],
                coverage,
                finishes: [...selectedFinishes],
                topper: "none",
              };
              const expected =
                DEFAULT_CAKE_PRICING.basePriceByLayers[3] +
                DEFAULT_CAKE_PRICING.massSurcharge[mass] +
                DEFAULT_CAKE_PRICING.coveragePerLayer[coverage] * 3 +
                DEFAULT_CAKE_PRICING.fillingPerLayer[firstFilling] +
                DEFAULT_CAKE_PRICING.fillingPerLayer[secondFilling] +
                selectedFinishes.reduce((total, finish) => total + DEFAULT_CAKE_PRICING.finishOnce[finish], 0);

              expect(getPriceEstimate(selections, DEFAULT_CAKE_PRICING)).toBe(expected);
              combinations += 1;
            }
          }
        }
      }
    }

    expect(combinations).toBe(192);
  });

  it("calcula bolo de uma camada sem recheio", () => {
    const oneLayer: CakeSelections = {
      layers: 1,
      mass: "white",
      fillings: [],
      coverage: "chantilly",
      finishes: [],
      topper: "none",
    };

    expect(getPriceEstimate(oneLayer, DEFAULT_CAKE_PRICING)).toBe(174);
    expect(getServingEstimate(1, DEFAULT_CAKE_PRICING)).toBe(12);
  });

  it("não apresenta total quando faltam escolhas ou valores", () => {
    expect(getPriceEstimate(INITIAL_CAKE_SELECTIONS, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getPriceEstimate({ ...completeSelections, fillings: ["brigadeiro", null] }, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getPriceEstimate(completeSelections, null)).toBeNull();
    expect(getServingEstimate(3, null)).toBeNull();
  });

  it("não usa preços presumidos enquanto a consulta carrega ou quando a resposta é inválida", () => {
    expect(getConfirmedCakePricing(false, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getConfirmedCakePricing(true, undefined)).toBeNull();
    expect(getConfirmedCakePricing(true, {
      ...DEFAULT_CAKE_PRICING,
      basePriceByLayers: { ...DEFAULT_CAKE_PRICING.basePriceByLayers, 1: "159" },
    })).toBeNull();
    expect(getConfirmedCakePricing(true, DEFAULT_CAKE_PRICING)).toEqual(DEFAULT_CAKE_PRICING);
  });

  it("rejeita configuração persistida ausente ou com estrutura inválida", () => {
    expect(() => parseCakePricingSettings(null)).toThrow(/não foi encontrada no banco de dados/);
    expect(() => parseCakePricingSettings({ ...DEFAULT_CAKE_PRICING, extra: true })).toThrow(/estrutura inválida/);
    expect(parseCakePricingSettings(DEFAULT_CAKE_PRICING)).toEqual(DEFAULT_CAKE_PRICING);
  });

  it("monta a mensagem com os recheios de cada camada e sem confirmar compra", () => {
    const message = buildCakeQuoteMessage(completeSelections, "Parabéns, Ana!", "2026-12-18", DEFAULT_CAKE_PRICING);
    expect(message).toContain("solicitar um orçamento");
    expect(message).toContain("3 camadas de massa, 2 camadas de recheio");
    expect(message).toContain("Recheios por camada: 1: Brigadeiro; 2: Beijinho");
    expect(message).toContain("Acabamentos: Confeitos");
    expect(message).toContain("Topo: Sem topo");
    expect(message).toContain("Parabéns, Ana!");
    expect(message).toContain("18/12/2026");
    expect(message).toContain("Rendimento aproximado: 36 pessoas");
    expect(message).toContain("Preço-base:");
    expect(message).toContain("Total de adicionais:");
    expect(message).toContain("Total estimado:");
    expect(message).toContain("496,00");
    expect(message).toContain("não confirma compra ou pagamento");
  });
});
