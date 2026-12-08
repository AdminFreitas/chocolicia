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

  return (
    <section className="cake-pricing-admin" aria-label="Configuração administrativa dos preços dos bolos">
      <details>
        <summary>Configuração administrativa de preços e rendimento</summary>
        <div className="cake-pricing-admin-body">
          <p className="cake-pricing-admin-note">
            Altere os valores abaixo e salve para atualizar o configurador para todos os visitantes.
            Os valores continuam sujeitos à confirmação dos custos e da disponibilidade dos produtos.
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
              <NumericField label="Massa branca" value={draft.massSurcharge.white} onChange={(value) => setMass("white", value)} />
              <NumericField label="Massa de chocolate" value={draft.massSurcharge.chocolate} onChange={(value) => setMass("chocolate", value)} />
            </div>
          </div>

          <div className="cake-pricing-admin-group">
            <h4>Recheios (R$ por camada)</h4>
            <div className="cake-pricing-admin-grid cake-pricing-admin-grid--two">
              <NumericField label="Brigadeiro" value={draft.fillingPerLayer.brigadeiro} onChange={(value) => setFilling("brigadeiro", value)} />
              <NumericField label="Beijinho" value={draft.fillingPerLayer.beijinho} onChange={(value) => setFilling("beijinho", value)} />
              <NumericField label="Doce de leite" value={draft.fillingPerLayer["doce-de-leite"]} onChange={(value) => setFilling("doce-de-leite", value)} />
              <NumericField label="Chocolate" value={draft.fillingPerLayer.chocolate} onChange={(value) => setFilling("chocolate", value)} />
            </div>
          </div>

          <div className="cake-pricing-admin-group">
            <h4>Coberturas (R$ por camada)</h4>
            <div className="cake-pricing-admin-grid">
              <NumericField label="Brigadeiro" value={draft.coveragePerLayer.brigadeiro} onChange={(value) => setCoverage("brigadeiro", value)} />
              <NumericField label="Chantilly" value={draft.coveragePerLayer.chantilly} onChange={(value) => setCoverage("chantilly", value)} />
              <NumericField label="Chocolate" value={draft.coveragePerLayer.chocolate} onChange={(value) => setCoverage("chocolate", value)} />
            </div>
          </div>

          <div className="cake-pricing-admin-group">
            <h4>Acabamentos (R$ cobrados uma vez)</h4>
            <div className="cake-pricing-admin-grid">
              <NumericField label="Confeitos simples" value={draft.finishOnce.sprinkles} onChange={(value) => setFinish("sprinkles", value)} />
              <NumericField label="Frutas da estação" value={draft.finishOnce["seasonal-fruit"]} onChange={(value) => setFinish("seasonal-fruit", value)} />
              <NumericField label="Enfeite simples no topo" value={draft.finishOnce["simple-topper"]} onChange={(value) => setFinish("simple-topper", value)} />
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
