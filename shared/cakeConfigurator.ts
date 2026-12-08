import { z } from "zod";

export type CakeLayerCount = 1 | 2 | 3;
export type CakeMassId = "white" | "chocolate" | "butter" | "pao-de-lo" | "red-velvet" | "carrot";
export type CakeFillingId = "brigadeiro" | "ninho-morango" | "doce-de-leite" | "frutas-vermelhas" | "beijinho" | "chocolate" | "ninho" | "nutella" | "ninho-nutella" | "mousse-maracuja";
export type CakeCoverageId = "chantilly" | "ganache" | "american-paste" | "naked" | "brigadeiro" | "chocolate" | "churros";
export type CakeFinishId = "strawberries" | "edible-flowers" | "macarons" | "gold-drip" | "sprinkles";
export type CakeTopperId = "candles" | "happy-birthday" | "number" | "none";

const cakeMoneySchema = z.number().finite().min(0).max(100000);
const cakeServingsSchema = z.number().int().min(1).max(500);
const optionalCakeMoneySchema = cakeMoneySchema.nullable().optional();

/** Runtime contract for values read from and written to the persisted Neon configuration. */
export const cakePricingSettingsSchema = z.object({
  basePriceByLayers: z.object({ "1": cakeMoneySchema, "2": cakeMoneySchema, "3": cakeMoneySchema }).strict(),
  servingsByLayers: z.object({ "1": cakeServingsSchema, "2": cakeServingsSchema, "3": cakeServingsSchema }).strict(),
  massSurcharge: z.object({
    white: cakeMoneySchema,
    chocolate: cakeMoneySchema,
    butter: optionalCakeMoneySchema,
    "pao-de-lo": optionalCakeMoneySchema,
    "red-velvet": optionalCakeMoneySchema,
    carrot: optionalCakeMoneySchema,
  }).strict(),
  fillingPerLayer: z.object({
    brigadeiro: cakeMoneySchema,
    beijinho: cakeMoneySchema,
    "doce-de-leite": cakeMoneySchema,
    chocolate: cakeMoneySchema,
    "ninho-morango": optionalCakeMoneySchema,
    "frutas-vermelhas": optionalCakeMoneySchema,
    ninho: optionalCakeMoneySchema,
    nutella: optionalCakeMoneySchema,
    "ninho-nutella": optionalCakeMoneySchema,
    // Apenas para compatibilidade com configurações legadas; não aparece mais no catálogo.
    "dois-amores": optionalCakeMoneySchema,
    "mousse-maracuja": optionalCakeMoneySchema,
  }).strict(),
  coveragePerLayer: z.object({
    brigadeiro: cakeMoneySchema,
    chantilly: cakeMoneySchema,
    chocolate: cakeMoneySchema,
    "american-paste": optionalCakeMoneySchema,
    churros: optionalCakeMoneySchema,
    ganache: optionalCakeMoneySchema,
    naked: optionalCakeMoneySchema,
  }).strict(),
  finishOnce: z.object({
    sprinkles: cakeMoneySchema,
    "seasonal-fruit": cakeMoneySchema,
    "simple-topper": cakeMoneySchema,
    "edible-pearls": optionalCakeMoneySchema,
    strawberries: optionalCakeMoneySchema,
    "edible-flowers": optionalCakeMoneySchema,
    macarons: optionalCakeMoneySchema,
    "gold-drip": optionalCakeMoneySchema,
  }).strict(),
  topperOnce: z.object({
    candles: optionalCakeMoneySchema,
    "happy-birthday": optionalCakeMoneySchema,
    number: optionalCakeMoneySchema,
  }).strict().optional(),
}).strict();

export type CakePricingSettings = z.infer<typeof cakePricingSettingsSchema>;

/**
 * Parse the persisted value. Missing or malformed configuration is an operational error,
 * never a reason to substitute commercial values from application code.
 */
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

/**
 * Fixture/reference values for unit tests and the initial SQL seed only.
 * Do not use this object as a runtime fallback for customer quotes.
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
