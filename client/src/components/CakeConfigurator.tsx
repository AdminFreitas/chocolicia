import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Download, MessageCircle, RotateCcw } from "lucide-react";
import { CAKE_CONFIG, INITIAL_CAKE_SELECTIONS, addFillingSelection, buildCakeQuoteMessage, formatDesiredDate, getCakePriceBreakdown, getConfirmedCakePricing, getServingEstimate, isValidBrazilianPhone, isValidDesiredDate, minimumDesiredDate, formatBrazilianPhone, removeFillingSelection, requiredFillingCount, type CakeCoverageId, type CakeFinishId, type CakeFillingId, type CakeLayerCount, type CakeMassId, type CakeTopperId, type CakeOption, type CakeSelections } from "@/config/cakeConfigurator";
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

function CakePreview({ selections, message, price, servings }: { selections: CakeSelections; message: string; price: number | null; servings: number | null }) {
  const layers = selections.layers;
  const mass = CAKE_CONFIG.masses.find((option) => option.id === selections.mass);
  const coverage = CAKE_CONFIG.coverages.find((option) => option.id === selections.coverage);
  const cakeColor = mass?.previewColor ?? "#F1DFBF";
  const icingColor = coverage?.previewColor ?? "#EED9B9";
  const shortMessage = message.trim().slice(0, 25);
  const layerCount = layers ?? 0;
  const downloadCakeImage = () => {
    const source = document.querySelector("#cake-preview-illustration");
    if (!(source instanceof SVGSVGElement)) return;
    const clone = source.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const svgText = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bolo-personalizado-chocolicia.svg";
    link.click();
    URL.revokeObjectURL(url);
  };
  const selectedFinishes = selections.finishes;

  return (
    <aside className="cake-preview-card" aria-label="Prévia visual do bolo">
      <div className="cake-preview-header">
        <span className="cake-preview-kicker">Chocolícia</span>
        <span className="cake-preview-live"><span /> Prévia do seu bolo</span>
      </div>
      <div className="cake-preview-art" aria-hidden="true">
        <div className="cake-preview-glow" />
        <svg id="cake-preview-illustration" className="cake-illustration" viewBox="0 0 380 320" role="img">
          <ellipse cx="190" cy="270" rx="146" ry="25" fill="#DCC7A5" opacity=".24" />
          <ellipse cx="190" cy="255" rx="145" ry="28" fill="#FFFDF8" stroke="#D8C18E" strokeWidth="3" />
          <ellipse cx="190" cy="252" rx="132" ry="20" fill="#FFF9F0" stroke="#E8D8BA" strokeWidth="2" />
          <ellipse cx="190" cy="283" rx="38" ry="8" fill="#B9A27D" opacity=".18" />
          {layerCount === 0 ? (
            <g>
              <ellipse cx="190" cy="247" rx="73" ry="20" fill="#F4E9D4" stroke="#D6C29A" strokeWidth="2" />
              <text x="190" y="251" textAnchor="middle" fill="#A08061" fontSize="10" fontFamily="Georgia, serif" fontStyle="italic">SEU BOLO COMEÇA AQUI</text>
            </g>
          ) : (
            <g className="cake-illustration-stack">
              {Array.from({ length: layerCount }, (_, index) => {
                const width = 248 - index * 43;
                const height = 58;
                const x = (380 - width) / 2;
                const y = 193 - index * 51;
                const naked = selections.coverage === "naked";
                return (
                  <g key={"layer-" + index}>
                    <rect x={x} y={y} width={width} height={height} rx="13" fill={cakeColor} stroke="#72503D" strokeOpacity=".27" strokeWidth="2" />
                    {!naked && (
                      <g>
                        <path d={"M " + (x + 2) + " " + (y + 9) + " Q 190 " + (y + 13) + " " + (x + width - 2) + " " + (y + 9) + " L " + (x + width - 2) + " " + (y + height - 8) + " Q 190 " + (y + height + 2) + " " + (x + 2) + " " + (y + height - 8) + " Z"} fill={icingColor} stroke="#72503D" strokeOpacity=".18" strokeWidth="1" />
                        <ellipse cx="190" cy={y + 11} rx={width / 2 - 2} ry="16" fill={icingColor} stroke="#72503D" strokeOpacity=".22" strokeWidth="1.4" />
                      </g>
                    )}
                  </g>
                );
              })}
              {Array.from({ length: Math.max(0, layerCount - 1) }, (_, index) => {
                const width = 248 - index * 43;
                const x = (380 - width) / 2;
                const y = 193 - index * 51 + 7;
                const filling = CAKE_CONFIG.fillings.find((option) => option.id === selections.fillings[index]);
                return <path key={"filling-band-" + index} d={"M " + (x + 12) + " " + y + " Q 190 " + (y + 5) + " " + (x + width - 12) + " " + y} fill="none" stroke={filling?.previewColor ?? "#C89459"} strokeWidth="8" strokeLinecap="round" />;
              })}
              {selectedFinishes.includes("gold-drip") && Array.from({ length: layerCount }, (_, index) => {
                const width = 248 - index * 43;
                const x = (380 - width) / 2;
                const y = 193 - index * 51;
                return <path key={"gold-drip-" + index} d={"M " + (x + 12) + " " + (y + 15) + " q 4 14 8 1 v 13 q 0 5 5 5 q 4 0 4 -5 v -10 q 4 -8 8 0"} fill="none" stroke="#D5AC49" strokeWidth="4" strokeLinecap="round" />;
              })}
              {selectedFinishes.includes("strawberries") && [0, 1, 2, 3].map((index) => (
                <g key={"strawberry-" + index}>
                  <path d={"M " + (151 + index * 26) + " 89 q 8 -11 16 0 q -2 12 -8 15 q -6 -3 -8 -15"} fill="#BD4F58" stroke="#8D3540" strokeWidth="1" />
                  <path d={"M " + (159 + index * 26) + " 88 q 0 -8 -6 -8 q 6 -5 10 0 q 4 -5 9 0 q -7 1 -8 8"} fill="#6F925D" />
                </g>
              ))}
              {selectedFinishes.includes("edible-flowers") && [0, 1, 2].map((index) => (
                <g key={"flower-" + index} transform={"translate(" + (165 + index * 25) + " 101)"}>
                  {Array.from({ length: 5 }, (_, petal) => <ellipse key={petal} cx="0" cy="-6" rx="3.2" ry="6" fill="#E7B7C2" transform={"rotate(" + (petal * 72) + ")"} />)}
                  <circle r="2.5" fill="#D9A83E" />
                </g>
              ))}
              {selectedFinishes.includes("macarons") && [0, 1, 2].map((index) => (
                <g key={"macaron-" + index}>
                  <ellipse cx={164 + index * 22} cy="111" rx="9" ry="5" fill={["#D9A4A7", "#D8C28A", "#B6C7A2"][index]} stroke="#9B7663" strokeWidth="1" />
                  <path d={"M " + (155 + index * 22) + " 111 q 9 4 18 0"} fill="none" stroke="#FFF9F0" strokeWidth="2" />
                </g>
              ))}
              {selectedFinishes.includes("sprinkles") && Array.from({ length: 14 }, (_, index) => {
                const x = 145 + ((index * 31) % 90);
                const y = 119 + ((index * 17) % 18);
                const colors = ["#D77888", "#D9A83E", "#8A6C9E", "#6F9A7A"];
                return <circle key={"sprinkle-" + index} cx={x} cy={y} r="2.5" fill={colors[index % colors.length]} />;
              })}
              {selections.topper === "candles" && [0, 1, 2, 3].map((index) => (
                <g key={"candle-" + index}>
                  <path d={"M " + (165 + index * 17) + " 77 v 20"} stroke="#F4D26C" strokeWidth="4" />
                  <path d={"M " + (165 + index * 17) + " 72 q -5 6 0 9 q 5 -3 0 -9"} fill="#E99B46" />
                </g>
              ))}
              {selections.topper === "happy-birthday" && (
                <g>
                  <path d="M190 68v30" stroke="#A88955" strokeWidth="2" />
                  <rect x="143" y="48" width="94" height="23" rx="5" fill="#F5E3B9" stroke="#B89455" />
                  <text x="190" y="63" textAnchor="middle" fontSize="8" fill="#6B4938" fontFamily="Georgia, serif">Feliz Aniversário</text>
                </g>
              )}
              {selections.topper === "number" && (
                <g>
                  <path d="M190 68v30" stroke="#A88955" strokeWidth="2" />
                  <text x="190" y="65" textAnchor="middle" fontSize="25" fontWeight="700" fill="#D9A83E" stroke="#FFF9F0" strokeWidth="1" paintOrder="stroke">{(selections.topperNumber || "?").slice(0, 2)}</text>
                </g>
              )}
            </g>
          )}
          {shortMessage && (
            <text x="190" y="259" textAnchor="middle" fill="#8A5A44" fontSize={shortMessage.length > 18 ? "8" : "10"} fontFamily="Georgia, serif" fontStyle="italic">
              {shortMessage}{message.trim().length > 25 ? "…" : ""}
            </text>
          )}
        </svg>
        <div className="cake-preview-caption">
          <strong>{layers ? "Bolo de " + layers + " " + (layers === 1 ? "camada" : "camadas") : "Monte seu bolo"}</strong>
          <span>{mass?.label ?? "Escolha a massa"}{coverage ? " · " + coverage.label : ""}</span>
        </div>
      </div>
      <div className="cake-preview-metrics">
        <div><span>Rendimento aproximado</span><strong className="cake-numeric">{servings === null ? "Indisponível" : "~" + servings + " pessoas"}</strong></div>
        <div><span>Preço estimado</span><strong className="cake-numeric">{price === null ? "Pendente de configuração" : formatCurrency(price)}</strong></div>
      </div>
      <button type="button" className="cake-save-image-button" onClick={downloadCakeImage}><Download size={15} /> Salvar imagem do bolo</button>
      <p className="cake-preview-note">Prévia ilustrativa do bolo, com recheio entre as camadas e cobertura nas laterais.</p>
    </aside>
  );
}

