/**
 * Helper de analytics para eventos de conversão.
 * Só registra eventos quando o visitante autorizou cookies de análise.
 */

type EventParams = Record<string, string>;

declare global {
  interface Window {
    gtag?: (command: "event", name: string, params?: EventParams) => void;
    dataLayer?: unknown[];
  }
}

export function trackEvent(name: string, params: EventParams = {}): void {
  if (typeof window === "undefined") return;
  try {
    const saved = JSON.parse(window.localStorage.getItem("chocolicia-cookie-consent-v1") ?? "null") as { analytics?: boolean } | null;
    if (saved?.analytics !== true) return;
  } catch {
    return;
  }
  if (typeof window.gtag === "function") {
    window.gtag("event", name, { ...params, page_location: window.location.href });
  }
}
