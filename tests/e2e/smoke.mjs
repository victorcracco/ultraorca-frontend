// Testes de fumaça dos fluxos que não podem quebrar, com o Supabase simulado.
// Uso: node tests/e2e/smoke.mjs [filtro]   (precisa do servidor: npx vite --mode localsb --port 5173)
import { chromium } from "playwright";
import { installSupabaseMock } from "./support/supabase-mock.mjs";

const BASE = process.env.BASE_URL || "http://localhost:5173";
const filtro = process.argv[2];
const resultados = [];

async function caso(nome, fn, { width = 390, setup, loggedIn = true, tour = false } = {}) {
  if (filtro && !nome.includes(filtro)) return;
  const context = await browser.newContext({
    viewport: { width, height: width < 700 ? 844 : 900 },
    serviceWorkers: "block",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    acceptDownloads: true,
  });
  await context.route(/google\.com|gstatic\.com|viacep\.com\.br/, (r) => r.abort());
  const state = await installSupabaseMock(context, { loggedIn });
  setup?.(state);
  if (!tour) await context.addInitScript(() => localStorage.setItem("tutorial_v1_completed", "true"));
  const page = await context.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  try {
    await fn(page, state, context);
    if (erros.length) throw new Error("erro na página: " + erros[0]);
    resultados.push([nome, "ok"]);
  } catch (e) {
    resultados.push([nome, "FALHOU: " + e.message.split("\n")[0]]);
    await page.screenshot({ path: `tests/e2e/falha-${nome.replace(/\W+/g, "-")}.png` }).catch(() => {});
  } finally {
    await context.close();
  }
}

const esperar = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

