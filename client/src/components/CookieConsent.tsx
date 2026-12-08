import { useEffect, useState } from "react";

type Consent = { analytics: boolean; marketing: boolean };
type StoredConsent = Consent & { savedAt: string; version: 1 };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

const STORAGE_KEY = "chocolicia-cookie-consent-v1";
const DEFAULT_CONSENT: Consent = { analytics: false, marketing: false };

function loadGoogleAnalytics() {
  if (document.querySelector('script[data-chocolicia-ga4="true"]')) return;
  window.gtag?.("js", new Date());
  window.gtag?.("config", "G-V7SP1DKR6V");
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=G-V7SP1DKR6V";
  script.dataset.chocoliciaGa4 = "true";
  document.head.appendChild(script);
}

function applyConsent(consent: Consent) {
  window.gtag?.("consent", "update", {
    analytics_storage: consent.analytics ? "granted" : "denied",
    ad_storage: consent.marketing ? "granted" : "denied",
    ad_user_data: consent.marketing ? "granted" : "denied",
    ad_personalization: consent.marketing ? "granted" : "denied",
  });
}

function saveConsent(consent: Consent) {
  const stored: StoredConsent = { ...consent, savedAt: new Date().toISOString(), version: 1 };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  applyConsent(consent);
  if (consent.analytics) loadGoogleAnalytics();
}

export default function CookieConsent() {
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [consent, setConsent] = useState<Consent>(DEFAULT_CONSENT);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as Partial<StoredConsent>;
        if (stored.version === 1 && typeof stored.analytics === "boolean" && typeof stored.marketing === "boolean") {
          const saved = { analytics: stored.analytics, marketing: stored.marketing };
          setConsent(saved);
          applyConsent(saved);
          if (saved.analytics) loadGoogleAnalytics();
        } else {
          setVisible(true);
        }
      } else {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
    setReady(true);

    const openSettings = () => {
      setVisible(true);
      setPreferencesOpen(true);
    };
    window.addEventListener("chocolicia:open-cookie-settings", openSettings);
    return () => window.removeEventListener("chocolicia:open-cookie-settings", openSettings);
  }, []);

  function chooseAll() {
    const next = { analytics: true, marketing: true };
    setConsent(next);
    saveConsent(next);
    setVisible(false);
    setPreferencesOpen(false);
  }

  function rejectOptional() {
    const next = DEFAULT_CONSENT;
    setConsent(next);
    saveConsent(next);
    setVisible(false);
    setPreferencesOpen(false);
  }

  function savePreferences() {
    saveConsent(consent);
    setVisible(false);
    setPreferencesOpen(false);
  }

  if (!ready || !visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] px-3 pb-3 sm:px-5 sm:pb-5" role="region" aria-label="Preferências de cookies">
      <section className="mx-auto max-w-4xl rounded-2xl border border-[#D9A83E]/40 bg-[#FFF9F0] p-5 text-[#5A3428] shadow-[0_12px_50px_rgba(58,36,29,0.25)] sm:p-6" aria-labelledby="cookie-title">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8A5A44]">Sua privacidade importa</p>
            <h2 id="cookie-title" className="mt-1 font-display text-2xl">Como usamos cookies</h2>
            <p className="mt-2 text-sm leading-6 text-[#76513F]">
              Usamos cookies necessários para o funcionamento do site. Com sua autorização, também usamos cookies de análise e, se ativados, de publicidade. Você pode aceitar, rejeitar os não necessários ou escolher suas preferências.
              <a className="ml-1 underline underline-offset-2" href="/politicas-e-termos#cookies">Saiba mais</a>.
            </p>
          </div>
          <button type="button" onClick={() => setPreferencesOpen(!preferencesOpen)} className="shrink-0 text-sm font-semibold underline underline-offset-4">
            {preferencesOpen ? "Ocultar preferências" : "Configurar"}
          </button>
        </div>

        {preferencesOpen && (
          <div className="mt-4 grid gap-3 border-t border-[#5A3428]/15 pt-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white/70 p-3">
              <p className="font-semibold text-sm">Necessários</p>
              <p className="mt-1 text-xs leading-5 text-[#76513F]">Essenciais para segurança e funcionamento. Sempre ativos.</p>
              <span className="mt-2 inline-block text-xs font-semibold text-[#47734B]">Sempre ativos</span>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-white/70 p-3">
              <input type="checkbox" checked={consent.analytics} onChange={e => setConsent(v => ({ ...v, analytics: e.target.checked }))} className="mt-1 accent-[#8A5A44]" />
              <span><span className="block text-sm font-semibold">Análise</span><span className="mt-1 block text-xs leading-5 text-[#76513F]">Ajuda a entender o uso do site por meio do Google Analytics.</span></span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-white/70 p-3">
              <input type="checkbox" checked={consent.marketing} onChange={e => setConsent(v => ({ ...v, marketing: e.target.checked }))} className="mt-1 accent-[#8A5A44]" />
              <span><span className="block text-sm font-semibold">Publicidade</span><span className="mt-1 block text-xs leading-5 text-[#76513F]">Permite tecnologias de publicidade, caso venham a ser utilizadas.</span></span>
            </label>
          </div>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <button type="button" onClick={rejectOptional} className="min-h-11 rounded-full border border-[#8A5A44]/40 px-5 text-sm font-semibold hover:bg-[#F3E9DC]">Rejeitar não necessários</button>
          {preferencesOpen && <button type="button" onClick={savePreferences} className="min-h-11 rounded-full border border-[#8A5A44]/40 px-5 text-sm font-semibold hover:bg-[#F3E9DC]">Salvar preferências</button>}
          <button type="button" onClick={chooseAll} className="min-h-11 rounded-full bg-[#D9A83E] px-5 text-sm font-semibold text-[#3A241D] hover:bg-[#E4B957]">Aceitar todos</button>
        </div>
      </section>
    </div>
  );
}
