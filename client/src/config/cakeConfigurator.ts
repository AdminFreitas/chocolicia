import {
  cakePricingSettingsSchema,
  type CakeCoverageId,
  type CakeFinishId,
  type CakeFillingId,
  type CakeLayerCount,
  type CakeMassId,
  type CakeTopperId,
  type CakePricingSettings,
} from "@shared/cakeConfigurator";

export type {
  CakeCoverageId,
  CakeFinishId,
  CakeFillingId,
  CakeLayerCount,
  CakeMassId,
  CakeTopperId,
  CakePricingSettings,
};

export type CakeOption = {
  id: string;
  label: string;
  description: string;
  previewColor?: string;
  requiresConfirmation?: boolean;
};

export const CAKE_CONFIG = {
  layers: [
    { count: 1 as const, label: "1 camada", description: "Sem recheio" },
    { count: 2 as const, label: "2 camadas", description: "1 camada de recheio" },
    { count: 3 as const, label: "3 camadas", description: "2 camadas de recheio" },
  ],
  masses: [
    { id: "butter", label: "Massa amanteigada", description: "Textura macia e sabor amanteigado · incluída no preço-base", previewColor: "#F2E3C7" },
    { id: "white", label: "Baunilha", description: "Massa tradicional com sabor suave de baunilha", previewColor: "#F5E8C9" },
    { id: "chocolate", label: "Chocolate", description: "Massa com sabor característico de chocolate", previewColor: "#4A2C22" },
    { id: "red-velvet", label: "Red Velvet", description: "Massa aveludada com cacau e coloração avermelhada", previewColor: "#A7474C" },
    { id: "carrot", label: "Cenoura", description: "Massa de cenoura, úmida e macia", previewColor: "#D98A35" },
    { id: "pao-de-lo", label: "Pão de ló", description: "Massa leve, aerada e de textura delicada", previewColor: "#F2DDB0" },
  ] satisfies CakeOption[],
  fillings: [
    { id: "brigadeiro", label: "Brigadeiro", description: "Tradicional", previewColor: "#6A3F2E" },
    { id: "ninho-morango", label: "Ninho com morango", description: "Creme claro de leite em pó com morangos", previewColor: "#F2D6D2" },
    { id: "doce-de-leite", label: "Doce de leite", description: "Tradicional", previewColor: "#C98945" },
    { id: "frutas-vermelhas", label: "Frutas vermelhas", description: "Recheio com frutas vermelhas", previewColor: "#A94755" },
    { id: "beijinho", label: "Beijinho", description: "Coco", previewColor: "#F6EBD5" },
    { id: "chocolate", label: "Chocolate", description: "Tradicional", previewColor: "#4A2C22" },
    { id: "ninho", label: "Leite Ninho", description: "Creme de leite em pó", previewColor: "#F4EAD8" },
    { id: "nutella", label: "Nutella®", description: "Creme de avelã", previewColor: "#4B2B20" },
    { id: "ninho-nutella", label: "Ninho com Nutella®", description: "Combinação de creme claro de leite em pó e avelã", previewColor: "#4B2B20" },
    { id: "mousse-maracuja", label: "Mousse de maracujá", description: "Sabor cítrico e cremoso", previewColor: "#E7C653" },
  ]