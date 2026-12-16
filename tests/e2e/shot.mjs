// Captura rápida de uma rota com o Supabase simulado, para conferir o redesign.
// Uso: node tests/e2e/shot.mjs <rota> <pasta-de-saída> [larguras=390,1280] [--full] [--tour] [--click=<texto>]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { installSupabaseMock } from "./support/supabase-mock.mjs";

const [rotaArg = "app", saida = ".impeccable/review", larguras = "390,1280", ...flags] = process.argv.slice(2);
const rota = "/" + rotaArg.replace(/^\/+/, ""); // sem barra inicial: o Git Bash troca "/app" por um caminho do Windows
const full = flags.includes("--full");
const tour = flags.includes("--tour");
const clique = flags.find((f) => f.startsWith("--click="))?.slice(8);
const BASE = process.env.BASE_URL || "http://localhost:5173";
mkdirSync(saida, { recursive: true });

const browser = await chromium.launch();
try {
  for (const w of larguras.split(",").map(Number)) {
    const context = await browser.newContext({
      viewport: { width: w, height: w < 700 ? 844 : 900 },
      serviceWorkers: "block",
      locale: "pt-BR",
      timezoneId: "America/Sao_Paulo",
    });
    await context.route(/google\.com|gstatic\.com|viacep\.com\.br/, (r) => r.abort());
    const state = await installSupabaseMock(context, { loggedIn: true });
    if (tour) state.profile.onboarding_completed = false;
    if (flags.includes("--limite")) state.plan.used_this_month = state.plan.free_limit; // plano grátis no limite
    if (flags.includes("--pro")) state.plan.is_pro = true;
    if (flags.includes("--admin")) state.profile.is_admin = true;
    if (!tour) await context.addInitScript(() => localStorage.setItem("tutorial_v1_completed", "true"));
    const page = await context.newPage();
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
    await page.goto(`${BASE}${rota}`, { waitUntil: "networkidle" });
    const espera = Number(flags.find((x) => x.startsWith("--wait="))?.slice(7) || 0);
    await page.waitForTimeout(espera || (tour ? 1500 : 500));
    // --click=@Nome clica no botão com esse nome acessível; --click=texto clica no texto
    if (clique) {
      for (const alvo of clique.split("|")) {
        const loc = alvo.startsWith("@") ? page.getByRole("button", { name: alvo.slice(1) }) : page.getByText(alvo, { exact: false });
        await loc.first().click();
        await page.waitForTimeout(450);
      }
    }
    // --down=N rola N pixels depois dos cliques (para ver o que abriu mais abaixo)
    const desce = Number(flags.find((x) => x.startsWith("--down="))?.slice(7) || 0);
    if (desce) { await page.mouse.wheel(0, desce); await page.waitForTimeout(400); }
    const sufixo = clique ? "-" + clique.replace(/[^a-z0-9]+/gi, "").slice(0, 16) : tour ? "-tour" : "";
    const nome = `${rota.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "raiz"}${sufixo}-${w}.png`;
    await page.screenshot({ path: resolve(saida, nome), fullPage: full });
    console.log(nome, erros.length ? `ERROS: ${erros.slice(0, 3).join(" | ")}` : "ok");
    await context.close();
  }
} finally {
  await browser.close();
}
