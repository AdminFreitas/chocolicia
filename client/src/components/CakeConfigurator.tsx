import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { CAKE_CONFIG, INITIAL_CAKE_SELECTIONS, buildCakeQuoteMessage, formatDesiredDate, getCakePriceBreakdown, getConfirmedCakePricing, getServingEstimate, isValidDesiredDate, minimumDesiredDate, requiredFillingCount, type CakeCoverageId, type CakeFinishId, type CakeFillingId, type CakeLayerCount, type CakeMassId, type CakeOption, type CakeSelections } from "@/config/cakeConfigurator";
import CakePricingAdmin from "@/components/CakePricingAdmin";
import { trpc } from "@/lib/trpc";
import { waLink } from "@/config/site";
import { trackEvent } from "@/lib/analytics";
import "./CakeConfigurator.css";

const steps = ["Camadas", "Massa", "Recheios", "Cobertura", "Acabamento", "Mensagem", "Data", "Resumo"] as const;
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
  description: string;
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
  const fillingColors = selections.fillings.map((id) => CAKE_CONFIG.fillings.find((option) => option.id === id)?.previewColor ?? "#C38B50");
  const shortMessage = message.trim().slice(0, 25);
  const layerCount = layers ?? 0;

  return (
    <aside className="cake-preview-card" aria-label="Prévia visual do bolo">
      <div className="cake-preview-header">
        <span className="cake-preview-kicker">Prévia ao vivo</span>
        <span className="cake-preview-live"><span /> Atualizada com suas escolhas</span>
      </div>
      <div className="cake-preview-art" aria-hidden="true">
        <div className="cake-preview-glow" />
        <svg className="cake-illustration" viewBox="0 0 380 320" role="img">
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
                const isTop = index === layerCount - 1;
                const fillingColor = fillingColors[Math.min(index, Math.max(fillingColors.length - 1, 0))] ?? "#C89459";
                return (
                  <g key={`layer-${index}`}>
                    <rect x={x} y={y} width={width} height={height} rx="13" fill={cakeColor} stroke="#72503D" strokeOpacity=".27" strokeWidth="2" />
                    <path d={`M ${x + 2} ${y + height - 12} Q 190 ${y + height + 2} ${x + width - 2} ${y + height - 12}`} fill="none" stroke={fillingColor} strokeWidth="7" opacity={index < fillingColors.length ? ".95" : ".2"} />
                    {isTop && (
                      <g>
                        <path d={`M ${x + 4} ${y + 13} Q 190 ${y - 14} ${x + width - 4} ${y + 13} L ${x + width - 4} ${y + 25} Q ${x + width - 15} ${y + 21} ${x + width - 17} ${y + 34} Q ${x + width - 21} ${y + 43} ${x + width - 31} ${y + 34} Q ${x + width - 39} ${y + 28} ${x + width - 48} ${y + 37} Q 190 ${y + 45} ${x + 50} ${y + 34} Q ${x + 40} ${y + 28} ${x + 32} ${y + 36} Q ${x + 20} ${y + 43} ${x + 17} ${y + 31} Q ${x + 15} ${y + 22} ${x + 4} ${y + 27} Z`} fill={icingColor} stroke="#72503D" strokeOpacity=".16" strokeWidth="1" />
                        <ellipse cx="190" cy={y + 12} rx={width / 2 - 3} ry="17" fill={icingColor} stroke="#72503D" strokeOpacity=".2" strokeWidth="1.5" />
                      </g>
                    )}
                  </g>
                );
              })}
              {selections.finishes.includes("sprinkles") && Array.from({ length: 14 }, (_, index) => {
                const x = 145 + ((index * 31) % 90);
                const y = 98 + ((index * 17) % 24);
                const colors = ["#D77888", "#D9A83E", "#8A6C9E", "#6F9A7A"];
                return <circle key={`sprinkle-${index}`} cx={x} cy={y} r="2.5" fill={colors[index % colors.length]} />;
              })}
              {selections.finishes.includes("seasonal-fruit") && [0, 1, 2, 3].map((index) => (
                <g key={`fruit-${index}`}>
                  <circle cx={163 + index * 18} cy={96 - (index % 2) * 7} r="7" fill={index % 2 ? "#A94452" : "#C86869"} stroke="#FFF9F0" strokeWidth="2" />
                  <path d={`M ${163 + index * 18} ${89 - (index % 2) * 7} q 4 -7 8 -5`} fill="none" stroke="#68845C" strokeWidth="2" />
                </g>
              ))}
              {selections.finishes.includes("simple-topper") && (
                <g>
                  <path d="M190 70v24" stroke="#A88955" strokeWidth="2" />
                  <path d="M190 72l22 8-22 8z" fill="#D87888" stroke="#A34F61" strokeWidth="1" />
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
          <strong>{layers ? `Bolo de ${layers} ${layers === 1 ? "camada" : "camadas"}` : "Monte seu bolo"}</strong>
          <span>{mass?.label ?? "Escolha a massa"}{coverage ? ` · ${coverage.label}` : ""}</span>
        </div>
      </div>
      <div className="cake-preview-metrics">
        <div><span>Rendimento aproximado</span><strong>{servings === null ? "Indisponível" : `~${servings} pessoas`}</strong></div>
        <div><span>Preço estimado</span><strong>{price === null ? "Pendente de configuração" : price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong></div>
      </div>
      <p className="cake-preview-note">Prévia ilustrativa. O rendimento depende do tamanho das fatias. Valores de referência sujeitos à confirmação dos custos e da disponibilidade.</p>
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

export default function CakeConfigurator() {
  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState<CakeSelections>(INITIAL_CAKE_SELECTIONS);
  const [message, setMessage] = useState("");
  const [desiredDate, setDesiredDate] = useState("");
  const pricingQuery = trpc.cakeConfigurator.getSettings.useQuery();
  const pricing = getConfirmedCakePricing(pricingQuery.isSuccess, pricingQuery.data);
  const fillingsNeeded = requiredFillingCount(selections.layers);
  const breakdown = useMemo(() => getCakePriceBreakdown(selections, pricing), [selections, pricing]);
  const price = breakdown?.total ?? null;
  const servings = useMemo(() => getServingEstimate(selections.layers, pricing), [selections.layers, pricing]);
  const quoteMessage = useMemo(() => buildCakeQuoteMessage(selections, message, desiredDate, pricing), [selections, message, desiredDate, pricing]);
  const dateIsValid = isValidDesiredDate(desiredDate);

  const canContinue = pricing !== null && (() => {
    switch (step) {
      case 0: return selections.layers !== null;
      case 1: return selections.mass !== null;
      case 2: return selections.fillings.length === fillingsNeeded && selections.fillings.every(Boolean);
      case 3: return selections.coverage !== null;
      case 4: return true;
      case 5: return true;
      case 6: return dateIsValid;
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
                  <span>{pricing ? `${formatCurrency(pricing.basePriceByLayers[option.count])} · ~${pricing.servingsByLayers[option.count]} pessoas` : "Preço/rendimento indisponível"}</span>
                </button>
              ))}
            </div>
            <p className="cake-step-footnote">O preço-base inclui massa branca e estrutura/montagem. O rendimento é aproximado e depende do tamanho das fatias.</p>
          </div>
        );
      case 1:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Escolha entre as massas disponíveis no configurador.</p>
            <div className="cake-option-grid">
              {CAKE_CONFIG.masses.map((option) => (
                <OptionCard key={option.id} label={option.label} description={pricing ? `${option.description} · ${formatCurrency(pricing.massSurcharge[option.id as CakeMassId])} de adicional` : option.description} color={option.previewColor} selected={selections.mass === option.id} onClick={() => setSelections((current) => ({ ...current, mass: option.id as CakeMassId }))} />
              ))}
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
                <p className="cake-step-hint">Escolha um sabor para cada camada de recheio. Pode repetir o mesmo sabor; cada camada escolhida entra uma vez no cálculo.</p>
                <p className="cake-selection-count" aria-live="polite">{selections.fillings.filter(Boolean).length} de {fillingsNeeded} camadas de recheio escolhidas</p>
                <div className="cake-filling-layers">
                  {Array.from({ length: fillingsNeeded }, (_, layerIndex) => (
                    <div className="cake-filling-layer" key={`filling-layer-${layerIndex}`} role="group" aria-label={`Escolher sabor para a camada de recheio ${layerIndex + 1}`}>
                      <p className="cake-filling-layer-title">Camada de recheio {layerIndex + 1}</p>
                      <div className="cake-option-grid">
                        {CAKE_CONFIG.fillings.map((option) => {
                          const id = option.id as CakeFillingId;
                          const unitPrice = pricing?.fillingPerLayer[id];
                          return <OptionCard key={option.id} label={option.label} description={unitPrice === undefined ? option.description : `${option.description} · ${formatCurrency(unitPrice)} por camada`} color={option.previewColor} selected={selections.fillings[layerIndex] === id} onClick={() => selectFillingLayer(layerIndex, id)} />;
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
                return <OptionCard key={option.id} label={option.label} description={perLayer === undefined ? option.description : `${option.description} · ${formatCurrency(perLayer)} por camada`} color={option.previewColor} selected={selections.coverage === option.id} onClick={() => setSelections((current) => ({ ...current, coverage: option.id as CakeCoverageId }))} badge="Disponibilidade a confirmar" />;
              })}
            </div>
            <p className="cake-step-footnote">O adicional é calculado por camada de cobertura conforme o número de camadas do bolo. A disponibilidade será confirmada no orçamento.</p>
          </div>
        );
      case 4:
        return (
          <div className="cake-step-content">
            <p className="cake-step-hint">Escolha, se quiser, algum acabamento simples.</p>
            <div className="cake-option-grid">
              {CAKE_CONFIG.finishes.map((option) => {
                const priceOnce = pricing?.finishOnce[option.id as CakeFinishId];
                return <OptionCard key={option.id} label={option.label} description={priceOnce === undefined ? option.description : `${option.description} · ${formatCurrency(priceOnce)}`} selected={selections.finishes.includes(option.id as CakeFinishId)} onClick={() => toggleFinish(option.id as CakeFinishId)} badge="Sugestão · confirmar" />;
              })}
            </div>
            <p className="cake-step-footnote">Cada acabamento escolhido é cobrado uma vez. Entrega, decoração artística complexa, pasta americana, personagens modelados e outros serviços especiais ficam fora deste cálculo e exigem orçamento separado.</p>
          </div>
        );
      case 5:
        return (
          <div className="cake-step-content">
            <label className="cake-message-label" htmlFor="cake-message">Que mensagem gostaria de escrever?</label>
            <textarea id="cake-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={60} rows={3} placeholder="Ex.: Feliz aniversário!" className="cake-message-input" />
            <div className="cake-message-meta"><span>A mensagem aparece na prévia do prato.</span><span>{message.length}/60</span></div>
          </div>
        );
      case 6:
        return (
          <div className="cake-step-content">
            <label className="cake-message-label" htmlFor="cake-date">Para que dia deseja o bolo?</label>
            <input id="cake-date" type="date" lang="pt-BR" min={minimumDesiredDate()} value={desiredDate} onChange={(event) => setDesiredDate(event.target.value)} aria-invalid={Boolean(desiredDate && !dateIsValid)} aria-describedby="cake-date-help cake-date-error" className="cake-date-input" />
            <p id="cake-date-help" className="cake-step-footnote">Escolha uma data com pelo menos 3 dias de antecedência. As segundas-feiras não estão disponíveis.</p>
            {desiredDate && !dateIsValid && <p id="cake-date-error" className="cake-date-error" role="alert">Selecione uma data válida, com a antecedência mínima e que não seja segunda-feira.</p>}
          </div>
        );
      case 7: {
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
              <SummaryRow label="Mensagem" value={message.trim() || "Sem mensagem"} onEdit={() => setStep(5)} />
              <SummaryRow label="Data desejada" value={formatDesiredDate(desiredDate)} onEdit={() => setStep(6)} />
            </div>
            <div className="cake-summary-estimate">
              <div><span>Rendimento aproximado</span><strong>{servings === null ? "Indisponível" : `~${servings} pessoas`}</strong></div>
              <div><span>Preço-base</span><strong>{breakdown ? formatCurrency(breakdown.basePrice) : "Indisponível"}</strong></div>
              <div><span>Total de adicionais</span><strong>{breakdown ? formatCurrency(breakdown.extrasTotal) : "Indisponível"}</strong></div>
              <div><span>Valor total estimado</span><strong>{breakdown ? formatCurrency(breakdown.total) : "Indisponível"}</strong></div>
            </div>
            <p className="cake-summary-disclaimer">Estimativa de referência inicial; não comprova margem de lucro. O rendimento depende do tamanho das fatias. Entrega, decoração artística complexa, pasta americana, personagens modelados e outros serviços especiais exigem orçamento separado. A mensagem é um pedido de orçamento, sem pagamento ou confirmação automática.</p>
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
        ) : (
          <div className="cake-step-actions cake-final-actions">
            <button type="button" onClick={() => setStep(6)} className="cake-back-button" aria-label="Voltar para a etapa da data"><ArrowLeft size={18} /></button>
            {pricing !== null && price !== null ? (
              <a href={waLink(quoteMessage)} target="_blank" rel="noreferrer" onClick={() => trackEvent("whatsapp_click", { placement: "cake_configurator" })} className="cake-whatsapp-button">SOLICITAR ORÇAMENTO PELO WHATSAPP <ArrowRight size={17} /></a>
            ) : (
              <button type="button" className="cake-whatsapp-button" disabled aria-describedby="cake-pricing-unavailable">
                Valor indisponível
              </button>
            )}
          </div>
        )}
        <p className="cake-config-footer">Sem pagamento nesta etapa · orçamento sujeito à confirmação</p>
      </div>
      {pricingQuery.isSuccess && pricingQuery.data && <CakePricingAdmin settings={pricingQuery.data} />}
    </div>
  );
}