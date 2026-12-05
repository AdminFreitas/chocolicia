import { createHash, timingSafeEqual } from "node:crypto";
import express from "express";

// Chamado pelo Vercel Cron: dispara no horário o workflow de publicação do agente,
// porque o `schedule` do GitHub Actions pode atrasar várias horas.
const REPOSITORIO = "AdminFreitas/agente-chocolicia";
const WORKFLOWS = new Map([
  ["receita", "gerar-receitas.yml"],
  ["dica", "gerar-dicas.yml"],
]);

function bearerValido(header: string, segredo: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(header), hash(`Bearer ${segredo}`));
}

export function createSchedulerRouter() {
  const router = express.Router();

  router.get("/publicar/:tipo", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const segredo = process.env.CRON_SECRET;
    const token = process.env.GITHUB_DISPATCH_TOKEN;
    if (!segredo || !token) {
      console.error("[Cron] CRON_SECRET ou GITHUB_DISPATCH_TOKEN não configurado.");
      res.status(503).json({ error: "O disparo agendado não está configurado." });
      return;
    }
    if (!bearerValido(req.header("authorization") ?? "", segredo)) {
      res.status(401).json({ error: "Não autorizado." });
      return;
    }
    const workflow = WORKFLOWS.get(String(req.params.tipo));
    if (!workflow) {
      res.status(404).json({ error: "Tipo de publicação desconhecido." });
      return;
    }
    try {
      const resposta = await fetch(`https://api.github.com/repos/${REPOSITORIO}/actions/workflows/${workflow}/dispatches`, {
        method: "POST",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "chocolicia-cron",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: JSON.stringify({ ref: "main", inputs: { origem: "agendador" } }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!resposta.ok) {
        console.error(`[Cron] GitHub recusou o disparo de ${workflow}: HTTP ${resposta.status}`);
        res.status(502).json({ error: "O GitHub recusou o disparo.", githubStatus: resposta.status });
        return;
      }
      res.status(202).json({ disparado: workflow });
    } catch (error) {
      console.error("[Cron] falha ao chamar o GitHub:", error);
      res.status(502).json({ error: "Não foi possível contactar o GitHub." });
    }
  });

  return router;
}
