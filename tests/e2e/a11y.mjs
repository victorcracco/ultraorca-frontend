// Verificação de acessibilidade (axe-core) nas páginas principais.
// Uso: node tests/e2e/a11y.mjs [saida.json]
// Precisa do servidor de desenvolvimento em modo localsb (porta 5173).
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { writeFileSync } from "node:fs";
import { installSupabaseMock, PLANO_PENDENTE, PLANO_PRO, PLANO_PIX_VENCENDO } from "./support/supabase-mock.mjs";

const BASE = process.env.BASE_URL || "http://localhost:5173";
const out = process.argv[2];

const PAGES = [
  { path: "/", loggedIn: false },
  { path: "/comecar", loggedIn: false },
  { path: "/login", loggedIn: false },
  { path: "/register", loggedIn: false },
  { path: "/forgot-password", loggedIn: false },
  { path: "/orcamento/b0000000-0000-4000-8000-000000000007", loggedIn: false },
  { path: "/app" },
  { path: "/app/new-budget" },
  { path: "/app/budgets" },
  { path: "/app/clients" },
  { path: "/app/finance" },
  { path: "/app/subscription" },
  { path: "/app/products" },
  { path: "/app/my-data" },
  { path: "/app/tutorials" },
  { path: "/update-password" },
  { path: "/app/subscription", nome: "/app/subscription (pendente)", mock: { plan: PLANO_PENDENTE } },
  { path: "/app/subscription", nome: "/app/subscription (Pro no cartão)", mock: { plan: PLANO_PRO } },
  { path: "/app/subscription", nome: "/app/subscription (Pro no Pix, renovar)", mock: { plan: PLANO_PIX_VENCENDO } },
  { path: "/app", nome: "/app (aviso do Pix)", mock: { plan: PLANO_PIX_VENCENDO } },
];

const browser = await chromium.launch();
const report = [];
let totalViolations = 0;
try {
  for (const p of PAGES) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", locale: "pt-BR", reducedMotion: "reduce" });
    await context.route(/google\.com|gstatic\.com|viacep\.com\.br/, (r) => r.abort());
    await installSupabaseMock(context, { loggedIn: p.loggedIn !== false, ...p.mock });
    await context.addInitScript(() => { try { localStorage.setItem("tutorial_v1_completed", "true"); } catch { /* */ } });
    const page = await context.newPage();
    await page.goto(`${BASE}${p.path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const violations = result.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes[0]?.target?.join(" ") }));
    totalViolations += violations.length;
    report.push({ path: p.nome || p.path, violations });
    console.log(`${p.nome || p.path}: ${violations.length} regras violadas${violations.length ? " — " + violations.map((v) => `${v.id}(${v.impact},${v.nodes})`).join(", ") : ""}`);
    await context.close();
  }
} finally {
  await browser.close();
}
if (out) writeFileSync(out, JSON.stringify(report, null, 2));
console.log(`Total: ${totalViolations} regras violadas em ${PAGES.length} páginas`);
process.exitCode = totalViolations ? 1 : 0;
