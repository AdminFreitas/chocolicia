export type CakeLayerCount = 1 | 2 | 3;
export type CakeMassId = "white" | "chocolate";
export type CakeFillingId = "brigadeiro" | "beijinho" | "doce-de-leite" | "chocolate";
export type CakeCoverageId = "brigadeiro" | "chantilly" | "chocolate";
export type CakeFinishId = "sprinkles" | "seasonal-fruit" | "simple-topper";

export type CakePricingSettings = {
  basePriceByLayers: Record<CakeLayerCount, number>;
  servingsByLayers: Record<CakeLayerCount, number>;
  massSurcharge: Record<CakeMassId, number>;
  fillingPerLayer: Record<CakeFillingId, number>;
  coveragePerLayer: Record<CakeCoverageId, number>;
  finishOnce: Record<CakeFinishId, number>;
};

/**
 * Valores de referência informados pela Chocolícia.
 * O orçamento continua sujeito à confirmação de disponibilidade e custos reais.
 */
export const DEFAULT_CAKE_PRICING: CakePricingSettings = {
  basePriceByLayers: { 1: 159, 2: 269, 3: 379 },
  servingsByLayers: { 1: 12, 2: 24, 3: 36 },
  massSurcharge: { white: 0, chocolate: 15 },
  fillingPerLayer: {
    brigadeiro: 22,
    beijinho: 18,
    "doce-de-leite": 18,
    chocolate: 24,
  },
  coveragePerLayer: { brigadeiro: 18, chantilly: 15, chocolate: 24 },
  finishOnce: { sprinkles: 8, "seasonal-fruit": 25, "simple-topper": 30 },
};
