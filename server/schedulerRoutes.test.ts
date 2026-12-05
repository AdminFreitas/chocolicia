import express from "express";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSchedulerRouter } from "./schedulerRoutes";

const fetchReal = globalThis.fetch;

async function chamar(caminho: string, authorization?: string) {
  const app = express();
  app.use("/api/cron", createSchedulerRouter());
  const server = app.listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    return await fetchReal(`http://127.0.0.1:${port}/api/cron${caminho}`, {
      headers: authorization ? { authorization } : {},
    });
  } finally {
    server.close();
  }
}

describe("disparo agendado", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function configurar(status = 204) {
    vi.stubEnv("CRON_SECRET", "segredo");
    vi.stubEnv("GITHUB_DISPATCH_TOKEN", "token");
    const github = vi.fn().mockResolvedValue(new Response(null, { status }));
    vi.stubGlobal("fetch", github);
    return github;
  }

  it("recusa chamadas sem o segredo", async () => {
    const github = configurar();
    expect((await chamar("/publicar/receita")).status).toBe(401);
    expect(github).not.toHaveBeenCalled();
  });

  it("dispara o workflow marcado como agendador", async () => {
    const github = configurar();
    expect((await chamar("/publicar/dica", "Bearer segredo")).status).toBe(202);
    expect(github.mock.calls[0][0]).toContain("/gerar-dicas.yml/dispatches");
    expect(JSON.parse(github.mock.calls[0][1].body)).toEqual({ ref: "main", inputs: { origem: "agendador" } });
  });

  it("informa quando o GitHub recusa", async () => {
    configurar(403);
    expect((await chamar("/publicar/receita", "Bearer segredo")).status).toBe(502);
  });

  it("responde 503 sem configuração", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await chamar("/publicar/receita", "Bearer segredo")).status).toBe(503);
  });
});
