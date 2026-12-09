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
  ] satisfies CakeOption[],
  coverages: [
    { id: "chantilly", label: "Chantilly", description: "Cobertura leve e aerada", previewColor: "#FFFDF8", requiresConfirmation: true },
    { id: "chantininho", label: "Chantininho", description: "Cobertura completa", previewColor: "#FFFDF8", requiresConfirmation: true },
    { id: "ganache", label: "Ganache", description: "Chocolate com creme de leite", previewColor: "#3B211A", requiresConfirmation: true },
    { id: "american-paste", label: "Pasta americana", description: "Acabamento liso e modelável", previewColor: "#F5E5D5", requiresConfirmation: true },
    { id: "naked", label: "Naked", description: "Bolo com camadas aparentes", previewColor: "#D8B27C", requiresConfirmation: true },
    { id: "brigadeiro", label: "Brigadeiro", description: "Cobrança por camada", previewColor: "#754732", requiresConfirmation: true },
    { id: "chocolate", label: "Chocolate", description: "Cobertura de chocolate", previewColor: "#45261D", requiresConfirmation: true },
    { id: "churros", label: "Cobertura de churros", description: "Doce de leite e canela", previewColor: "#C58A4B", requiresConfirmation: true },
  ] satisfies CakeOption[],
  finishes: [
    { id: "strawberries", label: "Morangos", description: "Decoração com morangos", previewColor: "#B94A52", requiresConfirmation: true },
    { id: "edible-flowers", label: "Flores comestíveis", description: "Flores próprias para decoração de alimentos", previewColor: "#E7B7C2", requiresConfirmation: true },
    { id: "raspas-chocolate", label: "Raspas de chocolate", description: "Clássico, ótimo custo-benefício para você e muito pedido para bolos de chocolate, ganache ou brigadeiro.", previewColor: "#5A3428", requiresConfirmation: true },
    { id: "suspiros-artesanais", label: "Suspiros artesanais", description: "Ficam lindos em bolos coloridos, infantis ou com cobertura de chantininho/chantilly.", previewColor: "#FFFDF8", requiresConfirmation: true },
    { id: "gold-drip", label: "Drip dourado", description: "Efeito escorrido dourado nas laterais", previewColor: "#D9A83E", requiresConfirmation: true },
    { id: "sprinkles", label: "Confeitos", description: "Confeitos decorativos", previewColor: "#D9A83E", requiresConfirmation: true },
  ] satisfies CakeOption[],
  partyColors: [
    { id: "none", description: "Sem preferência de cor", label: "Sem preferência", previewColor: "#D8C18E" },
    { id: "pink", description: "Detalhes em rosa", label: "Rosa", previewColor: "#D87591" },
    { id: "blue", description: "Detalhes em azul", label: "Azul", previewColor: "#5488C7" },
    { id: "lilac", description: "Detalhes em lilás", label: "Lilás", previewColor: "#9876BD" },
    { id: "green", description: "Detalhes em verde", label: "Verde", previewColor: "#6E9B73" },
    { id: "yellow", description: "Detalhes em amarelo", label: "Amarelo", previewColor: "#E2BD4E" },
    { id: "red", description: "Detalhes em vermelho", label: "Vermelho", previewColor: "#C94D55" },
    { id: "gold", description: "Detalhes em dourado", label: "Dourado", previewColor: "#C69A3B" },
  ] satisfies CakeOption[],
  toppers: [
    { id: "candles", label: "Velas", description: "Velas decorativas", previewColor: "#F0D36D" },
    { id: "happy-birthday", label: "Feliz Aniversário", description: "Plaquinha para o topo", previewColor: "#F2D7A2" },
    { id: "number", label: "Número", description: "Informe o número desejado", previewColor: "#D9C58A" },
    { id: "none", label: "Sem topo", description: "Sem enfeite no topo", previewColor: "#E9DFD0" },
  ] satisfies CakeOption[],
} as const;

