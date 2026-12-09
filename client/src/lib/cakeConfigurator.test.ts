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
    expect(CAKE_CONFIG.fillings.find((item) => item.id === "doce-de-leite")?.previewColor).toBe("#C98945");
    expect(CAKE_CONFIG.fillings.find((item) => item.id === "frutas-vermelhas")?.previewColor).toBe("#A94755");
    expect(CAKE_CONFIG.fillings.find((item) => item.id === "mousse-maracuja")?.previewColor).toBe("#E7C653");
    expect(CAKE_CONFIG.coverages.find((item) => item.id === "chantininho")?.previewColor).toBe("#FFFDF8");
    expect(CAKE_CONFIG.coverages.find((item) => item.id === "ganache")?.previewColor).toBe("#3B211A");
  });

  it("permite preencher os slots vazios de recheio e repetir o mesmo sabor", () => {
    const emptySlots = [null, null] as const;
    const first = addFillingSelection([...emptySlots], "brigadeiro", 2);
    const second = addFillingSelection(first, "brigadeiro", 2);
    expect(first).toEqual(["brigadeiro", null]);
    expect(second).toEqual(["brigadeiro", "brigadeiro"]);
    expect(addFillingSelection(second, "nutella", 2)).toEqual(second);
    expect(removeFillingSelection(second, "brigadeiro")).toEqual(["brigadeiro", null]);
    expect(addFillingSelection(["brigadeiro", null], "nutella", 2)).toEqual(["brigadeiro", "nutella"]);
  });

  it("permite dois recheios diferentes", () => {
    expect(addFillingSelection(["brigadeiro", null], "ninho-morango", 2))
      .toEqual(["brigadeiro", "ninho-morango"]);
  });

  it("exige zero, uma ou duas camadas de recheio conforme a quantidade de andares", () => {
    expect(requiredFillingCount(1)).toBe(0);
    expect(requiredFillingCount(2)).toBe(1);
    expect(requiredFillingCount(3)).toBe(2);
  });

  it("usa massa amanteigada como base e multiplica o adicional por andar", () => {
    expect(DEFAULT_CAKE_PRICING.massSurcharge.butter).toBe(0);
    expect(DEFAULT_CAKE_PRICING.massSurcharge.chocolate).toBe(8);
    expect(DEFAULT_CAKE_PRICING.massSurcharge.chocolate * 1).toBe(8);
    expect(DEFAULT_CAKE_PRICING.massSurcharge.chocolate * 2).toBe(16);
    expect(DEFAULT_CAKE_PRICING.massSurcharge.chocolate * 3).toBe(24);
  });

  it("carrega exatamente os valores comerciais informados pelo usuário", () => {
    expect(DEFAULT_CAKE_PRICING.basePriceByLayers).toEqual({1:90,2:175,3:260});
    expect(DEFAULT_CAKE_PRICING.massSurcharge).toEqual({
      white:5, chocolate:8, butter:0, "pao-de-lo":5, "red-velvet":12, carrot:7,
    });
    expect(DEFAULT_CAKE_PRICING.fillingPerLayer).toEqual({
      brigadeiro:18, "ninho-morango":26, "doce-de-leite":20, "frutas-vermelhas":25,
      beijinho:18, chocolate:20, ninho:22, nutella:28, "ninho-nutella":30, "mousse-maracuja":18,
    });
    expect(DEFAULT_CAKE_PRICING.coveragePerLayer).toEqual({
      chantilly:12, chantininho:16, ganache:22, "american-paste":30, naked:10, brigadeiro:20, chocolate:18, churros:20,
    });
    expect(DEFAULT_CAKE_PRICING.finishOnce).toEqual({
      strawberries:22, "edible-flowers":25, "raspas-chocolate":18, "suspiros-artesanais":16, "gold-drip":24, sprinkles:12,
    });
    expect(DEFAULT_CAKE_PRICING.topperOnce).toEqual({candles:8,"happy-birthday":15,number:12});
  });

  it("calcula o exemplo comercial de três andares: total de R$ 416,00", () => {
    expect(getPriceEstimate(full, DEFAULT_CAKE_PRICING)).toBe(416);
    expect(getCakePriceBreakdown(full, DEFAULT_CAKE_PRICING)).toMatchObject({
      basePrice:260, massSurcharge:24, fillingsTotal:36, coverageTotal:66,
      finishesTotal:22, topperSurcharge:8, extrasTotal:156, total:416, complete:true,
    });
  });

  it("calcula os totais completos de 1, 2 e 3 andares com multiplicadores corretos", () => {
    const oneFloor: CakeSelections = {
      layers: 1, mass: "butter", fillings: [], coverage: "chantininho", finishes: [], topper: "none",
    };
    const twoFloors: CakeSelections = {
      layers: 2, mass: "white", fillings: ["ninho"], coverage: "chantilly", finishes: [], topper: "none",
    };
    const threeFloors: CakeSelections = {
      layers: 3, mass: "carrot", fillings: ["brigadeiro", "ninho"], coverage: "naked",
      finishes: ["gold-drip"], topper: "none",
    };

    expect(getCakePriceBreakdown(oneFloor, DEFAULT_CAKE_PRICING)).toMatchObject({
      basePrice: 90, massSurcharge: 0, fillingsTotal: 0, coverageTotal: 16, total: 106, complete: true,
    });
    expect(getCakePriceBreakdown(twoFloors, DEFAULT_CAKE_PRICING)).toMatchObject({
      basePrice: 175, massSurcharge: 10, fillingsTotal: 22, coverageTotal: 24, total: 231, complete: true,
    });
    expect(getCakePriceBreakdown(threeFloors, DEFAULT_CAKE_PRICING)).toMatchObject({
      basePrice: 260, massSurcharge: 21, fillingsTotal: 40, coverageTotal: 30, finishesTotal: 24,
      total: 375, complete: true,
    });
  });

  it("inclui a cor opcional da festa na solicitação de orçamento", () => {
    const quote = buildCakeQuoteMessage({ ...full, partyColor: "lilac" }, "", "2026-12-18", DEFAULT_CAKE_PRICING);
    expect(quote).toContain("Cor da festa: Lilás");
  });

  it("mostra preço-base logo após selecionar o tamanho, antes das demais etapas", () => {
    const estimate = getCakePriceBreakdown({
      ...INITIAL_CAKE_SELECTIONS, layers:2,
    }, DEFAULT_CAKE_PRICING);
    expect(estimate?.basePrice).toBe(175);
    expect(estimate?.total).toBe(175);
    expect(estimate?.complete).toBe(false);
    expect(estimate?.missingItems).toContain("Massa não selecionada");
  });

  it("soma progressivamente os itens configurados e identifica os que faltam", () => {
    const partial = getCakePriceBreakdown({
      layers:3, mass:"chocolate", fillings:["brigadeiro",null],
      coverage:null, finishes:["strawberries"], topper:"none",
    }, DEFAULT_CAKE_PRICING);
    expect(partial?.total).toBe(260 + 24 + 18 + 22);
    expect(partial?.complete).toBe(false);
    expect(partial?.missingItems).toContain("Recheio não selecionado em todas as camadas");
    expect(partial?.missingItems).toContain("Cobertura não selecionada");
  });

  it("cobra Chantininho por andar e as novas decorações uma única vez por bolo", () => {
    const selections: CakeSelections = {
      layers:3, mass:"butter", fillings:["brigadeiro","brigadeiro"],
      coverage:"chantininho", finishes:["raspas-chocolate","suspiros-artesanais"], topper:"none",
    };
    expect(getCakePriceBreakdown(selections, DEFAULT_CAKE_PRICING)).toMatchObject({
      basePrice:260, massSurcharge:0, fillingsTotal:36, coverageTotal:48,
      finishesTotal:34, topperSurcharge:0, total:378, complete:true,
    });
  });

  it("aplica os multiplicadores por andar e mantém decoração e topo como cobrança única", () => {
    const oneLayer: CakeSelections = {
      layers:1, mass:"chocolate", fillings:[], coverage:"chantininho",
      finishes:["raspas-chocolate","suspiros-artesanais"], topper:"happy-birthday",
    };
    expect(getCakePriceBreakdown(oneLayer, DEFAULT_CAKE_PRICING)).toMatchObject({
      basePrice:90, massSurcharge:8, fillingsTotal:0, coverageTotal:16,
      finishesTotal:34, topperSurcharge:15, total:163, complete:true,
    });
  });

  it("cobra cobertura por andar e recheio por camada", () => {
    const selections: CakeSelections = {
      layers:3, mass:"butter", fillings:["brigadeiro","brigadeiro"],
      coverage:"ganache", finishes:[], topper:"none",
    };
    expect(getPriceEstimate(selections, DEFAULT_CAKE_PRICING)).toBe(260 + 36 + 66);
  });

  it("mantém o preço-base e marca apenas a massa sem preço como pendente", () => {
    const broken = parseCakePricingSettings({
      ...DEFAULT_CAKE_PRICING,
      massSurcharge: { ...DEFAULT_CAKE_PRICING.massSurcharge, chocolate: null },
    });
    const estimate = getCakePriceBreakdown({
      layers: 3, mass: "chocolate", fillings: ["brigadeiro", "brigadeiro"],
      coverage: "chantininho", finishes: [], topper: "none",
    }, broken);
    expect(estimate?.total).toBe(260 + 36 + 48);
    expect(estimate?.complete).toBe(false);
    expect(estimate?.missingItems).toContain("Massa Chocolate");
    expect(estimate?.basePrice).toBe(260);
  });

  it("não apresenta total como completo quando um preço selecionado está ausente", () => {
    const broken = parseCakePricingSettings({
      ...DEFAULT_CAKE_PRICING,
      finishOnce: { ...DEFAULT_CAKE_PRICING.finishOnce, "raspas-chocolate": null },
    });
    const estimate = getCakePriceBreakdown({
      ...full, finishes:["raspas-chocolate"],
    }, broken);
    expect(estimate?.total).toBe(260 + 24 + 36 + 66 + 8);
    expect(estimate?.complete).toBe(false);
    expect(estimate?.missingItems).toContain("Decoração Raspas de chocolate");
  });

  it("retorna erro de contrato quando configuração de preços está ausente ou inválida", () => {
    expect(() => parseCakePricingSettings(null)).toThrow(/não foi encontrada/);
    expect(getConfirmedCakePricing(false, DEFAULT_CAKE_PRICING)).toBeNull();
    expect(getConfirmedCakePricing(true, DEFAULT_CAKE_PRICING)).toEqual(DEFAULT_CAKE_PRICING);
  });

  it("preserva rendimento cadastrado e valida telefone e data", () => {
    expect(getServingEstimate(1, DEFAULT_CAKE_PRICING)).toBe(12);
    expect(getServingEstimate(2, DEFAULT_CAKE_PRICING)).toBe(24);
    expect(getServingEstimate(3, DEFAULT_CAKE_PRICING)).toBe(36);
    expect(formatBrazilianPhone("+55 (21) 99999-9999")).toBe("(21) 99999-9999");
    expect(isValidBrazilianPhone("(21) 99999-9999")).toBe(true);
    expect(isValidBrazilianPhone("(21) 3333-4444")).toBe(true);
    expect(isValidBrazilianPhone("(00) 99999-9999")).toBe(false);
    expect(isValidBrazilianPhone("(21) 12345-6789")).toBe(false);
    expect(isValidBrazilianPhone("(21) 1234-5678")).toBe(false);
    const today = new Date(2026, 11, 8, 12);
    expect(minimumDesiredDate(today)).toBe("2026-12-11");
    expect(isValidDesiredDate("2026-12-11", today)).toBe(true);
    expect(isValidDesiredDate("2026-12-14", today)).toBe(false);
  });

  it("bloqueia envio do orçamento quando o preço está ausente, parcial ou os dados são inválidos", () => {
    expect(canSendCakeQuote(null, false, "Michel", "(21) 99999-9999")).toBe(false);
    expect(canSendCakeQuote(150, false, "Michel", "(21) 99999-9999")).toBe(false);
    expect(canSendCakeQuote(150, true, "M", "(21) 99999-9999")).toBe(false);
    expect(canSendCakeQuote(150, true, "Michel", "123")).toBe(false);
    expect(canSendCakeQuote(150, true, "Michel", "(21) 99999-9999")).toBe(true);
  });

  it("inclui total e sinalização de estimativa parcial na mensagem do WhatsApp", () => {
    const quote = buildCakeQuoteMessage(full, "Parabéns!", "2026-12-18", DEFAULT_CAKE_PRICING);
    expect(quote).toContain("R$");
    expect(quote).toContain("416,00");
    expect(quote).toContain("Total estimado:");
    expect(quote).toContain("não confirma compra ou pagamento");
  });
});
