export const COOKIE_CONSENT_STORAGE_KEY = "chocolicia_cookie_consent_v1";
export const COOKIE_CONSENT_SETTINGS_EVENT = "chocolicia:open-cookie-settings";
export const COOKIE_CONSENT_DAYS = 180;
export const GOOGLE_ANALYTICS_ID = "G-V7SP1DKR6V";

const CONSENT_VERSION = 1;
const DAY_MS = 24 * 60 * 60 * 1000;
const ANALYTICS_COOKIE_EXPIRY_SECONDS = COOKIE_CONSENT_DAYS * 24 * 60 * 60;

export type CookieConsent = {
  version: 1;
  analytics: boolean;
  updatedAt: string;
  expiresAt: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __chocoliciaGoogleTagLoading?: boolean;
  }
}

let inMemoryConsent: CookieConsent | null = null;

export function parseStoredCookieConsent(
  raw: string | null,
  now = Date.now(),
): CookieConsent | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;

    const record = value as Record<string, unknown>;
    if (
      record.version !== CONSENT_VERSION
      || typeof record.analytics !== "boolean"
      || typeof record.updatedAt !== "string"
      || typeof record.expiresAt !== "string"
    ) return null;

    const updatedAt = Date.parse(record.updatedAt);
    const expiresAt = Date.parse(record.expiresAt);
    if (
      !Number.isFinite(updatedAt)
      || !Number.isFinite(expiresAt)
      || expiresAt <= now
      || expiresAt <= updatedAt
    ) return null;

    return {
      version: 1,
      analytics: record.analytics,
      updatedAt: record.updatedAt,
      expiresAt: record.expiresAt,
    };
  } catch {
    return null;
  }
}

export function readCookieConsent(): CookieConsent | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    const stored = parseStoredCookieConsent(raw);
    if (stored) {
      inMemoryConsent = stored;
      return stored;
    }

    if (raw) window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY);
    inMemoryConsent = null;
    return null;
  } catch {
    if (inMemoryConsent && Date.parse(inMemoryConsent.expiresAt) > Date.now()) {
      return inMemoryConsent;
    }
    inMemoryConsent = null;
    return null;
  }
}

export function saveCookieConsent(
  analytics: boolean,
  now = new Date(),
): CookieConsent {
  const consent: CookieConsent = {
    version: 1,
    analytics,
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + COOKIE_CONSENT_DAYS * DAY_MS).toISOString(),
  };

  inMemoryConsent = consent;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // Keep the choice in memory for this page if browser storage is unavailable.
    }
  }
  return consent;
}

export function hasAnalyticsConsent(): boolean {
  return readCookieConsent()?.analytics === true;
}

export function openCookieSettings(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(COOKIE_CONSENT_SETTINGS_EVENT));
  }
}

export function clearGoogleAnalyticsCookies(): void {
  if (typeof document === "undefined") return;

  const names = document.cookie
    .split(";")
    .map((part) => part.trim().split("=")[0])
    .filter((name) => name === "_ga" || name === "_gid" || name === "_gat" || name.startsWith("_ga_") || name.startsWith("_gat_"));

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const domain = window.location.hostname === "chocolicia.site" || window.location.hostname.endsWith(".chocolicia.site")
    ? "; Domain=.chocolicia.site"
    : "";

  for (const name of names) {
    document.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax" + secure;
    if (domain) document.cookie = name + "=; Max-Age=0; Path=/" + domain + "; SameSite=Lax" + secure;
  }
}

function ensureGoogleTag(): NonNullable<Window["gtag"]> {
  if (window.gtag) return window.gtag;

  window.dataLayer = window.dataLayer ?? [];
  window.gtag = (...args: unknown[]) => {
    window.dataLayer?.push(args);
  };
  window.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    functionality_storage: "granted",
    security_storage: "granted",
  });
  return window.gtag;
}

export function applyGoogleConsent(consent: CookieConsent | null): void {
  if (typeof window === "undefined") return;

  const analyticsGranted = consent?.analytics === true;
  const gtag = ensureGoogleTag();

  // O site não carrega Google Ads nem AdSense. Os sinais publicitários permanecem negados.
  gtag("consent", "update", {
    analytics_storage: analyticsGranted ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    functionality_storage: "granted",
    security_storage: "granted",
  });

  if (!analyticsGranted) {
    clearGoogleAnalyticsCookies();
    return;
  }

  if (window.__chocoliciaGoogleTagLoading || document.getElementById("chocolicia-google-analytics")) return;

  window.__chocoliciaGoogleTagLoading = true;
  gtag("js", new Date());
  gtag("config", GOOGLE_ANALYTICS_ID, {
    cookie_expires: ANALYTICS_COOKIE_EXPIRY_SECONDS,
  });

  const script = document.createElement("script");
  script.id = "chocolicia-google-analytics";
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + GOOGLE_ANALYTICS_ID;
  script.onerror = () => {
    window.__chocoliciaGoogleTagLoading = false;
    script.remove();
  };
  document.head.appendChild(script);
}