const browser = await chromium.launch();
try {
  await caso("novo orçamento: PDF salva antes e link abre a folha", async (page, state) => {
    const antes = state.plan.used_this_month;
    await page.goto(`${BASE}/app/new-budget`, { waitUntil: "networkidle" });
    await page.getByLabel("Nome do cliente").fill("Cliente do Teste");
    await page.getByLabel("WhatsApp do cliente").fill("(14) 91234-5678");
    await page.getByRole("button", { name: "Adicionar item" }).click();
    await page.getByLabel("Descrição do serviço ou produto").fill("Troca de tomada");
    await page.getByLabel("Preço unitário").fill("90");
    esperar(await page.getByText("R$ 90,00").first().isVisible(), "total não atualizou");

    const download = page.waitForEvent("download", { timeout: 20000 });
    await page.getByRole("button", { name: "Gerar PDF" }).click();
    const arquivo = await download;
    esperar(/\.pdf$/i.test(arquivo.suggestedFilename()), "o arquivo baixado não é PDF");
    esperar(state.plan.used_this_month === antes + 1, "o orçamento não foi salvo antes do PDF");

    await page.getByRole("button", { name: "Enviar no WhatsApp" }).click();
    await page.getByRole("dialog", { name: "Link do orçamento pronto" }).waitFor();
    esperar(state.plan.used_this_month === antes + 1, "gerar o link criou um orçamento a mais");
    const pedido = page.waitForEvent("popup");
    await page.getByRole("button", { name: /Abrir conversa com Cliente/ }).click();
    const zap = await pedido;
    esperar(zap.url().includes("5514912345678"), "o WhatsApp não abriu a conversa do cliente: " + zap.url());
  });

  await caso("novo orçamento: 6º grátis mostra o cartão de limite", async (page) => {
    await page.goto(`${BASE}/app/new-budget`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "Limite do plano grátis" }).first().waitFor();
    esperar(await page.getByRole("link", { name: "Assinar o Pro" }).first().isVisible(), "sem o botão Assinar o Pro");
  }, { setup: (s) => { s.plan.used_this_month = s.plan.free_limit; } });

  await caso("novo orçamento: limite também aparece ao salvar o 6º", async (page, state) => {
    await page.goto(`${BASE}/app/new-budget`, { waitUntil: "networkidle" });
    state.plan.used_this_month = state.plan.free_limit; // outro aparelho usou o último
    await page.getByLabel("Nome do cliente").fill("Cliente Seis");
    await page.getByRole("button", { name: "Adicionar item" }).click();
    await page.getByLabel("Descrição do serviço ou produto").fill("Visita");
    await page.getByLabel("Preço unitário").fill("50");
    await page.getByRole("button", { name: "Salvar sem enviar" }).click();
    await page.getByRole("heading", { name: "Limite do plano grátis" }).first().waitFor();
  });

  await caso("novo orçamento: no desktop a ação principal fica na coluna", async (page) => {
    await page.goto(`${BASE}/app/new-budget`, { waitUntil: "networkidle" });
    const botoes = page.getByRole("button", { name: "Enviar no WhatsApp" });
    esperar((await botoes.count()) === 1, "deveria haver um só botão visível de enviar");
  }, { width: 1280 });

  const LINK7 = `${BASE}/orcamento/b0000000-0000-4000-8000-000000000007`;

  await caso("link do cliente: aceitar registra e troca a faixa", async (page, state) => {
    await page.goto(LINK7, { waitUntil: "networkidle" });
    await page.getByText("Aguardando sua resposta").waitFor();
    await page.getByRole("button", { name: "Aceitar orçamento" }).click();
    await page.getByText("Você aceitou este orçamento").waitFor();
    const b = state.budgets.find((x) => x.display_id === 7);
    esperar(b.status === "accepted", "o aceite não chegou ao banco (status " + b.status + ")");
  }, { loggedIn: false });

  await caso("link do cliente: recusar pede confirmação", async (page, state) => {
    await page.goto(LINK7, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Recusar", exact: true }).click();
    await page.getByRole("alertdialog").waitFor();
    await page.getByRole("alertdialog").getByRole("button", { name: "Recusar" }).click();
    await page.getByText("Você recusou este orçamento").waitFor();
    esperar(state.budgets.find((x) => x.display_id === 7).status === "rejected", "a recusa não chegou ao banco");
  }, { loggedIn: false });

  await caso("link do cliente: selo e convite só no plano grátis", async (page, state) => {
    await page.goto(LINK7, { waitUntil: "networkidle" });
    esperar(await page.getByText("Orçamento gerado com").isVisible(), "grátis deveria mostrar o selo");
    state.plan.is_pro = true;
    await page.reload({ waitUntil: "networkidle" });
    await page.getByText("Aguardando sua resposta").waitFor();
    esperar((await page.getByText("Orçamento gerado com").count()) === 0, "Pro não deveria mostrar o selo");
    esperar((await page.getByText("Criar minha conta grátis").count()) === 0, "Pro não deveria mostrar o convite");
  }, { loggedIn: false });

  await caso("orçamentos: registrar pagamento e gerar recibo", async (page, state) => {
    await page.goto(`${BASE}/app/budgets`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Mariana Couto/ }).first().click();
    const folha = page.getByRole("dialog", { name: "Mariana Couto" });
    await folha.getByRole("button", { name: "Registrar pagamento" }).click();
    await folha.getByText("Cartão de débito").click();
    await folha.getByRole("button", { name: "Confirmar pagamento" }).click();
    await folha.getByText("Pago:").waitFor();
    const b = state.budgets.find((x) => x.display_id === 7);
    esperar(b.paid_at && b.payment_method === "Cartão de débito", "pagamento não foi salvo");
    const download = page.waitForEvent("download", { timeout: 20000 });
    await folha.getByRole("button", { name: "Gerar recibo" }).click();
    esperar(/\.pdf$/i.test((await download).suggestedFilename()), "recibo não saiu em PDF");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    esperar(await page.getByText("Pago", { exact: true }).first().isVisible(), "a lista não mostra o selo Pago");
  });

  await caso("orçamentos: modal fica acima da barra de baixo", async (page) => {
    await page.goto(`${BASE}/app/budgets`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /José Antunes/ }).first().click();
    const ok = await page.evaluate(() => {
      const nav = document.querySelector("nav[aria-label=Atalhos]");
      const r = nav.getBoundingClientRect();
      const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !nav.contains(topo);
    });
    esperar(ok, "a barra de baixo aparece por cima do modal");
  });

  await caso("início: o tour aponta para os elementos certos e fica gravado", async (page, state) => {
    await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
    const esperado = ["#welcome-card", "#btn-new-budget", "#stats-cards", "#budget-list"];
    for (let i = 0; i < esperado.length; i++) {
      await page.locator(".driver-popover").waitFor();
      const ativo = await page.evaluate(() => document.querySelector(".driver-active-element")?.id);
      esperar("#" + ativo === esperado[i], `passo ${i + 1} apontou para #${ativo}`);
      esperar(await page.getByText(`${i + 1} de 4`).isVisible(), "contador do tour não está em português");
      await page.locator(".driver-popover-next-btn").click();
    }
    await page.locator(".driver-popover").waitFor({ state: "detached" });
    await page.waitForTimeout(300);
    esperar(state.profile.onboarding_completed === true, "o fim do tour não foi gravado no perfil");
    esperar(await page.evaluate(() => localStorage.getItem("tutorial_v1_completed")) === "true", "o fim do tour não foi gravado no aparelho");
  }, { tour: true, width: 1280, setup: (s) => { s.profile.onboarding_completed = false; } });

  await caso("início: rever o tour pelo atalho grava com o usuário certo", async (page, state) => {
    await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
    state.profile.onboarding_completed = false;
    await page.getByRole("button", { name: "Ver o tour de novo" }).click();
    await page.locator(".driver-popover").waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".driver-popover").waitFor({ state: "detached" });
    await page.waitForTimeout(300);
    esperar(state.profile.onboarding_completed === true, "fechar o tour pelo atalho não gravou no perfil");
  });

  await caso("clientes: excluir pede confirmação por cima da ficha", async (page, state) => {
    await page.goto(`${BASE}/app/clients`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Mariana Couto/ }).click();
    const ficha = page.getByRole("dialog", { name: "Mariana Couto" });
    const zap = await ficha.getByRole("link", { name: /no WhatsApp/ }).getAttribute("href");
    esperar(zap.includes("5514988881111"), "o botão de WhatsApp não usa o número do cliente");
    await ficha.getByRole("button", { name: "Excluir cliente" }).click();
    const alerta = page.getByRole("alertdialog");
    await alerta.waitFor();
    const noTopo = await page.evaluate(() => {
      const a = document.querySelector("[role=alertdialog]");
      const r = a.getBoundingClientRect();
      return a.contains(document.elementFromPoint(r.left + r.width / 2, r.top + 20));
    });
    esperar(noTopo, "a confirmação ficou atrás da ficha do cliente");
    await alerta.getByRole("button", { name: "Excluir" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    esperar(!state.clients.some((c) => c.name === "Mariana Couto"), "o cliente não foi excluído");
  });

  await caso("meu caixa: navegar entre meses e baixar o relatório", async (page) => {
    await page.goto(`${BASE}/app/finance`, { waitUntil: "networkidle" });
    const mes = new Date().toLocaleDateString("pt-BR", { month: "long", timeZone: "America/Sao_Paulo" });
    esperar(await page.getByText(new RegExp(mes, "i")).first().isVisible(), "o mês atual não aparece");
    await page.getByRole("button", { name: "Mês anterior" }).click();
    esperar(await page.getByText("mês atual").count() === 0, "não trocou de mês");
    await page.getByRole("button", { name: "Próximo mês" }).click();
    await page.getByText("mês atual").waitFor();
    const download = page.waitForEvent("download", { timeout: 20000 });
    await page.getByRole("button", { name: "Baixar relatório do mês em PDF" }).click();
    esperar(/\.pdf$/i.test((await download).suggestedFilename()), "o relatório não saiu em PDF");
  });

  await caso("produtos: adicionar e excluir com confirmação", async (page, state) => {
    await page.goto(`${BASE}/app/products`, { waitUntil: "networkidle" });
    const antes = state.products.length;
    await page.getByRole("radio", { name: "Produto" }).check({ force: true });
    await page.getByLabel("Descrição").fill("Lâmpada LED 9W");
    await page.getByLabel("Valor").fill("12.5");
    await page.getByRole("button", { name: "Adicionar" }).click();
    await page.getByText("Lâmpada LED 9W").waitFor();
    const novo = state.products.find((p) => p.name === "Lâmpada LED 9W");
    esperar(novo && novo.type === "product" && Number(novo.price) === 12.5, "o item não foi salvo certo");
    await page.getByRole("button", { name: "Excluir Lâmpada LED 9W" }).click();
    const alerta = page.getByRole("alertdialog");
    await alerta.waitFor();
    esperar(state.products.length === antes + 1, "excluiu sem pedir confirmação");
    await alerta.getByRole("button", { name: "Excluir" }).click();
    await page.getByText("Lâmpada LED 9W").waitFor({ state: "detached" });
    esperar(state.products.length === antes, "o item não foi excluído");
  });

  await caso("dados da empresa: CNPJ errado avisa, salvar grava perfil e aparelho", async (page, state) => {
    await page.goto(`${BASE}/app/my-data`, { waitUntil: "networkidle" });
    await page.getByLabel("Nome da empresa").fill("Silva Elétrica e Hidráulica");
    await page.getByLabel(/CNPJ/).fill("11111111111111");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await page.getByText(/Confira o CNPJ/).waitFor();
    esperar(state.profile.company_name !== "Silva Elétrica e Hidráulica", "salvou mesmo com CNPJ errado");
    await page.getByLabel(/CNPJ/).fill("");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await page.getByText(/Dados salvos/).first().waitFor();
    esperar(state.profile.company_name === "Silva Elétrica e Hidráulica", "o perfil não foi atualizado");
    const local = await page.evaluate(() => [localStorage.getItem("orcasimples_dados_granulares"), localStorage.getItem("orcasimples_dados")]);
    esperar(local.every((v) => v && v.includes("Hidráulica")), "as chaves do aparelho não foram gravadas");
    esperar(await page.getByText("Silva Elétrica e Hidráulica", { exact: true }).count() >= 1, "a prévia não acompanha o nome");
  });

  await caso("entrar: erro explica e senha certa leva ao app", async (page, state) => {
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.getByLabel("E-mail").fill("eletricista.teste@exemplo.test");
    await page.getByLabel("Senha", { exact: true }).fill("errada123");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: "não conferem" }).waitFor();
    state.loggedIn = true;
    await page.getByLabel("Senha", { exact: true }).fill("certa1234");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.waitForURL(/\/app$/);
  }, { loggedIn: false });

  await caso("cadastro: senha precisa de 8 caracteres e 1 número", async (page) => {
    await page.goto(`${BASE}/register`, { waitUntil: "networkidle" });
    let cadastros = 0;
    page.on("request", (r) => { if (r.url().includes("/auth/v1/signup")) cadastros++; });
    await page.getByLabel("Seu nome").fill("João Teste");
    await page.getByLabel("Nome da empresa").fill("Teste Elétrica");
    await page.getByLabel("WhatsApp", { exact: true }).fill("(14) 99999-0000");
    await page.getByLabel("E-mail").fill("novo.teste@exemplo.test");
    await page.getByLabel("Senha", { exact: true }).fill("semnumero");
    await page.getByLabel("Repita a senha").fill("semnumero");
    await page.getByText("Use pelo menos 8 caracteres e 1 número.").waitFor();
    await page.getByRole("button", { name: "Criar minha conta" }).click();
    await page.getByText("A senha precisa ter pelo menos um número.").waitFor();
    esperar(cadastros === 0, "pediu o cadastro com senha fraca");
    await page.getByLabel("Senha", { exact: true }).fill("comnumero1");
    await page.getByLabel("Repita a senha").fill("comnumero1");
    const pedido = page.waitForRequest((r) => r.url().includes("/auth/v1/signup"));
    await page.getByRole("button", { name: "Criar minha conta" }).click();
    const corpo = (await pedido).postDataJSON();
    esperar(corpo.data?.company_name === "Teste Elétrica" && corpo.data?.whatsapp, "os dados da empresa não foram no cadastro");
  }, { loggedIn: false });

  // 18. Landing: título, as duas ações, âncora e Dúvidas abrindo sem JavaScript extra
  await caso("landing: herói, ações e dúvidas", async (page) => {
    await page.goto(`${BASE}/`);
    await page.getByRole("heading", { level: 1, name: "Orçamentos para prestador de serviço" }).waitFor();
    const criar = page.getByRole("main").getByRole("link", { name: "Criar conta grátis" }).first();
    esperar((await criar.getAttribute("href")) === "/register", "o botão principal não leva ao cadastro");
    esperar((await page.getByRole("link", { name: "Entrar" }).getAttribute("href")) === "/login", "Entrar não leva ao login");
    esperar(!(await page.getByText("Suporte", { exact: true }).count()), "o botão flutuante de suporte apareceu na landing");
    await page.getByRole("link", { name: "Ver como funciona" }).click();
    await page.getByRole("heading", { name: "Como o orçamento chega ao cliente" }).waitFor();
    const pergunta = page.getByText("O cliente precisa instalar alguma coisa?");
    await pergunta.click();
    await page.getByText("Não. Ele abre o link que chegou no WhatsApp").waitFor();
    await criar.click();
    await page.waitForURL(/\/register$/);
    await page.getByRole("button", { name: "Criar minha conta" }).waitFor();
  }, { loggedIn: false });

  // 19. Página dos anúncios: uma ação só e sem menu de seções
  await caso("comecar: uma ação só", async (page) => {
    await page.goto(`${BASE}/comecar`);
    await page.getByRole("heading", { level: 1, name: "Orçamento com sua logo, pelo celular" }).waitFor();
    esperar(!(await page.getByRole("navigation", { name: "Seções da página" }).count()), "a página de anúncios mostrou o menu");
    esperar(!(await page.getByRole("link", { name: "Ver como funciona" }).count()), "a página de anúncios tem uma segunda ação no herói");
  }, { loggedIn: false });

  // 20. Endereço que não existe: página 404 com os dois caminhos
  await caso("404: dois caminhos", async (page) => {
    await page.goto(`${BASE}/pagina-que-nao-existe`);
    await page.getByRole("heading", { name: "Página não encontrada" }).waitFor();
    esperar((await page.getByRole("link", { name: "Ir para o site" }).getAttribute("href")) === "/", "o 404 não leva ao site");
  }, { loggedIn: false });
} finally {
  await browser.close();
}

let falhas = 0;
for (const [nome, r] of resultados) {
  if (r !== "ok") falhas++;
  console.log(`${r === "ok" ? "✓" : "✗"} ${nome}${r === "ok" ? "" : " — " + r}`);
}
console.log(`\n${resultados.length - falhas} de ${resultados.length} passaram`);
process.exit(falhas ? 1 : 0);