export type CakeSelections = {
  layers: CakeLayerCount | null;
  mass: CakeMassId | null;
  /** Um item por camada de recheio; é permitido repetir o sabor. */
  fillings: Array<CakeFillingId | null>;
  coverage: CakeCoverageId | null;
  finishes: CakeFinishId[];
  partyColor?: "none" | "pink" | "blue" | "lilac" | "green" | "yellow" | "red" | "gold";
  topper: CakeTopperId;
  topperNumber?: string;
};

export const INITIAL_CAKE_SELECTIONS: CakeSelections = {
  layers: null,
  mass: null,
  fillings: [],
  coverage: null,
  finishes: [],
  partyColor: "none",
  topper: "none",
  topperNumber: "",
};

export function normalizeBrazilianPhoneDigits(value: string): string {
  const digits = value.replace(/\D/g, "");
  const withoutCountryCode = digits.startsWith("55") && (digits.length === 12 || digits.length === 13)
    ? digits.slice(2)
    : digits;
  return withoutCountryCode.slice(0, 11);
}

export function formatBrazilianPhone(value: string): string {
  const digits = normalizeBrazilianPhoneDigits(value);
  if (digits.length <= 2) return digits ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function isValidBrazilianPhone(value: string): boolean {
  const digits = normalizeBrazilianPhoneDigits(value);
  if (digits.length !== 10 && digits.length !== 11) return false;

  const areaCode = digits.slice(0, 2);
  const validAreaCode = /^(?:1[1-9]|2[124]|2[78]|3[1-5]|3[78]|4[1-9]|5[1-5]|6[1-9]|7[1-5]|77|79|8[1-9]|9[1-9])$/.test(areaCode);
  if (!validAreaCode) return false;

  const subscriber = digits.slice(2);
  return digits.length === 11
    ? /^9\d{8}$/.test(subscriber)
    : /^[2-5]\d{7}$/.test(subscriber);
}

export function requiredFillingCount(layers: CakeLayerCount | null): number {
  if (layers === 2) return 1;
  if (layers === 3) return 2;
  return 0;
}

export function addFillingSelection(
  current: Array<CakeFillingId | null>,
  id: CakeFillingId,
  maximum: number,
): Array<CakeFillingId | null> {
  if (maximum <= 0) return current;
  const emptyIndex = current.findIndex((value) => value === null);
  if (emptyIndex >= 0) {
    const next = [...current];
    next[emptyIndex] = id;
    return next;
  }
  return current.length >= maximum ? current : [...current, id];
}

export function removeFillingSelection(
  current: Array<CakeFillingId | null>,
  id: CakeFillingId,
): Array<CakeFillingId | null> {
  const index = current.lastIndexOf(id);
  if (index < 0) return current;
  const next = [...current];
  next[index] = null;
  return next;
}

export function minimumDesiredDate(now = new Date()): string {
  const minimum = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  minimum.setDate(minimum.getDate() + 3);
  const year = minimum.getFullYear();
  const month = String(minimum.getMonth() + 1).padStart(2, "0");
  const day = String(minimum.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidDesiredDate(value: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const requested = new Date(year, month - 1, day);
  if (
    requested.getFullYear() !== year ||
    requested.getMonth() !== month - 1 ||
    requested.getDate() !== day
  ) {
    return false;
  }

  const minimum = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  minimum.setDate(minimum.getDate() + 3);
  return requested >= minimum && requested.getDay() !== 1;
}

/** Only accept API data after its query succeeds and its runtime contract is valid. */
export function getConfirmedCakePricing(isSuccess: boolean, data: unknown): CakePricingSettings | null {
  if (!isSuccess) return null;
  const parsed = cakePricingSettingsSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

export type CakePriceBreakdown = {
  basePrice: number;
  massSurcharge: number;
  fillingsTotal: number;
  coverageTotal: number;
  finishesTotal: number;
  topperSurcharge: number;
  extrasTotal: number;
  total: number;
  missingItems: string[];
  complete: boolean;
};

/** Progressive estimate: sums every configured selected item and names missing prices. */
export function getCakePriceBreakdown(
  selections: CakeSelections,
  pricing: CakePricingSettings | null,
): CakePriceBreakdown | null {
  if (!pricing || !selections.layers) return null;

  const missingItems: string[] = [];
  const basePrice = pricing.basePriceByLayers[selections.layers];
  const massUnit = selections.mass ? pricing.massSurcharge[selections.mass] : 0;
  if (selections.mass && massUnit == null) missingItems.push("Massa " + (CAKE_CONFIG.masses.find((item) => item.id === selections.mass)?.label ?? selections.mass));

  const fillingValues = selections.fillings.map((id) => {
    if (!id) return 0;
    const value = pricing.fillingPerLayer[id];
    if (value == null) {
      missingItems.push("Recheio " + (CAKE_CONFIG.fillings.find((item) => item.id === id)?.label ?? id));
      return 0;
    }
    return value;
  });

  const coverageUnit = selections.coverage ? pricing.coveragePerLayer[selections.coverage] : 0;
  if (selections.coverage && coverageUnit == null) {
    missingItems.push("Cobertura " + (CAKE_CONFIG.coverages.find((item) => item.id === selections.coverage)?.label ?? selections.coverage));
  }

  const finishValues = selections.finishes.map((id) => {
    const value = pricing.finishOnce[id];
    if (value == null) {
      missingItems.push("Decoração " + (CAKE_CONFIG.finishes.find((item) => item.id === id)?.label ?? id));
      return 0;
    }
    return value;
  });

  const topperUnit = selections.topper === "none" ? 0 : pricing.topperOnce?.[selections.topper];
  if (selections.topper !== "none" && topperUnit == null) {
    missingItems.push("Topo " + (CAKE_CONFIG.toppers.find((item) => item.id === selections.topper)?.label ?? selections.topper));
  }

  const massSurcharge = (massUnit ?? 0) * selections.layers;
  const fillingsTotal = fillingValues.reduce((sum, value) => sum + value, 0);
  const coverageTotal = (coverageUnit ?? 0) * selections.layers;
  const finishesTotal = finishValues.reduce((sum, value) => sum + value, 0);
  const topperSurcharge = topperUnit ?? 0;
  const extrasTotal = massSurcharge + fillingsTotal + coverageTotal + finishesTotal + topperSurcharge;
  const total = Math.round((basePrice + extrasTotal) * 100) / 100;

  const requiredFillings = requiredFillingCount(selections.layers);
  if (selections.mass === null) missingItems.push("Massa não selecionada");
  if (selections.fillings.length < requiredFillings || selections.fillings.some((id) => id === null)) {
    missingItems.push("Recheio não selecionado em todas as camadas");
  }
  if (selections.coverage === null) missingItems.push("Cobertura não selecionada");

  return {
    basePrice, massSurcharge, fillingsTotal, coverageTotal, finishesTotal,
    topperSurcharge, extrasTotal, total, missingItems: Array.from(new Set(missingItems)),
    complete: missingItems.length === 0,
  };
}

export function getPriceEstimate(
  selections: CakeSelections,
  pricing: CakePricingSettings | null,
): number | null {
  return getCakePriceBreakdown(selections, pricing)?.total ?? null;
}

export function getServingEstimate(
  layers: CakeLayerCount | null,
  pricing: CakePricingSettings | null,
): number | null {
  return layers && pricing ? pricing.servingsByLayers[layers] ?? null : null;
}

export function formatDesiredDate(value: string): string {
  if (!value) return "Não informada";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (!Number.isFinite(date.getTime())) return "Não informada";
  return date.toLocaleDateString("pt-BR");
}

export function canSendCakeQuote(
  price: number | null,
  priceComplete: boolean,
  customerName: string,
  phone: string,
): boolean {
  return price !== null && priceComplete && customerName.trim().length >= 2 && isValidBrazilianPhone(phone);
}

export function buildCakeQuoteMessage(
  selections: CakeSelections,
  message: string,
  desiredDate: string,
  pricing: CakePricingSettings | null,
): string {
  const nameFor = (options: readonly CakeOption[], id: string | null) =>
    options.find((option) => option.id === id)?.label ?? "Não selecionado";
  const fillings = selections.fillings.map((id, index) =>
    `${index + 1}: ${nameFor(CAKE_CONFIG.fillings, id)}`,
  );
  const finishes = selections.finishes.map((id) => nameFor(CAKE_CONFIG.finishes, id));
  const coverage = nameFor(CAKE_CONFIG.coverages, selections.coverage);
  const topper = nameFor(CAKE_CONFIG.toppers, selections.topper);
  const breakdown = getCakePriceBreakdown(selections, pricing);
  const price = breakdown?.total ?? null;
  const servings = getServingEstimate(selections.layers, pricing);
  const currency = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const fillingCount = requiredFillingCount(selections.layers);
  const layerDescription =
    selections.layers === 1
      ? "1 camada de massa, sem recheio"
      : selections.layers
        ? `${selections.layers} camadas de massa, ${fillingCount} camadas de recheio`
        : "Não selecionadas";

  return [
    "Olá, Chocolícia! Gostaria de solicitar um orçamento para um bolo personalizado.",
    "",
    `Camadas: ${layerDescription}`,
    `Massa: ${nameFor(CAKE_CONFIG.masses, selections.mass)}`,
    `Recheios por camada: ${fillings.length ? fillings.join("; ") : "Nenhum"}`,
    `Cobertura: ${coverage}${selections.coverage ? ` (${selections.layers ?? 0} camada(s); disponibilidade a confirmar)` : ""}`,
`Acabamentos: ${finishes.length ? finishes.join(", ") : "Nenhum"}`,
    `Cor da festa: ${nameFor(CAKE_CONFIG.partyColors, selections.partyColor ?? "none")}`,
    `Topo: ${topper}${selections.topper === "number" && selections.topperNumber ? ` (${selections.topperNumber})` : ""}`,
    `Mensagem no bolo: ${message.trim() || "Sem mensagem"}`,
    `Data desejada: ${formatDesiredDate(desiredDate)}`,
    `Rendimento aproximado: ${servings === null ? "Pendente de confirmação" : `${servings} pessoas (depende do tamanho das fatias)`}`,
    `Preço-base: ${breakdown ? currency(breakdown.basePrice) : "Indisponível"}`,
    `Adicional de massa: ${breakdown ? currency(breakdown.massSurcharge) : "Indisponível"}`,
    `Adicionais de recheios: ${breakdown ? currency(breakdown.fillingsTotal) : "Indisponível"}`,
    `Adicionais de cobertura: ${breakdown ? currency(breakdown.coverageTotal) : "Indisponível"}`,
`Adicionais de acabamento: ${breakdown ? currency(breakdown.finishesTotal) : "Indisponível"}`,
    `Adicional de topo: ${breakdown ? currency(breakdown.topperSurcharge) : "Indisponível"}`,
    `Total de adicionais: ${breakdown ? currency(breakdown.extrasTotal) : "Indisponível"}`,
    `Total estimado: ${breakdown ? currency(price!) + (breakdown.complete ? "" : " (parcial)") : "Aguardando escolha do tamanho"}`,
    ...(breakdown?.missingItems.length ? ["Itens sem preço ou seleção: " + breakdown.missingItems.join(", ")] : []),
    "",
    "Os valores são referências sujeitas à confirmação dos custos reais, disponibilidade e orçamento da Chocolícia; não comprovam margem de lucro.",
    "Entrega, decoração artística complexa, pasta americana, personagens modelados e outros serviços especiais exigem orçamento separado.",
    "Esta mensagem é uma solicitação de orçamento e não confirma compra ou pagamento.",
  ].join("\n");
}
