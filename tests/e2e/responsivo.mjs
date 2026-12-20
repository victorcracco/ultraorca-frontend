// Verificação de layout em várias larguras: rolagem para o lado e alvos de toque pequenos.
// Uso: node tests/e2e/responsivo.mjs [larguras=360,390,768,1024,1440]
// Precisa do servidor de desenvolvimento em modo localsb (porta 5173).
import { chromium } from "playwright";
import { installSupabaseMock, PLANO_PENDENTE, PLANO_PRO, PLANO_PIX_VENCENDO } from "./support/supabase-mock.mjs";

const BASE = process.env.BASE_URL || "http://localhost:5173";
const larguras = (process.argv[2] || "360,390,768,1024,1440").split(",").map(Number);

const PAGINAS = [
  { path: "/", loggedIn: false },
  { path: "/comecar", loggedIn: false },
  { path: "/login", loggedIn: false },
  { path: "/register", loggedIn: false },
  { path: "/forgot-password", loggedIn: false },
  { path: "/orcamento/b0000000-0000-4000-8000-000000000007", loggedIn: false },
  { path: "/terms", loggedIn: false },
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
let problemas = 0;
try {
  for (const w of larguras) {
    for (const pg of PAGINAS) {
      const context = await browser.newContext({
        viewport: { width: w, height: w < 700 ? 844 : 900 },
        serviceWorkers: "block",
        locale: "pt-BR",
        timezoneId: "America/Sao_Paulo",
      });
      await context.route(/google\.com|gstatic\.com|viacep\.com\.br/, (r) => r.abort());
      await installSupabaseMock(context, { loggedIn: pg.loggedIn !== false, ...pg.mock });
      await context.addInitScript(() => localStorage.setItem("tutorial_v1_completed", "true"));
      const page = await context.newPage();
      await page.goto(`${BASE}${pg.path}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(400);

      const r = await page.evaluate(() => {
        const largura = document.documentElement.clientWidth;
        const larga = document.documentElement.scrollWidth > largura + 1;
        // o que passa da borda direita (sem contar o que está dentro de algo com overflow escondido)
        const fora = [];
        if (larga) {
          for (const el of document.querySelectorAll("body *")) {
            const b = el.getBoundingClientRect();
            if (b.width && b.right > largura + 1 && getComputedStyle(el).position !== "fixed") {
              fora.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 2).join(".")}`);
              if (fora.length > 3) break;
            }
          }
        }
        // alvos de toque: links e botões fora de texto corrido com menos de 44 px de altura
        const pequenos = [];
        for (const el of document.querySelectorAll("a[href], button, [role=button], input:not([type=hidden]), select, textarea, summary")) {
          const b = el.getBoundingClientRect();
          if (!b.width || !b.height) continue;
          const st = getComputedStyle(el);
          if (st.visibility === "hidden" || el.closest("[aria-hidden=true], .sr-only")) continue;
          if (el.matches("input[type=checkbox], input[type=radio]") && el.classList.contains("sr-only")) continue;
          // link dentro de um parágrafo é texto corrido: a regra de 44 px não vale
          if (el.tagName === "A" && el.closest("p, li > span, td") && st.display === "inline") continue;
          // caixa de marcar dentro de um rótulo grande: o alvo é o rótulo
          const rotulo = el.closest("label");
          if (rotulo && rotulo.getBoundingClientRect().height >= 44 - 0.5) continue;
          if (b.height < 44 - 0.5) {
            const nome = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim().slice(0, 30);
            pequenos.push(`${el.tagName.toLowerCase()} "${nome}" ${Math.round(b.height)}px`);
          }
        }
        return { larga, fora, pequenos: [...new Set(pequenos)].slice(0, 6) };
      });

      const erros = [];
      if (r.larga) erros.push(`rola para o lado: ${r.fora.join(", ")}`);
      if (r.pequenos.length) erros.push(`alvos < 44px: ${r.pequenos.join("; ")}`);
      if (erros.length) {
        problemas++;
        console.log(`✗ ${w}px ${pg.nome || pg.path}\n    ${erros.join("\n    ")}`);
      }
      await context.close();
    }
    console.log(`— ${w}px conferido`);
  }
} finally {
  await browser.close();
}
console.log(problemas ? `\n${problemas} combinações com problema` : "\nNenhum problema de largura ou de alvo de toque");
process.exit(problemas ? 1 : 0);
