import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Download, MessageCircle, RotateCcw } from "lucide-react";
import { CAKE_CONFIG, INITIAL_CAKE_SELECTIONS, addFillingSelection, buildCakeQuoteMessage, canSendCakeQuote, formatDesiredDate, getCakePriceBreakdown, getConfirmedCakePricing, getServingEstimate, isValidBrazilianPhone, isValidDesiredDate, minimumDesiredDate, formatBrazilianPhone, removeFillingSelection, requiredFillingCount, type CakeCoverageId, type CakeFinishId, type CakeFillingId, type CakeLayerCount, type CakeMassId, type CakeTopperId, type CakeSelections } from "@/config/cakeConfigurator";
import { waLink } from "@/config/site";
import CakePricingAdmin from "@/components/CakePricingAdmin";
import { trpc } from "@/lib/trpc";
import "./CakeConfigurator.css";

const steps = ["Camadas", "Qual a massa?", "Qual o recheio?", "Qual a cobertura?", "Como decorar?", "O que vai no topo?", "Data da festa", "Mensagem", "Entrega e contato", "A sua encomenda"] as const;
const formatCurrency = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function OptionCard({
  label,
  description,
  selected,
  onClick,
  color,
  badge,
}: {
  label: string;
  description: ReactNode;
  selected: boolean;
  onClick: () => void;
  color?: string;
  badge?: string;
}) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={`cake-option-card${selected ? " is-selected" : ""}`}>
      <span className="cake-option-swatch" style={color ? { backgroundColor: color } : undefined} aria-hidden="true">
        {selected && <Check size={15} strokeWidth={2.6} />}
      </span>
      <span className="cake-option-copy">
        <span className="cake-option-title">{label}</span>
        <span className="cake-option-description">{description}</span>
        {badge && <span className="cake-option-badge">{badge}</span>}
      </span>
      {selected && <span className="cake-option-check" aria-hidden="true"><Check size={14} /></span>}
    </button>
  );
}

function CakePreview({
  selections,
  message,
  price,
  priceMissingItems,
  priceComplete,
  servings,
  desiredDate,
  deliveryMethod,
  showOrderDetails,
}: {
  selections: CakeSelections;
  message: string;
  price: number | null;
  priceMissingItems: string[];
  priceComplete: boolean;
  servings: number | null;
  desiredDate: string;
  deliveryMethod: "delivery" | "pickup";
  showOrderDetails: boolean;
}) {
  const layers = selections.layers;
  const mass = CAKE_CONFIG.masses.find((option) => option.id === selections.mass);
  const coverage = CAKE_CONFIG.coverages.find((option) => option.id === selections.coverage);
  const partyColor = CAKE_CONFIG.partyColors.find((option) => 