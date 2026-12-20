// Testes de fumaça dos fluxos que não podem quebrar, com o Supabase simulado.
// Uso: node tests/e2e/smoke.mjs [filtro]   (precisa do servidor: npx vite --mode localsb --port 5173)
import { chromium } from "playwright";
import { installSupabaseMock, installRealtimeMock, PLANO_PENDENTE, PLANO_PRO, PLANO_PIX, PLANO_PIX_VENCENDO, USER_ID } from "./support/supabase-mock.mjs";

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

  // ---------- Assinatura do Pro (a API de cobrança é simulada aqui; o Mercado Pago nunca é chamado) ----------
  const responderJson = (route, status, corpo) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(corpo) });
  // PNG de 1x1 só para o QR de teste carregar.
  const PNG_TESTE = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
  const pixFalso = (amount, method) => ({
    method, paymentId: "2001", amount,
    qrCode: "00020126580014br.gov.bcb.pix-codigo-de-teste",
    qrCodeBase64: PNG_TESTE,
    ticketUrl: "https://www.mercadopago.com.br/payments/2001/ticket",
    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
  });
  const dataBr = (dias) => new Date(Date.now() + dias * 864e5).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  // 21. Cartão: manda o e-mail da conta do Mercado Pago com o token e abre o checkout de lá
  await caso("assinatura: cartão abre o Mercado Pago com o e-mail da conta", async (page, state, context) => {
    let pedido = null;
    await context.route("**/api/checkout-mercadopago", (r) => {
      pedido = { corpo: r.request().postDataJSON(), auth: r.request().headers().authorization || "" };
      state.plan.status = "pending";
      return responderJson(r, 200, { method: "card", checkoutUrl: "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=teste" });
    });
    await context.route("https://www.mercadopago.com.br/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>Checkout de teste</title><h1>Checkout de teste</h1>" }));
    await page.goto(`${BASE}/app/subscription`);
    const email = page.getByLabel("E-mail da sua conta do Mercado Pago");
    esperar((await email.inputValue()) === "eletricista.teste@exemplo.test", "o e-mail não veio preenchido com o da conta");
    await email.fill("conta.mp@exemplo.test");
    await page.getByRole("button", { name: "Continuar no Mercado Pago" }).click();
    await page.waitForURL("https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=teste");
    esperar(pedido?.corpo.method === "card", `forma enviada: ${pedido?.corpo.method}`);
    esperar(pedido.corpo.email === "conta.mp@exemplo.test", "o e-mail digitado não foi enviado");
    esperar(/^Bearer \S+\.\S+\.\S+$/.test(pedido.auth), "a cobrança foi pedida sem o token do usuário");
  });

  // 22. Pix: QR Code, copia e cola, e o Pro aparece sozinho quando o webhook confirma
  await caso("assinatura: Pix mostra o QR e libera o Pro sozinho", async (page, state, context) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
    let corpo = null;
    await context.route("**/api/checkout-mercadopago", (r) => {
      corpo = r.request().postDataJSON();
      return responderJson(r, 200, pixFalso(19.9, "pix_month"));
    });
    await page.goto(`${BASE}/app/subscription`);
    await page.getByRole("radio", { name: /Vale 30 dias/ }).check({ force: true });
    esperar(!(await page.getByLabel("E-mail da sua conta do Mercado Pago").count()), "o Pix pediu o e-mail do Mercado Pago");
    await page.getByRole("button", { name: "Gerar o Pix de R$ 19,90" }).click();
    await page.getByRole("img", { name: "QR Code do Pix" }).waitFor();
    esperar(corpo?.method === "pix_month", `forma enviada: ${corpo?.method}`);
    esperar((await page.getByLabel("Pix copia e cola").inputValue()) === "00020126580014br.gov.bcb.pix-codigo-de-teste", "código copia e cola errado");
    await page.getByText(/Vale por 30 minutos, até \d{2}:\d{2}/).waitFor();
    await page.getByRole("button", { name: "Copiar código Pix" }).click();
    await page.getByText("Código copiado.", { exact: false }).first().waitFor();
    esperar((await page.evaluate(() => navigator.clipboard.readText())) === "00020126580014br.gov.bcb.pix-codigo-de-teste", "o código não foi para a área de transferência");
    // O webhook confirmou: a tela percebe na próxima conferência (a cada 10 s).
    Object.assign(state.plan, PLANO_PIX);
    await page.getByText("Pagamento confirmado, seu Pro está ativo até", { exact: false }).first().waitFor({ timeout: 15000 });
    await page.getByText("Pro ativo", { exact: true }).waitFor();
  });

  // 23. Pix anual: R$ 199 com a forma pix_year
  await caso("assinatura: Pix anual gera o Pix de R$ 199", async (page, state, context) => {
    let corpo = null;
    await context.route("**/api/checkout-mercadopago", (r) => {
      corpo = r.request().postDataJSON();
      return responderJson(r, 200, pixFalso(199, "pix_year"));
    });
    await page.goto(`${BASE}/app/subscription`);
    await page.getByRole("radio", { name: /Vale 12 meses/ }).check({ force: true });
    await page.getByRole("button", { name: "Gerar o Pix de R$ 199,00" }).click();
    await page.getByText(/Pix de R\$\s199,00/).waitFor();
    esperar(corpo?.method === "pix_year", `forma enviada: ${corpo?.method}`);
  });

  // 24. Erro do servidor: mostra o motivo e continua na página
  await caso("assinatura: erro ao abrir o pagamento mostra o motivo", async (page, state, context) => {
    await context.route("**/api/checkout-mercadopago", (r) => responderJson(r, 500, { error: "Não deu para abrir o pagamento. Tente de novo em instantes." }));
    await page.goto(`${BASE}/app/subscription`);
    await page.getByRole("button", { name: "Continuar no Mercado Pago" }).click();
    await page.getByText("Não deu para abrir o pagamento. Tente de novo em instantes.").first().waitFor();
    await page.getByRole("button", { name: "Continuar no Mercado Pago" }).waitFor();
    esperar(new URL(page.url()).pathname === "/app/subscription", "saiu da página mesmo com erro");
  });

  // 25. Link de pagamento fora do Mercado Pago é recusado (proteção contra redirecionamento)
  await caso("assinatura: link fora do Mercado Pago é recusado", async (page, state, context) => {
    let saiu = false;
    await context.route("**/api/checkout-mercadopago", (r) => responderJson(r, 200, { method: "card", checkoutUrl: "https://mercadopago.com.br.golpe.example/checkout" }));
    await context.route("https://mercadopago.com.br.golpe.example/**", (r) => { saiu = true; return r.abort(); });
    await page.goto(`${BASE}/app/subscription`);
    await page.getByRole("button", { name: "Continuar no Mercado Pago" }).click();
    await page.getByText("Link de pagamento inválido.").first().waitFor();
    esperar(!saiu, "o app abriu um link de pagamento que não é do Mercado Pago");
  });

  // 26. Cartão pendente: aviso na tela e o Pro aparece ao atualizar
  await caso("assinatura: cartão pendente vira Pro ao atualizar", async (page, state) => {
    await page.goto(`${BASE}/app/subscription`);
    await page.getByText(/^Pagamento no cartão em processamento/).waitFor();
    Object.assign(state.plan, PLANO_PRO);
    await page.getByRole("button", { name: "Atualizar" }).click();
    await page.getByRole("heading", { name: "Orçamentos ilimitados, sem selo" }).waitFor();
    await page.getByText("Pro ativo", { exact: true }).first().waitFor();
  }, { setup: (s) => Object.assign(s.plan, PLANO_PENDENTE) });

  // 27. Cancelar o cartão: confirma antes, chama a API uma vez e mostra até quando vale
  await caso("assinatura: cancelar o cartão pede confirmação", async (page, state, context) => {
    let chamadas = 0;
    await context.route("**/api/cancel-subscription", (r) => {
      chamadas++;
      state.plan.status = "canceling";
      return responderJson(r, 200, { success: true, message: "Assinatura cancelada. O Pro vale até o fim do período pago." });
    });
    await page.goto(`${BASE}/app/subscription`);
    await page.getByText(`Próxima cobrança em ${dataBr(30)}`, { exact: false }).waitFor();
    await page.getByRole("button", { name: "Cancelar assinatura" }).click();
    const alerta = page.getByRole("alertdialog");
    await alerta.waitFor();
    esperar(chamadas === 0, "cancelou antes da confirmação");
    await alerta.getByRole("button", { name: "Cancelar assinatura" }).click();
    await page.getByText("Pro até o fim do período", { exact: true }).waitFor();
    await page.getByText("Assinatura cancelada. O Pro vale até o fim do período pago.").first().waitFor();
    esperar(chamadas === 1, `a API de cancelamento foi chamada ${chamadas} vezes`);
    esperar(!(await page.getByRole("button", { name: "Cancelar assinatura" }).count()), "o botão de cancelar continuou na tela");
  }, { setup: (s) => Object.assign(s.plan, PLANO_PRO) });

  // 28. Pro no Pix: mostra até quando vale, sem cancelar; perto do fim oferece renovar no Pix
  await caso("assinatura: Pro no Pix mostra a data e renova perto do fim", async (page, state, context) => {
    let corpo = null;
    await context.route("**/api/checkout-mercadopago", (r) => {
      corpo = r.request().postDataJSON();
      return responderJson(r, 200, pixFalso(19.9, "pix_month"));
    });
    await page.goto(`${BASE}/app/subscription`);
    await page.getByText(`Pro ativo até ${dataBr(20)}. Pago no Pix, não renova sozinho.`).waitFor();
    esperar(!(await page.getByRole("button", { name: "Cancelar assinatura" }).count()), "o Pix mostrou o botão de cancelar");
    esperar(!(await page.getByRole("heading", { name: "Renovar no Pix" }).count()), "ofereceu renovar com 20 dias pela frente");

    Object.assign(state.plan, PLANO_PIX_VENCENDO);
    await page.reload();
    await page.getByRole("heading", { name: "Renovar no Pix" }).waitFor();
    await page.getByText("Faltam 4 dias.", { exact: false }).waitFor();
    await page.getByRole("button", { name: "Renovar no Pix" }).click();
    await page.getByRole("img", { name: "QR Code do Pix" }).waitFor();
    esperar(corpo?.method === "pix_month", `forma enviada: ${corpo?.method}`);
  }, { setup: (s) => Object.assign(s.plan, PLANO_PIX) });

  // 29. Início: aviso discreto quando o Pro no Pix vence em 5 dias ou menos
  await caso("início: aviso quando o Pro no Pix está perto de vencer", async (page, state) => {
    await page.goto(`${BASE}/app`);
    await page.getByText("Seu Pro no Pix vence em 4 dias.").waitFor();
    const link = page.getByRole("link", { name: "Renovar no Pix" });
    esperar((await link.getAttribute("href")) === "/app/subscription", "o aviso não leva ao plano");
    Object.assign(state.plan, PLANO_PIX);
    await page.reload();
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.waitForTimeout(800);
    esperar(!(await page.getByText("Seu Pro no Pix vence em", { exact: false }).count()), "avisou com 20 dias pela frente");
  }, { setup: (s) => Object.assign(s.plan, PLANO_PIX_VENCENDO) });

  // 30. Sino: notificação nova chega pelo tempo real sem recarregar a página
  await caso("sino: notificação nova chega na hora", async (page, state, context) => {
    const realtime = await installRealtimeMock(context);
    await page.goto(`${BASE}/app`);
    await page.getByRole("button", { name: "Notificações, 1 não lida" }).waitFor();
    for (let i = 0; i < 50 && !realtime.inscritos("notifications"); i++) await page.waitForTimeout(100);
    esperar(realtime.inscritos("notifications") > 0, "o sino não se inscreveu no tempo real");
    realtime.inserir("notifications", {
      id: "n3", user_id: USER_ID, type: "budget_accepted", message: "Mariana Couto aceitou o orçamento #7",
      budget_id: state.budgets[0].id, read: false, created_at: new Date().toISOString(),
    });
    const sino = page.getByRole("button", { name: "Notificações, 2 não lidas" });
    await sino.waitFor();
    await sino.click();
    await page.getByText("Mariana Couto aceitou o orçamento #7").waitFor();
  });

  // 31. Senha nova (link do e-mail): regras na tela e salvar leva ao app
  await caso("senha nova: regras e salvar leva ao app", async (page, state, context) => {
    let senhaEnviada = null;
    await context.route("http://127.0.0.1:54321/auth/v1/user", (r) => {
      if (r.request().method() === "PUT") senhaEnviada = r.request().postDataJSON()?.password ?? null;
      return r.fallback();
    });
    await page.goto(`${BASE}/update-password`);
    const senha = page.getByLabel("Senha nova", { exact: true });
    const repetir = page.getByLabel("Repita a senha nova");
    const salvar = page.getByRole("button", { name: "Salvar senha nova" });
    await senha.fill("curta1");
    await page.getByText("Use pelo menos 8 caracteres e 1 número.").waitFor();
    esperar(await salvar.isDisabled(), "salvar ficou ativo com senha fraca");
    await senha.fill("senhadeteste12");
    await repetir.fill("senhadeteste13");
    await page.getByText("As duas senhas estão diferentes.").waitFor();
    esperar(await salvar.isDisabled(), "salvar ficou ativo com senhas diferentes");
    await repetir.fill("senhadeteste12");
    await salvar.click();
    await page.waitForURL(/\/app$/);
    esperar(senhaEnviada === "senhadeteste12", "a senha nova não foi enviada ao Supabase");
  });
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