function SummaryRow({ label, value, onEdit }: { label: string; value: ReactNode; onEdit: () => void }) {
  return (
    <div className="cake-summary-row">
      <div><span>{label}</span><strong>{value}</strong></div>
      <button type="button" onClick={onEdit} aria-label={`Editar ${label.toLowerCase()}`}>Editar</button>
    </div>
  );
}

function dateToInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function CakeCalendar({
  value,
  onChange,
  month,
  onMonthChange,
  minimumDate,
}: {
  value: string;
  onChange: (value: string) => void;
  month: Date;
  onMonthChange: (value: Date) => void;
  minimumDate: string;
}) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = firstDay.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const minimum = new Date(`${minimumDate}T00:00:00`);
  const minimumMonth = new Date(minimum.getFullYear(), minimum.getMonth(), 1);
  const previousMonth = new Date(month.getFullYear(), month.getMonth() - 1, 1);
  const monthTitle = month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

  return (
    <div className="cake-calendar" aria-label="Calendário para escolher a data do bolo">
      <div className="cake-calendar-header">
        <button type="button" onClick={() => onMonthChange(previousMonth)} disabled={previousMonth < minimumMonth} aria-label="Mês anterior">
          <ChevronLeft size={18} />
        </button>
        <strong>{monthTitle}</strong>
        <button type="button" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Próximo mês">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="cake-calendar-grid cake-calendar-weekdays" aria-hidden="true">
        {weekdays.map((day) => <span key={day}>{day}</span>)}
      </div>
      <div className="cake-calendar-grid cake-calendar-days">
        {Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} aria-hidden="true" />)}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const date = new Date(month.getFullYear(), month.getMonth(), index + 1);
          const dateValue = dateToInputValue(date);
          const disabled = dateValue < minimumDate || date.getDay() === 1;
          const selected = value === dateValue;
          return (
            <button
              key={dateValue}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={date.toLocaleDateString("pt-BR", { dateStyle: "full" })}
              className={`cake-calendar-day${selected ? " is-selected" : ""}`}
              onClick={() => onChange(dateValue)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <p className="cake-calendar-selected">
        {value ? `Data escolhida: ${formatDesiredDate(value)}` : "Selecione uma data disponível"}
      </p>
    </div>
  );
}

