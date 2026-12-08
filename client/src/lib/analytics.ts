/**
 * Eventos de analytics só são enviados depois do consentimento explícito.
 * A tag GA4 é carregada pelo gerenciador de consentimento, não pelo HTML inicial.
 */

import { hasAnalyticsConsent } from "./cookieConsent";

type EventParams = Record<string, string>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackEvent(name: string, params: EventParams = {}): void {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent() || typeof window.gtag !== "function") return;

  window.gtag("event", name, {
    ...params,
    page_location: window.location.href,
  });
}
