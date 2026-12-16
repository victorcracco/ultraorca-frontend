// Tira capturas de todas as rotas em 3 larguras, com o Supabase simulado.
// Uso: node tests/e2e/screenshots.mjs <antes|depois> [filtro]
// Precisa do servidor de desenvolvimento em modo localsb (porta 5173):
//   npx vite --mode localsb --port 5173 --strictPort
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { installSupabaseMock } from "./support/supabase-mock.mjs";

const BASE = process.env.BASE_URL || "http://localhost:5173";
const label = process.argv[2] || "antes";
const filter = process.argv[3];
const outDir = resolve("docs/redesign/capturas", label);
mkdirSync(outDir, { recursive: true });

const WIDTHS = [
  { w: 390, h: 844 },
  { w: 768, h: 1024 },
  { w: 1280, h: 800 },
];

const B7 = "b0000000-0000-4000-8000-000000000007";
const B6 = "b0000000-0000-4000-8000-000000000006";

// Abre o detalhe do primeiro orçamento da lista (o botão muda de nome entre larguras).
async function openFirstBudget(page) {
  const candidates = [
    page.getByRole("button", { name: /ver detalhes|abrir orçamento/i }).first(),
    page.locator("button[title='Ver detalhes']:visible").first(),
    page.locator("button:visible", { hasText: /^\s*Ver\s*$/ }).first(),
    // depois do redesenho: a linha inteira (celular) ou o nome do cliente (tabela) abre a folha
    page.locator("main li button:visible, main tbody td button:visible").first(),
  ];
  for (const c of candidates) {
    if (await c.count() && await c.isVisible().catch(() => false)) { await c.click(); return; }
  }
}

const SCENARIOS = [
  { name: "landing", path: "/", loggedIn: false },
  { name: "comecar", path: "/comecar", loggedIn: false },
  { name: "login", path: "/login", loggedIn: false },
  { name: "cadastro", path: "/register", loggedIn: false },
  { name: "esqueci-senha", path: "/forgot-password", loggedIn: false },
  { name: "nova-senha", path: "/update-password" },
  { name: "termos", path: "/terms", loggedIn: false },
  { name: "privacidade", path: "/privacy", loggedIn: false },
  { name: "404", path: "/pagina-que-nao-existe", loggedIn: false },
  { name: "orcamento-publico", path: `/orcamento/${B7}`, loggedIn: false },
  { name: "orcamento-publico-aceito", path: `/orcamento/${B6}`, loggedIn: false },
  { name: "app-inicio", path: "/app" },
  { name: "app-inicio-tour", path: "/app", tour: true, overrides: (s) => { s.profile.onboarding_completed = false; } },
  { name: "app-orcamentos", path: "/app/budgets" },
  { name: "app-orcamento-detalhe", path: "/app/budgets", action: openFirstBudget },
  { name: "app-novo-orcamento", path: "/app/new-budget" },
  { name: "app-novo-orcamento-limite", path: "/app/new-budget", overrides: (s) => { s.plan.used_this_month = 5; } },
  { name: "app-produtos", path: "/app/products" },
  { name: "app-clientes", path: "/app/clients" },
  { name: "app-caixa", path: "/app/finance" },
  { name: "app-empresa", path: "/app/my-data" },
  { name: "app-plano", path: "/app/subscription" },
  { name: "app-tutoriais", path: "/app/tutorials" },
  { name: "app-admin", path: "/app/admin", overrides: (s) => { s.profile.is_admin = true; } },
];

const browser = await chromium.launch();
let count = 0;
try {
  for (const sc of SCENARIOS) {
    if (filter && !sc.name.includes(filter)) continue;
    for (const { w, h } of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: 1,
        serviceWorkers: "block",
        locale: "pt-BR",
        timezoneId: "America/Sao_Paulo",
        reducedMotion: "reduce",
      });
      // reCAPTCHA e outros serviços externos ficam de fora das capturas.
      await context.route(/google\.com|gstatic\.com|viacep\.com\.br/, (r) => r.abort());
      const state = await installSupabaseMock(context, { loggedIn: sc.loggedIn !== false });
      sc.overrides?.(state);
      if (!sc.tour) {
        await context.addInitScript(() => { try { localStorage.setItem("tutorial_v1_completed", "true"); } catch { /* */ } });
      }
      const page = await context.newPage();
      await page.goto(`${BASE}${sc.path}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(sc.tour ? 1500 : 600);
      if (sc.action) { await sc.action(page); await page.waitForTimeout(500); }
      const file = resolve(outDir, `${sc.name}-${w}.jpg`);
      await page.screenshot({ path: file, fullPage: !sc.tour && !sc.action, type: "jpeg", quality: 60 });
      count++;
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(`${count} capturas em ${outDir}`);