export default function CakeConfigurator() {
  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState<CakeSelections>(INITIAL_CAKE_SELECTIONS);
  const [message, setMessage] = useState("");
  const [desiredDate, setDesiredDate] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const [year, month] = minimumDesiredDate().split("-").map(Number);
    return new Date(year, month - 1, 1);
  });
  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">("delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const pricingQuery = trpc.cakeConfigurator.getSettings.useQuery();
  const pricing = getConfirmedCakePricing(pricingQuery.isSuccess, pricingQuery.data);
  const fillingsNeeded = requiredFillingCount(selections.layers);
  const breakdown = useMemo(() => getCakePriceBreakdown(selections, pricing), [selections, pricing]);
  const price = breakdown?.total ?? null;
  const servings = useMemo(() => getServingEstimate(selections.layers, pricing), [selections.layers, pricing]);
  const dateIsValid = isValidDesiredDate(desiredDate);
  const phoneIsValid = isValidBrazilianPhone(contactPhone);
  const deliveryAddressIsValid = deliveryMethod === "pickup" || deliveryAddress.trim().length >= 10;

  const canContinue = pricing !== null && (() => {
    switch (step) {
      case 0: return selections.layers !== null;
      case 1: return selections.mass !== null;
      case 2:
        return (
          <div className="cake-step-content">
            {fillingsNeeded === 0 ? (
              <div className="cake-step-empty"><span aria-hidden="true">✦</span><strong>Bolo de 1 camada não leva recheio.</strong><p>Você pode continuar para escolher a cobertura.</p></div>
            ) : (
              <>
                <p className="cake-step-hint">Escolha o recheio para cada camada. Você pode repetir o mesmo sabor duas vezes ou combinar dois sabores diferentes.</p>
                <p className="cake-selection-count" aria-live="polite">{selections.fillings.length} de {fillingsNeeded} camadas de recheio escolhidas</p>
                <div className="cake-option-grid">
                  {CAKE_CONFIG.fillings.map((option) => {
                    const id = option.id as CakeFillingId;
                    const count = selections.fillings.filter((selected) => selected === id).length;
                    const unitPrice = pricing?.fillingPerLayer[id];
                    const description = !pricing
                      ? option.description
                      : unitPrice == null
                        ? <>{option.description} · preço sob consulta</>
                        : unitPrice === 0
                          ? <>Incluído</>
                          : <>+ <span className="cake-numeric">{formatCurrency(unitPrice)}</span> por camada</>;
                    return (
                      <div className="cake-filling-option" key={option.id}>
                        <OptionCard
                          label={option.label}
                          description={description}
                          color={option.previewColor}
                          selected={count > 0}
                          onClick={() => setSelections((current) => ({
                            ...current,
                            fillings: addFillingSelection(current.fillings, id, fillingsNeeded),
                          }))}
                          badge={count > 0 ? "Selecionado " + count + "x" : undefined}
                        />
                        {count > 0 && (
                          <div className="cake-filling-quantity" aria-label={"Quantidade de " + option.label}>
                            <button type="button" onClick={() => setSelections((current) => ({
                              ...current,
                              fillings: removeFillingSelection(current.fillings, id),
                            }))} aria-label={"Remover uma camada de " + option.label}>−</button>
                            <span className="cake-numeric">{count}x</span>
                            <button type="button" disabled={selections.fillings.length >= fillingsNeeded} onClick={() => setSelections((current) => ({
                              ...current,
                              fillings: addFillingSelection(current.fillings, id, fillingsNeeded),
                            }))} aria-label={"Adicionar uma camada de " + option.label}>+</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        );
      case 3: return selections.coverage !== null;
      case 4:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Escolha como deseja decorar o bolo. Você pode combinar mais de uma opção.</p>
            <div className="cake-option-grid">
              {CAKE_CONFIG.finishes.map((option) => {
                const id = option.id as CakeFinishId;
                const priceOnce = pricing?.finishOnce[id];
                const description = !pricing
                  ? option.description
                  : priceOnce == null
                    ? <>{option.description} · preço sob consulta</>
                    : priceOnce === 0
                      ? <>Incluído</>
                      : <>+ <span className="cake-numeric">{formatCurrency(priceOnce)}</span></>;
                return <OptionCard key={option.id} label={option.label} description={description} color={option.previewColor} selected={selections.finishes.includes(id)} onClick={() => toggleFinish(id)} />;
              })}
            </div>
            <p className="cake-step-footnote">Cada item de decoração é calculado uma vez. Disponibilidade e montagem são confirmadas no orçamento.</p>
          </div>
        );
      case 5:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Escolha o que deseja colocar no topo do bolo.</p>
            <div className="cake-option-grid">
              {CAKE_CONFIG.toppers.map((option) => {
                const id = option.id as CakeTopperId;
                const priceOnce = id === "none" ? 0 : pricing?.topperOnce?.[id];
                const description = !pricing
                  ? option.description
                  : priceOnce == null
                    ? <>{option.description} · preço sob consulta</>
                    : priceOnce === 0
                      ? <>Incluído</>
                      : <>+ <span className="cake-numeric">{formatCurrency(priceOnce)}</span></>;
                return <OptionCard key={option.id} label={option.label} description={description} color={option.previewColor} selected={selections.topper === id} onClick={() => setSelections((current) => ({ ...current, topper: id }))} />;
              })}
            </div>
            {selections.topper === "number" && (
              <label className="cake-form-field" htmlFor="cake-topper-number">
                Número para o topo
                <input id="cake-topper-number" type="number" min={1} max={99} inputMode="numeric" value={selections.topperNumber ?? ""} onChange={(event) => setSelections((current) => ({ ...current, topperNumber: event.target.value.slice(0, 2) }))} className="cake-message-input" placeholder="Ex.: 30" />
              </label>
            )}
          </div>
        );
      case 6:
        return (
          <div className="cake-step-content">
            <label className="cake-message-label">Quando é a festa?</label>
            <CakeCalendar value={desiredDate} onChange={setDesiredDate} month={calendarMonth} onMonthChange={setCalendarMonth} minimumDate={minimumDesiredDate()} />
            <p id="cake-date-help" className="cake-step-footnote">Escolha uma data com pelo menos 3 dias de antecedência. Segundas-feiras não estão disponíveis.</p>
            {desiredDate && !dateIsValid && <p id="cake-date-error" className="cake-date-error" role="alert">Selecione uma data válida, com a antecedência mínima e que não seja segunda-feira.</p>}
          </div>
        );
      case 7:
        return (
          <div className="cake-step-content">
            <label className="cake-message-label" htmlFor="cake-message">Que mensagem gostaria de escrever?</label>
            <textarea id="cake-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={60} rows={3} placeholder="Ex.: Feliz aniversário!" className="cake-message-input" />
            <div className="cake-message-meta"><span>A mensagem aparece na prévia do prato.</span><span className="cake-numeric">{message.length}/60</span></div>
          </div>
        );
      case 8:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Informe como deseja receber o bolo e seus dados de contato.</p>
            <div className="cake-delivery-choice" role="group" aria-label="Forma de recebimento">
              <button type="button" aria-pressed={deliveryMethod === "delivery"} className={deliveryMethod === "delivery" ? "is-selected" : ""} onClick={() => setDeliveryMethod("delivery")}>Entrega</button>
              <button type="button" aria-pressed={deliveryMethod === "pickup"} className={deliveryMethod === "pickup" ? "is-selected" : ""} onClick={() => setDeliveryMethod("pickup")}>Retirada</button>
            </div>
            <label className="cake-form-field" htmlFor="cake-customer-name">
              Seu nome <span className="cake-required-mark">Obrigatório</span>
              <input id="cake-customer-name" type="text" autoComplete="name" maxLength={90} required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Seu nome" className="cake-message-input" />
            </label>
            {deliveryMethod === "delivery" && (
              <label className="cake-form-field" htmlFor="cake-delivery-address">
                Endereço completo de entrega
                <textarea id="cake-delivery-address" value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} rows={3} maxLength={300} required aria-invalid={Boolean(deliveryAddress && !deliveryAddressIsValid)} placeholder="Rua, número, complemento, bairro, cidade e CEP" className="cake-message-input" />
                {!deliveryAddressIsValid && <span className="cake-field-help">Informe o endereço completo (mínimo de 10 caracteres).</span>}
              </label>
            )}
            <label className="cake-form-field" htmlFor="cake-contact-phone">
              Telefone para contato <span className="cake-required-mark">Obrigatório</span>
              <input id="cake-contact-phone" type="tel" inputMode="tel" autoComplete="tel" value={contactPhone} onChange={(event) => setContactPhone(formatBrazilianPhone(event.target.value))} maxLength={16} required aria-invalid={Boolean(contactPhone && !phoneIsValid)} placeholder="(21) 99999-9999" className="cake-message-input" />
              {!phoneIsValid && <span className="cake-field-help">Informe um telefone válido com DDD (10 ou 11 dígitos).</span>}
            </label>
          </div>
        );
      case 9: {
        const layerText = selections.layers === 1 ? "1 camada · sem recheio" : (selections.layers ?? "—") + " camadas";
        const massLabel = CAKE_CONFIG.masses.find((option) => option.id === selections.mass)?.label ?? "massa não selecionada";
        const fillingLabels = CAKE_CONFIG.fillings.map((option) => {
          const count = selections.fillings.filter((id) => id === option.id).length;
          return count ? option.label + (count > 1 ? " (" + count + "x)" : "") : null;
        }).filter(Boolean).join(" · ") || "Nenhum";
        const finishLabels = selections.finishes.map((id) => CAKE_CONFIG.finishes.find((option) => option.id === id)?.label).filter(Boolean).join(", ") || "Nenhum";
        const topperLabel = CAKE_CONFIG.toppers.find((option) => option.id === selections.topper)?.label ?? "—";
        const deposit = price === null ? null : Math.round(price * 50) / 100;
        const quoteMessage = [
          buildCakeQuoteMessage(selections, message, desiredDate, pricing),
          "",
          "Cliente: " + customerName.trim(),
          "Telefone: " + contactPhone,
          "Recebimento: " + (deliveryMethod === "delivery" ? "Entrega" : "Retirada"),
          deliveryMethod === "delivery" ? "Endereço: " + deliveryAddress.trim() : "",
        ].filter(Boolean).join("\n");
        const whatsappUrl = waLink(quoteMessage);
        return (
          <div className="cake-step-content cake-summary-content cake-order-summary">
            <p className="cake-step-hint">Confira os detalhes da sua encomenda antes de continuar.</p>
            <div className="cake-summary-list">
              <SummaryRow label="Bolo" value={layerText + " · " + massLabel} onEdit={() => setStep(0)} />
              <SummaryRow label="Recheio" value={fillingLabels} onEdit={() => setStep(2)} />
              <SummaryRow label="Cobertura" value={coverage?.label ?? "—"} onEdit={() => setStep(3)} />
              <SummaryRow label="Decoração" value={finishLabels} onEdit={() => setStep(4)} />
              <SummaryRow label="Topo" value={topperLabel + (selections.topper === "number" && selections.topperNumber ? " · " + selections.topperNumber : "")} onEdit={() => setStep(5)} />
              <SummaryRow label="Mensagem" value={message.trim() || "Sem mensagem"} onEdit={() => setStep(7)} />
              <SummaryRow label="Festa" value={(servings === null ? "Rendimento a confirmar" : servings + " pessoas") + " · " + formatDesiredDate(desiredDate)} onEdit={() => setStep(6)} />
              <SummaryRow label="Cliente" value={customerName.trim() || "—"} onEdit={() => setStep(8)} />
              <SummaryRow label="Telefone" value={<span className="cake-numeric">{contactPhone || "—"}</span>} onEdit={() => setStep(8)} />
              <SummaryRow label="Recebimento" value={deliveryMethod === "delivery" ? "Entrega" : "Retirada"} onEdit={() => setStep(8)} />
              {deliveryMethod === "delivery" && <SummaryRow label="Endereço" value={deliveryAddress.trim()} onEdit={() => setStep(8)} />}
            </div>
            <div className="cake-summary-estimate">
              <div><span>Total do bolo</span><strong className="cake-numeric">{price === null ? "Pendente de configuração" : formatCurrency(price)}</strong></div>
              <div className="cake-summary-deposit"><span>Sinal de 50% agora</span><strong className="cake-numeric">{deposit === null ? "Indisponível" : formatCurrency(deposit)}</strong></div>
            </div>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="cake-whatsapp-button cake-order-whatsapp"><MessageCircle size={17} /> Encomendar pelo WhatsApp</a>
            <button type="button" className="cake-payment-button" onClick={() => setPaymentNotice(true)} disabled={price === null}>Pagar o sinal <ArrowRight size={17} /></button>
            {paymentNotice && <p className="cake-payment-notice" role="status">A tela de sinal está preparada, mas a cobrança ainda depende da configuração de um provedor de pagamento. Nenhum valor foi cobrado. Para confirmar a encomenda agora, use o WhatsApp.</p>}
            <p className="cake-summary-disclaimer">O sinal corresponde a 50% da estimativa e só será cobrado após a confirmação do orçamento. A taxa de entrega e serviços artísticos especiais serão orçados separadamente.</p>
          </div>
        );
      }
      default: return true;
    }
  })();

  const selectLayerCount = (layers: CakeLayerCount) => {
    setSelections((current) => ({ ...current, layers, fillings: Array.from({ length: requiredFillingCount(layers) }, () => null) }));
  };

  const selectFillingLayer = (layerIndex: number, id: CakeFillingId) => {
    setSelections((current) => {
      const fillings = [...current.fillings];
      fillings[layerIndex] = id;
      return { ...current, fillings };
    });
  };

  const toggleFinish = (id: CakeFinishId) => {
    setSelections((current) => ({
      ...current,
      finishes: current.finishes.includes(id) ? current.finishes.filter((finish) => finish !== id) : [...current.finishes, id],
    }));
  };

  const reset = () => {
    setSelections(INITIAL_CAKE_SELECTIONS);
    setMessage("");
    setDesiredDate("");
    setCalendarMonth((() => {
      const [year, month] = minimumDesiredDate().split("-").map(Number);
      return new Date(year, month - 1, 1);
    })());
    setDeliveryMethod("delivery");
    setDeliveryAddress("");
    setContactPhone("");
    setStep(0);
  };

  const stepContent = (() => {
    switch (step) {
      case 0:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Quantas camadas você gostaria?</p>
            <div className="cake-layer-options">
              {CAKE_CONFIG.layers.map((option) => (
                <button key={option.count} type="button" aria-pressed={selections.layers === option.count} onClick={() => selectLayerCount(option.count)} className={`cake-layer-card${selections.layers === option.count ? " is-selected" : ""}`}>
                  <span className="cake-layer-mini" aria-hidden="true">{Array.from({ length: option.count }, (_, index) => <i key={index} />)}</span>
                  <strong>{option.label}</strong>
                  <span>{option.description}</span>
                  <span>{pricing ? <span className="cake-numeric">{formatCurrency(pricing.basePriceByLayers[option.count])} · ~{pricing.servingsByLayers[option.count]} pessoas</span> : "Preço/rendimento indisponível"}</span>
                </button>
              ))}
            </div>
            <p className="cake-step-footnote">O preço-base inclui massa de baunilha e estrutura/montagem. O rendimento é aproximado e depende do tamanho das fatias.</p>
          </div>
        );
      case 1:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Escolha entre as massas disponíveis no configurador.</p>
            <div className="cake-option-grid">
              {CAKE_CONFIG.masses.map((option) => {
                const price = pricing?.massSurcharge[option.id as CakeMassId];
                const description = !pricing
                  ? option.description
                  : price == null
                    ? <>{option.description} · preço sob consulta</>
                    : price === 0
                      ? <>Incluída no preço-base</>
                      : <>+ <span className="cake-numeric">{formatCurrency(price)}</span> por bolo</>;
                return <OptionCard key={option.id} label={option.label} description={description} color={option.previewColor} selected={selections.mass === option.id} onClick={() => setSelections((current) => ({ ...current, mass: option.id as CakeMassId }))} />;
              })}
            </div>
          </div>
        );
      case 2:
        return (
          <div className="cake-step-content">
            {fillingsNeeded === 0 ? (
              <div className="cake-step-empty"><span aria-hidden="true">✦</span><strong>Bolo de 1 camada não leva recheio.</strong><p>Você pode continuar para escolher a cobertura.</p></div>
            ) : (
              <>
                <p className="cake-step-hint">Escolha até dois sabores, um para cada camada de recheio. Pode repetir o mesmo sabor; o valor é calculado por camada.</p>
                <p className="cake-selection-count" aria-live="polite">{selections.fillings.filter(Boolean).length} de {fillingsNeeded} camadas de recheio escolhidas</p>
                <div className="cake-filling-layers">
                  {Array.from({ length: fillingsNeeded }, (_, layerIndex) => (
                    <div className="cake-filling-layer" key={`filling-layer-${layerIndex}`} role="group" aria-label={`Escolher sabor para a camada de recheio ${layerIndex + 1}`}>
                      <p className="cake-filling-layer-title">Camada de recheio {layerIndex + 1}</p>
                      <div className="cake-option-grid">
                        {CAKE_CONFIG.fillings.map((option) => {
                          const id = option.id as CakeFillingId;
                          const unitPrice = pricing?.fillingPerLayer[id];
                          const description = !pricing
                            ? option.description
                            : unitPrice == null
                              ? <>{option.description} · preço sob consulta</>
                              : unitPrice === 0
                                ? <>Incluído</>
                                : <>+ <span className="cake-numeric">{formatCurrency(unitPrice)}</span> por camada</>;
                          return <OptionCard key={option.id} label={option.label} description={description} color={option.previewColor} selected={selections.fillings[layerIndex] === id} onClick={() => selectFillingLayer(layerIndex, id)} />;
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        );
      case 3:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Escolha uma cobertura simples para o seu bolo.</p>
            <div className="cake-option-grid">
              {CAKE_CONFIG.coverages.map((option) => {
                const perLayer = pricing?.coveragePerLayer[option.id as CakeCoverageId];
                const description = !pricing
                  ? option.description
                  : perLayer == null
                    ? <>{option.description} · preço sob consulta</>
                    : perLayer === 0
                      ? <>Incluída</>
                      : <>+ <span className="cake-numeric">{formatCurrency(perLayer)}</span> por camada</>;
                return <OptionCard key={option.id} label={option.label} description={description} color={option.previewColor} selected={selections.coverage === option.id} onClick={() => setSelections((current) => ({ ...current, coverage: option.id as CakeCoverageId }))} badge="Disponibilidade a confirmar" />;
              })}
            </div>
            <p className="cake-step-footnote">A cobertura deve envolver o topo e as laterais do bolo. A opção Naked mantém as camadas aparentes.</p>
          </div>
        );
      case 4:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Escolha, se quiser, algum acabamento simples.</p>
            <div className="cake-option-grid">
              {CAKE_CONFIG.finishes.map((option) => {
                const priceOnce = pricing?.finishOnce[option.id as CakeFinishId];
                const description = priceOnce == null
                  ? <>{option.description} · preço sob consulta</>
                  : <>{option.description} · <span className="cake-numeric">{formatCurrency(priceOnce)}</span></>;
                return <OptionCard key={option.id} label={option.label} description={description} selected={selections.finishes.includes(option.id as CakeFinishId)} onClick={() => toggleFinish(option.id as CakeFinishId)} badge="Sugestão · confirmar" />;
              })}
            </div>
            <p className="cake-step-footnote">Cada acabamento selecionado é cobrado uma vez. Entrega, decoração artística complexa e personagens modelados exigem orçamento separado.</p>
          </div>
        );
      case 5:
        return (
          <div className="cake-step-content">
            <label className="cake-message-label">Para que dia deseja o bolo?</label>
            <CakeCalendar
              value={desiredDate}
              onChange={setDesiredDate}
              month={calendarMonth}
              onMonthChange={setCalendarMonth}
              minimumDate={minimumDesiredDate()}
            />
            <p id="cake-date-help" className="cake-step-footnote">Escolha uma data com pelo menos 3 dias de antecedência. Segundas-feiras não estão disponíveis.</p>
            {desiredDate && !dateIsValid && <p id="cake-date-error" className="cake-date-error" role="alert">Selecione uma data válida, com a antecedência mínima e que não seja segunda-feira.</p>}
          </div>
        );
      case 6:
        return (
          <div className="cake-step-content">
            <label className="cake-message-label" htmlFor="cake-message">Que mensagem gostaria de escrever?</label>
            <textarea id="cake-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={60} rows={3} placeholder="Ex.: Feliz aniversário!" className="cake-message-input" />
            <div className="cake-message-meta"><span>A mensagem aparece na prévia do prato.</span><span className="cake-numeric">{message.length}/60</span></div>
          </div>
        );
      case 7:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Informe como deseja receber o bolo e um telefone para contato. O telefone é obrigatório.</p>
            <div className="cake-delivery-choice" role="group" aria-label="Forma de recebimento">
              <button type="button" aria-pressed={deliveryMethod === "delivery"} className={deliveryMethod === "delivery" ? "is-selected" : ""} onClick={() => setDeliveryMethod("delivery")}>Entrega</button>
              <button type="button" aria-pressed={deliveryMethod === "pickup"} className={deliveryMethod === "pickup" ? "is-selected" : ""} onClick={() => setDeliveryMethod("pickup")}>Retirada</button>
            </div>
            {deliveryMethod === "delivery" && (
              <label className="cake-form-field" htmlFor="cake-delivery-address">
                Endereço completo de entrega
                <textarea
                  id="cake-delivery-address"
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                  rows={3}
                  maxLength={300}
                  required
                  aria-invalid={Boolean(deliveryAddress && !deliveryAddressIsValid)}
                  placeholder="Rua, número, complemento, bairro, cidade e CEP"
                  className="cake-message-input"
                />
                {!deliveryAddressIsValid && <span className="cake-field-help">Informe rua, número, bairro e cidade (mínimo de 10 caracteres).</span>}
              </label>
            )}
            <label className="cake-form-field" htmlFor="cake-contact-phone">
              Telefone para contato <span className="cake-required-mark">Obrigatório</span>
              <input
                id="cake-contact-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={contactPhone}
                onChange={(event) => setContactPhone(formatBrazilianPhone(event.target.value))}
                maxLength={16}
                required
                aria-invalid={Boolean(contactPhone && !phoneIsValid)}
                placeholder="(21) 99999-9999"
                className="cake-message-input"
              />
              {!phoneIsValid && <span className="cake-field-help">Informe um telefone válido com DDD (10 ou 11 dígitos).</span>}
            </label>
          </div>
        );
      case 8: {
        const layerText = selections.layers === 1 ? "1 camada de massa · sem recheio" : `${selections.layers ?? "—"} camadas de massa · ${fillingsNeeded} camadas de recheio`;
        const fillingLabels = selections.fillings.map((id, index) => `Camada ${index + 1}: ${CAKE_CONFIG.fillings.find((option) => option.id === id)?.label ?? "Não selecionado"}`).join(" · ") || "Nenhum";
        const finishLabels = selections.finishes.map((id) => CAKE_CONFIG.finishes.find((option) => option.id === id)?.label).filter(Boolean).join(", ") || "Nenhum";
        return (
          <div className="cake-step-content cake-summary-content">
            <p className="cake-step-hint">Revise sua ideia. A equipe confirma os detalhes antes de preparar um orçamento.</p>
            <div className="cake-summary-list">
              <SummaryRow label="Camadas" value={layerText} onEdit={() => setStep(0)} />
              <SummaryRow label="Massa" value={CAKE_CONFIG.masses.find((option) => option.id === selections.mass)?.label ?? "—"} onEdit={() => setStep(1)} />
              <SummaryRow label="Recheios por camada" value={fillingLabels} onEdit={() => setStep(2)} />
              <SummaryRow label="Cobertura" value={<>{CAKE_CONFIG.coverages.find((option) => option.id === selections.coverage)?.label ?? "—"}<small> · confirmar disponibilidade</small></>} onEdit={() => setStep(3)} />
              <SummaryRow label="Acabamentos" value={finishLabels} onEdit={() => setStep(4)} />
              <SummaryRow label="Data desejada" value={formatDesiredDate(desiredDate)} onEdit={() => setStep(5)} />
              <SummaryRow label="Mensagem" value={message.trim() || "Sem mensagem"} onEdit={() => setStep(6)} />
              <SummaryRow label="Recebimento" value={deliveryMethod === "delivery" ? "Entrega" : "Retirada"} onEdit={() => setStep(7)} />
              {deliveryMethod === "delivery" && <SummaryRow label="Endereço de entrega" value={deliveryAddress.trim()} onEdit={() => setStep(7)} />}
              <SummaryRow label="Telefone para contato" value={<span className="cake-numeric">{contactPhone}</span>} onEdit={() => setStep(7)} />
            </div>
            <div className="cake-summary-estimate">
              <div><span>Rendimento aproximado</span><strong className="cake-numeric">{servings === null ? "Indisponível" : `~${servings} pessoas`}</strong></div>
              <div><span>Preço-base</span><strong className="cake-numeric">{breakdown ? formatCurrency(breakdown.basePrice) : "Indisponível"}</strong></div>
              <div><span>Total de adicionais</span><strong className="cake-numeric">{breakdown ? formatCurrency(breakdown.extrasTotal) : "Indisponível"}</strong></div>
              <div><span>Valor total estimado</span><strong className="cake-numeric">{breakdown ? formatCurrency(breakdown.total) : "Indisponível"}</strong></div>
            </div>
            <p className="cake-summary-disclaimer">Estimativa inicial. O rendimento depende do tamanho das fatias. A taxa de entrega e serviços artísticos especiais serão orçados separadamente. Nenhum pedido ou pagamento é confirmado nesta etapa.</p>
          </div>
        );
      }
      default:
        return null;
    }
  })();

  return (
    <div className="cake-configurator" aria-label="Configurador de bolo personalizado">
      <CakePreview selections={selections} message={message} price={price} servings={servings} />
      <div className="cake-config-panel">
        <div className="cake-config-topline">
          <span className="cake-config-brand">Chocolícia</span>
          <button type="button" onClick={reset} className="cake-reset-button"><RotateCcw size={14} /> Recomeçar</button>
        </div>
        {pricing === null && (
          <p
            id="cake-pricing-unavailable"
            className="cake-pricing-error"
            role={pricingQuery.isPending ? "status" : "alert"}
          >
            {pricingQuery.isPending
              ? "Carregando os preços comerciais atualizados. As etapas e o orçamento permanecerão bloqueados até a confirmação."
              : pricingQuery.isError
                ? "Não foi possível carregar os preços comerciais do banco. O orçamento está bloqueado; tente novamente mais tarde."
                : "O backend retornou uma configuração de preços inválida. O orçamento está bloqueado até a correção."}
          </p>
        )}
        <div className="cake-progress" role="progressbar" aria-label="Progresso do configurador" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}>
          {steps.map((label, index) => <span key={label} className={`cake-progress-segment${index <= step ? " is-complete" : ""}`} />)}
        </div>
        <div className="cake-step-heading">
          <span className="cake-step-number">Etapa {step + 1} de {steps.length}</span>
          <h4>{steps[step]}</h4>
        </div>
        {stepContent}
        {step < steps.length - 1 ? (
          <div className="cake-step-actions">
            <button type="button" disabled={step === 0} onClick={() => setStep((current) => Math.max(current - 1, 0))} className="cake-back-button" aria-label="Voltar etapa anterior"><ArrowLeft size={18} /></button>
            <button type="button" disabled={!canContinue} onClick={() => setStep((current) => Math.min(current + 1, steps.length - 1))} className="cake-next-button">Continuar <span>· {steps[step + 1]}</span><ArrowRight size={17} /></button>
          </div>
        ) : null}
        <p className="cake-config-footer">O resumo encerra esta etapa. A página de pagamento será implementada posteriormente.</p>
      </div>
      {pricingQuery.isSuccess && pricingQuery.data && <CakePricingAdmin settings={pricingQuery.data} />}
    </div>
  );
}