import { useEffect, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type {
  CakeCoverageId,
  CakeFinishId,
  CakeFillingId,
  CakeLayerCount,
  CakeMassId,
  CakeTopperId,
  CakePricingSettings,
} from "@shared/cakeConfigurator";

type NumericFieldProps = {
  label: string;
  value: number;
  step?: number;
  min?: number;
  onChange: (value: number) => void;
};

function NumericField({ label, value, step = 0.01, min = 0, onChange }: NumericFieldProps) {
  return (
    <label className="cake-pricing-admin-field">
      {label}
      <input
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={(event) => onChange(Math.max(min, Number(event.currentTarget.value) || 0))}
      />
    </label>
  );
}

type OptionalNumericFieldProps = {
  label: string;
  value: number | null | undefined;
  onChange: (value: number | null) => void;
};

function OptionalNumericField({ label, value, onChange }: OptionalNumericFieldProps) {
  return (
    <label className="cake-pricing-admin-field">
      {label}
      <input
        type="number"
        min={0}
        step={0.01}
        value={value ?? ""}
        placeholder="Definir valor"
        onChange={(event) => {
          const raw = event.currentTarget.value;
          onChange(raw === "" ? null : Math.max(0, Number(raw)));
        }}
      />
    </label>
  );
}

export default function CakePricingAdmin({ settings }: { settings: CakePricingSettings }) {
  const { user, loading } = useAuth();
  const [draft, setDraft] = useState<CakePricingSettings>(settings);
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);
  const utils = trpc.useUtils();

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const update = trpc.cakeConfigurator.updateSettings.useMutation({
    onSuccess: async (savedSettings) => {
      setDraft(savedSettings);
      utils.cakeConfigurator.getSettings.setData(undefined, savedSettings);
      setNotice({ message: "Valores atualizados para todos os visitantes.", error: false });
      await utils.cakeConfigurator.getSettings.invalidate();
    },
    onError: (error) => {
      setNotice({ message: error.message || "Não foi possível salvar os valores.", error: true });
    },
  });

  if (loading || user?.role !== "admin") return null;

  const save = () => {
    setNotice(null);
    update.mutate(draft);
  };

  const setBasePrice = (layer: CakeLayerCount, value: number) =>
    setDraft((current) => ({ ...current, basePriceByLayers: { ...current.basePriceByLayers, [layer]: value } }));
  const setServings = (layer: CakeLayerCount, value: number) =>
    setDraft((current) => ({ ...current, servingsByLayers: { ...current.servingsByLayers, [layer]: Math.round(value) } }));
  const setMass = (mass: CakeMassId, value: number) =>
    setDraft((current) => ({ ...current, massSurcharge: { ...current.massSurcharge, [mass]: value } }));
  const setFilling = (filling: CakeFillingId, value: number) =>
    setDraft((current) => ({ ...current, fillingPerLayer: { ...current.fillingPerLayer, [filling]: value } }));
  const setCoverage = (coverage: CakeCoverageId, value: number) =>
    setDraft((current) => ({ ...current, coveragePerLayer: { ...current.coveragePerLayer, [coverage]: value } }));
  const setFinish = (finish: CakeFinishId, value: number) =>
    setDraft((current) => ({ ...current, finishOnce: { ...current.finishOnce, [finish]: value } }));

  const setOptionalMass = (mass: Exclude<CakeMassId, "white" | "chocolate">, value: number | null) =>
    setDraft((current) => ({ ...current, massSurcharge: { ...current.massSurcharge, [mass]: value } }));
  const setOptionalFilling = (filling: Exclude<CakeFillingId, "brigadeiro" | "beijinho" | "doce-de-leite" | "chocolate">, value: number | null) =>
    setDraft((current) => ({ ...current, fillingPerLayer: { ...current.fillingPerLayer, [filling]: value } }));
  const setOptionalCoverage = (coverage: Exclude<CakeCoverageId, "brigadeiro" | "chantilly" | "chocolate">, value: number | null) =>
    setDraft((current) => ({ ...current, coveragePerLayer: { ...current.coveragePerLayer, [coverage]: value } }));
  const setOptionalFinish = (finish: Exclude<CakeFinishId, "sprinkles">, value: number | null) =>
    setDraft((current) => ({ ...current, finishOnce: { ...current.finishOnce, [finish]: value } }));

  const setOptionalTopper = (topper: Exclude<CakeTopperId, "none">, value: number | null) =>
    setDraft((current) => ({
      ...current,
      topperOnce: {
        candles: current.topperOnce?.candles,
        "happy-birthday": current.topperOnce?.["happy-birthday"],
        number: current.topperOnce?.number,
        [topper]: value,
      },
    }));

  return (
    <section className="cake-pricing-admin" aria-label="Configuração administrativa dos preços dos bolos">
      <details>
        <summary>Configuração administrativa de preços e rendimento</summary>
        <div className="cake-pricing-admin-body">
          <p className="cake-pricing-admin-note">
            Altere os valores abaixo e salve para atualizar o configurador para todos os visitantes.
            Os valores continuam sujeitos à confirmação dos custos e da disponibilidade dos produtos.
            Opções novas sem valor cadastrado aparecem como “preço sob consulta” e não liberam o total
            enquanto o administrador não informar e salvar o preço correspondente.
          </p>

          <div className="cake-pricing-admin-group">
            <h4>Preço-base e rendimento</h4>
            <div className="cake-pricing-admin-grid">
              {([1, 2, 3] as const).map((layer) => (
                <NumericField
                  key={layer}
                  label={`${layer} ${layer === 1 ? "camada" : "camadas"} · preço-base (R$)`}
                  value={draft.basePriceByLayers[layer]}
                  onChange={(value) => setBasePrice(layer, value)}
                />
              ))}
              {([1, 2, 3] as const).map((layer) => (
                <NumericField
                  key={`servings-${layer}`}
                  label={`${layer} ${layer === 1 ? "camada" : "camadas"} · rendimento (pessoas)`}
                  step={1}
                  min={1}
                  value={draft.servingsByLayers[layer]}
                  onChange={(value) => setServings(layer, value)}
                />
              ))}
            </div>
          </div>

          <div className="cake-pricing-admin-group">
            <h4>Adicional de massa (R$ por bolo)</h4>
            <div className="cake-pricing-admin-grid cake-pricing-admin-grid--two">
              <NumericField label="Baunilha" value={draft.massSurcharge.white} onChange={(value) => setMass("white", value)} />
              <NumericField label="Massa de chocolate" value={draft.massSurcharge.chocolate} onChange={(value) => setMass("chocolate", value)} />
              <OptionalNumericField label="Massa amanteigada" value={draft.massSurcharge.butter} onChange={(value) => setOptionalMass("butter", value)} />
              <OptionalNumericField label="Pão de ló" value={draft.massSurcharge["pao-de-lo"]} onChange={(value) => setOptionalMass("pao-de-lo", value)} />
              <OptionalNumericField label="Red Velvet" value={draft.massSurcharge["red-velvet"]} onChange={(value) => setOptionalMass("red-velvet", value)} />
              <OptionalNumericField label="Massa de cenoura" value={draft.massSurcharge.carrot} onChange={(value) => setOptionalMass("carrot", value)} />
            </div>
          </div>

          <div className="cake-pricing-admin-group">
            <h4>Recheios (R$ por camada)</h4>
            <div className="cake-pricing-admin-grid cake-pricing-admin-grid--two">
              <NumericField label="Brigadeiro" value={draft.fillingPerLayer.brigadeiro} onChange={(value) => setFilling("brigadeiro", value)} />
              <NumericField label="Beijinho" value={draft.fillingPerLayer.beijinho} onChange={(value) => setFilling("beijinho", value)} />
              <NumericField label="Doce de leite" value={draft.fillingPerLayer["doce-de-leite"]} onChange={(value) => setFilling("doce-de-leite", value)} />
              <NumericField label="Chocolate" value={draft.fillingPerLayer.chocolate} onChange={(value) => setFilling("chocolate", value)} />
              <OptionalNumericField label="Ninho com morango" value={draft.fillingPerLayer["ninho-morango"]} onChange={(value) => setOptionalFilling("ninho-morango", value)} />
              <OptionalNumericField label="Frutas vermelhas" value={draft.fillingPerLayer["frutas-vermelhas"]} onChange={(value) => setOptionalFilling("frutas-vermelhas", value)} />
              <OptionalNumericField label="Leite Ninho" value={draft.fillingPerLayer.ninho} onChange={(value) => setOptionalFilling("ninho", value)} />
              <OptionalNumericField label="Nutella®" value={draft.fillingPerLayer.nutella} onChange={(value) => setOptionalFilling("nutella", value)} />
              <OptionalNumericField label="Ninho com Nutella®" value={draft.fillingPerLayer["ninho-nutella"]} onChange={(value) => setOptionalFilling("ninho-nutella", value)} />
              <OptionalNumericField label="Mousse de maracujá" value={draft.fillingPerLayer["mousse-maracuja"]} onChange={(value) => setOptionalFilling("mousse-maracuja", value)} />
            </div>
          </div>

          <div className="cake-pricing-admin-group">
            <h4>Coberturas (R$ por camada)</h4>
            <div className="cake-pricing-admin-grid">
              <NumericField label="Brigadeiro" value={draft.coveragePerLayer.brigadeiro} onChange={(value) => setCoverage("brigadeiro", value)} />
              <NumericField label="Chantilly" value={draft.coveragePerLayer.chantilly} onChange={(value) => setCoverage("chantilly", value)} />
              <NumericField label="Chocolate" value={draft.coveragePerLayer.chocolate} onChange={(value) => setCoverage("chocolate", value)} />
              <OptionalNumericField label="Pasta americana" value={draft.coveragePerLayer["american-paste"]} onChange={(value) => setOptionalCoverage("american-paste", value)} />
              <OptionalNumericField label="Churros" value={draft.coveragePerLayer.churros} onChange={(value) => setOptionalCoverage("churros", value)} />
              <OptionalNumericField label="Ganache" value={draft.coveragePerLayer.ganache} onChange={(value) => setOptionalCoverage("ganache", value)} />
              <OptionalNumericField label="Naked" value={draft.coveragePerLayer.naked} onChange={(value) => setOptionalCoverage("naked", value)} />
            </div>
          </div>

          <div className="cake-pricing-admin-group">
            <h4>Acabamentos (R$ cobrados uma vez)</h4>
            <div className="cake-pricing-admin-grid">
              <NumericField label="Confeitos" value={draft.finishOnce.sprinkles} onChange={(value) => setFinish("sprinkles", value)} />
              <OptionalNumericField label="Morangos" value={draft.finishOnce.strawberries} onChange={(value) => setOptionalFinish("strawberries", value)} />
              <OptionalNumericField label="Flores comestíveis" value={draft.finishOnce["edible-flowers"]} onChange={(value) => setOptionalFinish("edible-flowers", value)} />
              <OptionalNumericField label="Macarons" value={draft.finishOnce.macarons} onChange={(value) => setOptionalFinish("macarons", value)} />
              <OptionalNumericField label="Drip dourado" value={draft.finishOnce["gold-drip"]} onChange={(value) => setOptionalFinish("gold-drip", value)} />
            </div>
          </div>

          <div className="cake-pricing-admin-group">
            <h4>Topo (R$ cobrados uma vez)</h4>
            <div className="cake-pricing-admin-grid">
              <OptionalNumericField label="Velas" value={draft.topperOnce?.candles} onChange={(value) => setOptionalTopper("candles", value)} />
              <OptionalNumericField label="Feliz Aniversário" value={draft.topperOnce?.["happy-birthday"]} onChange={(value) => setOptionalTopper("happy-birthday", value)} />
              <OptionalNumericField label="Número" value={draft.topperOnce?.number} onChange={(value) => setOptionalTopper("number", value)} />
              <p className="cake-pricing-admin-note">“Sem topo” não gera adicional.</p>
            </div>
          </div>

          <div className="cake-pricing-admin-actions">
            {notice && (
              <p className={`cake-pricing-admin-status${notice.error ? " is-error" : ""}`} role="status">
                {notice.message}
              </p>
            )}
            <button type="button" className="cake-pricing-admin-save" onClick={save} disabled={update.isPending}>
              {update.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
              Salvar valores
            </button>
          </div>
        </div>
      </details>
    </section>
  );
}
