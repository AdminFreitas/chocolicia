import { describe, expect, it } from "vitest";
import {
  buildCakeQuoteMessage,
  getPriceEstimate,
  getServingEstimate,
  INITIAL_CAKE_SELECTIONS,
  isValidDesiredDate,
  minimumDesiredDate,
  requiredFillingCount,
  type CakeSelections,
} from "../config/cakeConfigurator";
import { DEFAULT_CAKE_PRICING } from "@shared/cakeConfigurator";

const completeSelections: CakeSelections = {
  layers: 3,
  mass: "chocolate",
  fillings: ["brigadeiro", "beijinho"],
  coverage: "brigadeiro",
  finishes: ["sprinkles", "simple-topper"],
};

describe("regras do configurador de bolo", () => {
  it("exige zero, uma ou duas camadas de recheio conforme as camadas de massa", () => {
    expect(requiredFillingCount(1)).toBe(0);
    expect(requiredFillingCount(2)).toBe(1);
    expect(requiredFillingCount(3)).toBe(2);
    expect(requiredFillingCount(null)).toBe(0);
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
    expect(getPriceEstimate(completeSelections)).toBe(526);
    expect(getServingEstimate(3)).toBe(36);
    expect(DEFAULT_CAKE_PRICING.basePriceByLayers[1]).toBe(159);
  });

  it("cobra o mesmo recheio em cada camada em que foi selecionado", () => {
    expect(
      getPriceEstimate({
        ...completeSelections,
        fillings: ["brigadeiro", "brigadeiro"],
        coverage: "chocolate",
      }),
    ).toBe(548);
  });

  it("não cobra recheios ou acabamentos não selecionados", () => {
    const twoLayers: CakeSelections = {
      layers: 2,
      mass: "white",
      fillings: ["beijinho"],
      coverage: "chantilly",
      finishes: [],
    };
    expect(getPriceEstimate(twoLayers)).toBe(317);
  });

  it("não apresenta total quando faltam escolhas ou valores", () => {
    expect(getPriceEstimate(INITIAL_CAKE_SELECTIONS)).toBeNull();
    expect(getPriceEstimate({ ...completeSelections, fillings: ["brigadeiro", null] })).toBeNull();
    expect(getPriceEstimate(completeSelections, null)).toBeNull();
    expect(getServingEstimate(3, null)).toBeNull();
  });

  it("monta a mensagem com os recheios de cada camada e sem confirmar compra", () => {
    const message = buildCakeQuoteMessage(completeSelections, "Parabéns, Ana!", "2026-12-18");
    expect(message).toContain("solicitar um orçamento");
    expect(message).toContain("3 camadas de massa, 2 camadas de recheio");
    expect(message).toContain("Recheios por camada: 1: Brigadeiro; 2: Beijinho");
    expect(message).toContain("Confeitos simples, Enfeite simples no topo");
    expect(message).toContain("Parabéns, Ana!");
    expect(message).toContain("18/12/2026");
    expect(message).toContain("Rendimento aproximado: 36 pessoas");
    expect(message).toContain("526,00");
    expect(message).toContain("não há pagamento online");
  });
});
