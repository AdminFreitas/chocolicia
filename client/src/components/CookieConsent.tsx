import { useEffect, useState } from "react";
import { Cookie, ShieldCheck, SlidersHorizontal } from "lucide-react";
import {
  applyGoogleConsent,
  COOKIE_CONSENT_SETTINGS_EVENT,
  readCookieConsent,
  saveCookieConsent,
} from "@/lib/cookieConsent";

type BannerMode = "notice" | "preferences" | null;

const actionClass = "inline-flex min-h-11 items-center justify-center rounded-full border border-[#5A3428]/25 bg-[#FFF9F0] px-4 py-2 text-center text-xs font-semibold text-[#5A3428] transition hover:-translate-y-0.5 hover:border-[#5A3428] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A83E]";
const acceptClass = "inline-flex min-h-11 items-center justify-center rounded-full border border-[#D9A83E] bg-[#D9A83E] px-4 py-2 text-center text-xs font-bold text-[#3A241D] transition hover:-translate-y-0.5 hover:bg-[#E4B957] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5A3428]";

export default function CookieConsent() {
  const [mode, setMode] = useState<BannerMode>(null);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [hasSavedChoice, setHasSavedChoice] = useState(false);

  useEffect(() => {
    const stored = readCookieConsent();
    setAnalyticsEnabled(stored?.analytics ?? false);
    setHasSavedChoice(stored !== null);
    setMode(stored ? null : "notice");
    applyGoogleConsent(stored);

    const openPreferences = () => {
      const current = readCookieConsent();
      setAnalyticsEnabled(current?.analytics ?? false);
      setMode("preferences");
    };

    window.addEventListener(COOKIE_CONSENT_SETTINGS_EVENT, openPreferences);
    return () => window.removeEventListener(COOKIE_CONSENT_SETTINGS_EVENT, openPreferences);
  }, []);

  function saveChoice(allowAnalytics: boolean) {
    const consent = saveCookieConsent(allowAnalytics);
    applyGoogleConsent(consent);
    setAnalyticsEnabled(allowAnalytics);
    setHasSavedChoice(true);
    setMode(null);
  }

  function openPreferences() {
    setAnalyticsEnabled(readCookieConsent()?.analytics ?? false);
    setMode("preferences");
  }

  function returnToNotice() {
    setMode(hasSavedChoice ? null : "notice");
  }

  if (!mode) return null;

  return (
    <aside
      role="region"
      aria-label="Preferências de privacidade e cookies"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[80] mx-auto max-h-[min(88vh,38rem)] max-w-6xl overflow-y-auto rounded-2xl border border-[#D9A83E]/45 bg-[#FFF9F0] p-4 text-[#5A3428] shadow-[0_18px_55px_rgba(58,36,29,0.24)] sm:inset-x-5 sm:bottom-5 sm:p-5 md:p-6"
    >
      {mode === "notice" ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(30rem,1.1fr)] lg:items-center lg:gap-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#A7772B]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold sm:text-2xl">Sua privacidade importa</h2>
            </div>
            <p className="mt-2 text-xs leading-6 text-[#765344] sm:text-sm">
              Usamos recursos necessários para o site funcionar. Com sua autorização, o Google Analytics utiliza cookies para medir visitas e melhorar a experiência. Você pode aceitar, rejeitar ou personalizar essa escolha.
            </p>
            <a
              href="/politicas-e-termos#cookies"
              className="mt-2 inline-flex text-xs font-semibold text-[#765344] underline decoration-[#D9A83E] underline-offset-4 hover:text-[#3A241D]"
            >
              Política de Privacidade e Cookies
            </a>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <button type="button" className={actionClass} onClick={() => saveChoice(false)}>
              Rejeitar opcionais
            </button>
            <button type="button" className={acceptClass} onClick={() => saveChoice(true)}>
              Aceitar todos
            </button>
            <button type="button" className={actionClass} onClick={openPreferences}>
              <SlidersHorizontal className="mr-2 h-4 w-4" aria-hidden="true" />
              Personalizar
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-2">
            <Cookie className="h-5 w-5 text-[#A7772B]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold sm:text-2xl">Configurações de cookies</h2>
          </div>
          <p className="mt-2 max-w-4xl text-xs leading-6 text-[#765344] sm:text-sm">
            Os recursos estritamente necessários ficam ativos para o funcionamento e a segurança do site. Os cookies de análise são opcionais e só serão ativados com sua autorização.
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#D9A83E]/30 bg-white/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">Cookies necessários</h3>
                <span className="rounded-full bg-[#F3E5D0] px-3 py-1 text-[0.68rem] font-semibold text-[#5A3428]">Sempre ativos</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#765344]">
                Usados para funções essenciais, segurança e autenticação da área administrativa. Não são usados para publicidade.
              </p>
            </div>

            <div className="rounded-xl border border-[#D9A83E]/30 bg-white/60 p-4">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="text-sm font-semibold">Medição e estatísticas</span>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(event) => setAnalyticsEnabled(event.currentTarget.checked)}
                  className="h-5 w-5 shrink-0 accent-[#8A5A44] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A83E]"
                />
              </label>
              <p className="mt-2 text-xs leading-5 text-[#765344]">
                Google Analytics 4: ajuda a entender quais páginas e recursos são utilizados. Quando autorizado, pode gravar cookies como <code>_ga</code> e <code>_ga_*</code>.
              </p>
            </div>
          </div>

          <p className="mt-3 text-[0.7rem] leading-5 text-[#8A5A44]">
            No momento, a Chocolícia não utiliza cookies de publicidade do Google Ads ou AdSense.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={acceptClass} onClick={() => saveChoice(analyticsEnabled)}>
              Salvar minhas preferências
            </button>
            <button type="button" className={actionClass} onClick={returnToNotice}>
              Voltar
            </button>
            <a
              href="/politicas-e-termos#cookies"
              className="inline-flex min-h-11 items-center px-3 text-xs font-semibold text-[#765344] underline decoration-[#D9A83E] underline-offset-4"
            >
              Ler política de cookies
            </a>
          </div>
        </div>
      )}
    </aside>
  );
}
