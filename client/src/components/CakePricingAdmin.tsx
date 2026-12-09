import { useEffect, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { CakePricingSettings } from "@shared/cakeConfigurator";

type FieldProps = { label: string; value: number | null | undefined; onChange: (value: number | null) => void };
function NumericField({ label, value, onChange }: FieldProps) {
  return <label className="cake-pricing-admin-field">{label}<input type="number" min={0} step={0.01} placeholder="Definir valor" value={value ?? ""} onChange={(event) => onChange(event.currentTarget.value === "" ? null : Math.max(0, Number(event.currentTarget.value)))} /></label>;
}

export default function CakePricingAdmin({ settings }: { settings: CakePricingSettings }) {
  const { user, loading } = useAuth();
  const [draft, setDraft] = useState<CakePricingSettings>(settings);
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);
  const utils = trpc.useUtils();
  useEffect(() => setDraft(settings), [settings]);

  const update = trpc.cakeConfigurator.updateSettings.useMutation({
    onSuccess: async (savedSettings) => {
      setDraft(savedSettings);
      utils.cakeConfigurator.getSettings.setData(undefined, savedSettings);
      setNotice({ message: "Tabela de preços atualizada.", error: false });
      await utils.cakeConfigurator.getSettings.invalidate();
    },
    onError: (error) => setNotice({ message: error.message || "Não foi possível salvar os valores.", error: true }),
  });
  if (loading || user?.role !== "admin") return null;

  const setBase = (layer: 1 | 2 | 3, value: number | null) => setDraft((s) => ({ ...s, basePriceByLayers: { ...s.basePriceByLayers, [layer]: value ?? s.basePriceByLayers[layer] } }));
  const setServing = (layer: 1 | 2 | 3, value: number | null) => setDraft((s) => ({ ...s, servingsByLayers: { ...s.servingsByLayers, [layer]: Math.round(value ?? s.servingsByLayers[layer]) } }));
  const setMass = (id: keyof CakePricingSettings["massSurcharge"], value: number | null) => setDraft((s) => ({ ...s, massSurcharge: { ...s.massSurcharge, [id]: value } }));
  const setFilling = (id: keyof CakePricingSettings["fillingPerLayer"], value: number | null) => setDraft((s) => ({ ...s, fillingPerLayer: { ...s.fillingPerLayer, [id]: value } }));
  const setCoverage = (id: keyof CakePricingSettings["coveragePerLayer"], value: number | null) => setDraft((s) => ({ ...s, coveragePerLayer: { ...s.coveragePerLayer, [id]: value } }));
  const setFinish = (id: keyof CakePricingSettings["finishOnce"], value: number | null) => setDraft((s) => ({ ...s, finishOnce: { ...s.finishOnce, [id]: value } }));
  const setTopper = (id: keyof CakePricingSettings["topperOnce"], value: number | null) => setDraft((s) => ({ ...s, topperOnce: { ...s.topperOnce, [id]: value } }));

  return (
    <section className="cake-pricing-admin" aria-label="Configuração administrativa dos preços dos bolos">
      <details>
        <summary>Configuração administrativa de preços e rendimento</summary>
        <div className="cake-pricing-admin-body">
          <p className="cake-pricing-admin-note">Valores comerciais aprovados. A massa amanteigada é a base (R$ 0,00); os adicionais de massa e cobertura são multiplicados pela quantidade de andares. Recheios são cobrados por camada. Decoração e topo são cobrados uma vez por bolo.</p>
          <div className="cake-pricing-admin-group"><h4>Preço-base e rendimento</h4><div className="cake-pricing-admin-grid">
            {([1,2,3] as const).map((n) => <NumericField key={"base"+n} label={n+" andar(es) · preço-base (R$)"} value={draft.basePriceByLayers[n]} onChange={(v) => setBase(n,v)} />)}
            {([1,2,3] as const).map((n) => <NumericField key={"serv"+n} label={n+" andar(es) · rendimento"} value={draft.servingsByLayers[n]} onChange={(v) => setServing(n,v)} />)}
          </div></div>
          <div className="cake-pricing-admin-group"><h4>Massas (R$ adicional por andar)</h4><div className="cake-pricing-admin-grid cake-pricing-admin-grid--two">
            <NumericField label="Massa amanteigada · base" value={draft.massSurcharge.butter} onChange={(v) => setMass("butter",v)} />
            <NumericField label="Baunilha" value={draft.massSurcharge.white} onChange={(v) => setMass("white",v)} />
            <NumericField label="Chocolate" value={draft.massSurcharge.chocolate} onChange={(v) => setMass("chocolate",v)} />
            <NumericField label="Red Velvet" value={draft.massSurcharge["red-velvet"]} onChange={(v) => setMass("red-velvet",v)} />
            <NumericField label="Cenoura" value={draft.massSurcharge.carrot} onChange={(v) => setMass("carrot",v)} />
            <NumericField label="Pão de ló" value={draft.massSurcharge["pao-de-lo"]} onChange={(v) => setMass("pao-de-lo",v)} />
          </div></div>
          <div className="cake-pricing-admin-group"><h4>Recheios (R$ por camada)</h4><div className="cake-pricing-admin-grid cake-pricing-admin-grid--two">
            {([
              ["brigadeiro","Brigadeiro"],["ninho-morango","Ninho com morango"],["doce-de-leite","Doce de leite"],["frutas-vermelhas","Frutas vermelhas"],["beijinho","Beijinho"],["chocolate","Chocolate"],["ninho","Leite Ninho"],["nutella","Nutella®"],["ninho-nutella","Ninho com Nutella®"],["mousse-maracuja","Mousse de maracujá"],
            ] as const).map(([id,label]) => <NumericField key={id} label={label} value={draft.fillingPerLayer[id]} onChange={(v) => setFilling(id,v)} />)}
          </div></div>
          <div className="cake-pricing-admin-group"><h4>Coberturas (R$ por andar)</h4><div className="cake-pricing-admin-grid">
            {([
              ["chantilly","Chantilly"],["chantininho","Chantininho"],["ganache","Ganache"],["american-paste","Pasta americana"],["naked","Naked"],["brigadeiro","Brigadeiro"],["chocolate","Chocolate"],["churros","Cobertura de churros"],
            ] as const).map(([id,label]) => <NumericField key={id} label={label} value={draft.coveragePerLayer[id]} onChange={(v) => setCoverage(id,v)} />)}
          </div></div>
          <div className="cake-pricing-admin-group"><h4>Decoração (R$ por bolo)</h4><div className="cake-pricing-admin-grid">
            {([
              ["strawberries","Morangos"],["edible-flowers","Flores comestíveis"],["raspas-chocolate","Raspas de chocolate"],["suspiros-artesanais","Suspiros artesanais"],["gold-drip","Drip dourado"],["sprinkles","Confeitos"],
            ] as const).map(([id,label]) => <NumericField key={id} label={label} value={draft.finishOnce[id]} onChange={(v) => setFinish(id,v)} />)}
          </div></div>
          <div className="cake-pricing-admin-group"><h4>Topo (R$ por bolo)</h4><div className="cake-pricing-admin-grid">
            {([
              ["candles","Velas"],["happy-birthday","Feliz Aniversário"],["number","Número"],
            ] as const).map(([id,label]) => <NumericField key={id} label={label} value={draft.topperOnce[id]} onChange={(v) => setTopper(id,v)} />)}
            <p className="cake-pricing-admin-note">“Sem topo” custa R$ 0,00.</p>
          </div></div>
          <div className="cake-pricing-admin-actions">
            {notice && <p className={"cake-pricing-admin-status"+(notice.error ? " is-error" : "")} role="status">{notice.message}</p>}
            <button type="button" className="cake-pricing-admin-save" onClick={() => { setNotice(null); update.mutate(draft); }} disabled={update.isPending}>
              {update.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />} Salvar valores
            </button>
          </div>
        </div>
      </details>
    </section>
  );
}
