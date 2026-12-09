import { z } from "zod";

export type CakeLayerCount = 1 | 2 | 3;
export type CakeMassId = "white" | "chocolate" | "butter" | "pao-de-lo" | "red-velvet" | "carrot";
export type CakeFillingId = "brigadeiro" | "ninho-morango" | "doce-de-leite" | "frutas-vermelhas" | "beijinho" | "chocolate" | "ninho" | "nutella" | "ninho-nutella" | "mousse-maracuja";
export type CakeCoverageId = "chantilly" | "chantininho" | "ganache" | "american-paste" | "naked" | "brigadeiro" | "chocolate" | "churros";
export type CakeFinishId = "strawberries" | "edible-flowers" | "raspas-chocolate" | "suspiros-artesanais" | "gold-drip" | "sprinkles";
export type CakeTopperId = "candles" | "happy-birthday" | "number" | "none";

const cakeMoneySchema = z.number().finite().min(0).max(100000);
const cakeServingsSchema = z.number().int().min(1).max(500);
const optionalCakeMoneySchema = cakeMoneySchema.nullable().optional();

/** Persisted prices for all currently offered options. */
export const cakePricingSettingsSchema = z.object({
  basePriceByLayers: z.object({ "1": cakeMoneySchema, "2": cakeMoneySchema, "3": cakeMoneySchema }).strict(),
  servingsByLayers: z.object({ "1": cakeServingsSchema, "2": cakeServingsSchema, "3": cakeServingsSchema }).strict(),
  massSurcharge: z.object({
    white: optionalCakeMoneySchema,
    chocolate: optionalCakeMoneySchema,
    butter: optionalCakeMoneySchema,
    "pao-de-lo": optionalCakeMoneySchema,
    "red-velvet": optionalCakeMoneySchema,
    carrot: optionalCakeMoneySchema,
  }).strict(),
  fillingPerLayer: z.object({
    brigadeiro: optionalCakeMoneySchema,
    beijinho: optionalCakeMoneySchema,
    "doce-de-leite": optionalCakeMoneySchema,
    chocolate: cakeMoneySchema,
    "ninho-morango": optionalCakeMoneySchema,
    "frutas-vermelhas": optionalCakeMoneySchema,
    ninho: optionalCakeMoneySchema,
    nutella: optionalCakeMoneySchema,
    "ninho-nutella": optionalCakeMoneySchema,
    "mousse-maracuja": optionalCakeMoneySchema,
    // Campo legado mantido somente para leitura de configurações antigas.
    "dois-amores": optionalCakeMoneySchema,
  }).strict(),
  coveragePerLayer: z.object({
    brigadeiro: cakeMoneySchema,
    chantilly: optionalCakeMoneySchema,
    chantininho: optionalCakeMoneySchema,
    chocolate: cakeMoneySchema,
    "american-paste": optionalCakeMoneySchema,
    churros: optionalCakeMoneySchema,
    ganache: optionalCakeMoneySchema,
    naked: optionalCakeMoneySchema,
  }).strict(),
  finishOnce: z.object({
    sprinkles: optionalCakeMoneySchema,
    strawberries: optionalCakeMoneySchema,
    "edible-flowers": optionalCakeMoneySchema,
    "raspas-chocolate": optionalCakeMoneySchema,
    "suspiros-artesanais": optionalCakeMoneySchema,
    // Campo legado aceito temporariamente até a migration 0008 remover o preço de Macarons.
    macarons: optionalCakeMoneySchema,
    "gold-drip": optionalCakeMoneySchema,
    // Campos legados preservados para compatibilidade com dados anteriores.
    "seasonal-fruit": optionalCakeMoneySchema,
    "simple-topper": optionalCakeMoneySchema,
    "edible-pearls": optionalCakeMoneySchema,
  }).strict(),
  topperOnce: z.object({
    candles: optionalCakeMoneySchema,
    "happy-birthday": optionalCakeMoneySchema,
    number: optionalCakeMoneySchema,
  }).strict(),
}).strict();

export type CakePricingSettings = z.infer<typeof cakePricingSettingsSchema>;

/** Parse persisted data. Missing or malformed configuration is an operational error. */
export function parseCakePricingSettings(value: unknown): CakePricingSettings {
  if (value === null || value === undefined) {
    throw new Error("A configuração persistida de preços do configurador não foi encontrada no banco de dados.");
  }
  const parsed = cakePricingSettingsSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error("A configuração persistida de preços do configurador possui estrutura inválida.");
  }
  return parsed.data;
}

/** User-approved Chocolícia price table; used in tests and initial migration only. */
export const DEFAULT_CAKE_PRICING: CakePricingSettings = {
  basePriceByLayers: { 1: 90, 2: 175, 3: 260 },
  servingsByLayers: { 1: 12, 2: 24, 3: 36 },
  massSurcharge: { white: 5, chocolate: 8, butter: 0, "pao-de-lo": 5, "red-velvet": 12, carrot: 7 },
  fillingPerLayer: {
    brigadeiro: 18,
    "ninho-morango": 26,
    "doce-de-leite": 20,
    "frutas-vermelhas": 25,
    beijinho: 18,
    chocolate: 20,
    ninho: 22,
    nutella: 28,
    "ninho-nutella": 30,
    "mousse-maracuja": 18,
  },
  coveragePerLayer: {
    chantilly: 12,
    chantininho: 16,
    ganache: 22,
    "american-paste": 30,
    naked: 10,
    brigadeiro: 20,
    chocolate: 18,
    churros: 20,
  },
  finishOnce: { strawberries: 22, "edible-flowers": 25, "raspas-chocolate": 18, "suspiros-artesanais": 16, "gold-drip": 24, sprinkles: 12 },
  topperOnce: { candles: 8, "happy-birthday": 15, number: 12 },
};
