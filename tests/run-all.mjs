// Roda a bateria completa: lint, API de pagamento, build com prerender e os testes
// no navegador (fluxos, acessibilidade e larguras), com o Supabase simulado.
// Uso: npm test            (tudo)
//      npm run test:rapido  (sem o build)
//      npm run test:api     (só a API de pagamento, sem navegador)
//
// Sobe o próprio servidor de teste numa porta separada e o desliga no fim.
// O app aponta para o Supabase simulado (127.0.0.1:54321): nada vai para o banco de verdade.
import { spawn } from "node:child_process";
import { setTimeout as esperar } from "node:timers/promises";

const PORTA = Number(process.env.TEST_PORT || 5199);
const BASE = `http://localhost:${PORTA}`;
const rapido = process.argv.includes("--rapido");
const node = process.execPath;

// Variáveis do processo valem mais que os arquivos .env: o app de teste nunca vê o Supabase real.
const ambienteTeste = {
  ...process.env,
  VITE_SUPABASE_URL: "http://127.0.0.1:54321",
  VITE_SUPABASE_ANON_KEY: "chave-anon-de-teste",
  // Sem reCAPTCHA no teste, como no .env.localsb.local: o Google fica bloqueado.
  VITE_RECAPTCHA_SITE_KEY: "",
  BASE_URL: BASE,
};

function rodar(nome, args, env = process.env, shell = false) {
  return new Promise((resolve) => {
    const inicio = Date.now();
    console.log(`\n━━ ${nome}`);
    const filho = shell
      ? spawn(args.join(" "), { stdio: "inherit", env, shell: true })
      : spawn(args[0], args.slice(1), { stdio: "inherit", env });
    filho.on("exit", (codigo) => resolve({ nome, ok: codigo === 0, segundos: Math.round((Date.now() - inicio) / 1000) }));
    filho.on("error", (e) => {
      console.error(e.message);
      resolve({ nome, ok: false, segundos: 0 });
    });
  });
}

async function servidorNoAr() {
  try {
    return (await fetch(BASE)).ok;
  } catch {
    return false;
  }
}

const etapas = [];
etapas.push(await rodar("Lint", [node, "node_modules/eslint/bin/eslint.js", "."]));
etapas.push(await rodar("API de pagamento (checkout, webhook, cancelamento)", [node, "--test", "tests/api/pagamento.test.mjs"]));
if (!rapido) etapas.push(await rodar("Build e prerender", ["npm", "run", "build"], process.env, true));

if (await servidorNoAr()) {
  console.error(`\nA porta ${PORTA} já está em uso. Feche o que está nela ou use TEST_PORT=outra.`);
  process.exit(1);
}
console.log(`\n━━ Servidor de teste em ${BASE}`);
const servidor = spawn(node, ["node_modules/vite/bin/vite.js", "--mode", "localsb", "--port", String(PORTA), "--strictPort"], {
  env: ambienteTeste,
  stdio: ["ignore", "ignore", "inherit"],
});
let pronto = false;
for (let i = 0; i < 60 && !pronto; i++) {
  await esperar(500);
  pronto = await servidorNoAr();
}

try {
  if (!pronto) {
    etapas.push({ nome: "Servidor de teste", ok: false, segundos: 30 });
  } else {
    etapas.push(await rodar("Fluxos no navegador (smoke)", [node, "tests/e2e/smoke.mjs"], ambienteTeste));
    etapas.push(await rodar("Acessibilidade (axe)", [node, "tests/e2e/a11y.mjs"], ambienteTeste));
    etapas.push(await rodar("Larguras e alvos de toque", [node, "tests/e2e/responsivo.mjs"], ambienteTeste));
  }
} finally {
  servidor.kill();
}

console.log("\n━━ Resumo");
for (const e of etapas) console.log(`${e.ok ? "✓" : "✗"} ${e.nome} (${e.segundos}s)`);
const falhas = etapas.filter((e) => !e.ok).length;
console.log(falhas ? `\n${falhas} de ${etapas.length} etapas falharam` : `\nTodas as ${etapas.length} etapas passaram`);
process.exit(falhas ? 1 : 0);
