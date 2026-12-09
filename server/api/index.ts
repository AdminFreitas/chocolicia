import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createApp } from "../createApp";

let appPromise: ReturnType<typeof createApp> | null = null;
let databaseHostDiagnosticLogged = false;

function logProductionDatabaseHostOnce() {
  if (databaseHostDiagnosticLogged || process.env.VERCEL_ENV !== "production") return;
  databaseHostDiagnosticLogged = true;
  let hostname: string | null = null;
  try {
    const configuredUrl = process.env.DATABASE_URL;
    if (configuredUrl) hostname = new URL(configuredUrl).hostname;
  } catch {
    hostname = null;
  }
  console.info("[DB_HOST_DIAGNOSTIC]", JSON.stringify({
    environment: process.env.VERCEL_ENV,
    databaseUrlHostname: hostname,
  }));
}

async function getApp() {
  if (!appPromise) {
    appPromise = createApp();
  }
  return appPromise;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  logProductionDatabaseHostOnce();
  const app = await getApp();
  return app(req, res);
}
