// Testes das funções de pagamento em /api (checkout, webhook e cancelamento do Mercado Pago),
// com o Mercado Pago e o Supabase simulados. Uso: npm run test:api
import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  reiniciar, responderMp, banco, chamadasMp, falharBanco, falharMp,
  requisicao, respostaFalsa, capturarLogs, assinar, notificacao,
  USER, TOKEN_VALIDO, INIT_POINT,
} from "./support/fake-backend.mjs";

// Importa depois do fake-backend, que prepara o ambiente.
const { default: checkout } = await import("../../api/checkout-mercadopago.js");
const { default: webhook, assinaturaValida } = await import("../../api/webhook-mercadopago.js");
const { default: cancelar } = await import("../../api/cancel-subscription.js");
const plan = await import("../../api/_lib/plan.js");
const { isProSubscription, addDays, laterOf, brasiliaIso, siteUrl, PRO_PRICE, PRO_ANNUAL_PRICE } = plan;

const DIA = 24 * 60 * 60 * 1000;
const daqui = (dias) => new Date(Date.now() + dias * DIA).toISOString();
const UID = USER.id;

async function chamar(handler, opcoes) {
  const res = respostaFalsa();
  const logs = await capturarLogs(() => handler(requisicao(opcoes), res));
  return { res, logs };
}

describe("regras do plano (api/_lib/plan.js)", () => {
  it("preços e prazos", () => {
    assert.equal(PRO_PRICE, 19.9);
    assert.equal(PRO_ANNUAL_PRICE, 199);
    assert.deepEqual(
      Object.fromEntries(Object.entries(plan.PIX_PLANS).map(([k, v]) => [k, [v.price, v.days]])),
      { pix_month: [19.9, 30], pix_year: [199, 365] }
    );
    assert.equal(plan.GRACE_DAYS, 3);
  });

  it("datas: soma de dias, a mais tarde e o formato do Mercado Pago", () => {
    assert.equal(addDays("2026-12-19T15:00:00.000Z", 33), "2027-01-21T15:00:00.000Z");
    assert.equal(laterOf(null, "2026-12-19T00:00:00Z"), "2026-12-19T00:00:00Z");
    assert.equal(laterOf("2027-01-01T00:00:00Z", "2026-12-19T00:00:00Z"), "2027-01-01T00:00:00Z");
    assert.equal(brasiliaIso("2026-12-19T18:30:00.000Z"), "2026-12-19T15:30:00.000-03:00");
  });

  it("endereço de retorno: produção, Preview e SITE_URL", () => {
    assert.equal(siteUrl(), "https://www.ultraorca.com.br");
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = "ultraorca-preview.vercel.app";
    assert.equal(siteUrl(), "https://ultraorca-preview.vercel.app");
    process.env.SITE_URL = "https://outro.example/";
    assert.equal(siteUrl(), "https://outro.example");
    delete process.env.SITE_URL;
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL_URL;
  });

  it("só conta como Pro ativo ou cancelando dentro do período", () => {
    assert.equal(isProSubscription(null), false);
    assert.equal(isProSubscription({ status: "pending" }), false);
    assert.equal(isProSubscription({ status: "past_due", current_period_end: daqui(10) }), false);
    assert.equal(isProSubscription({ status: "active", current_period_end: null }), true);
    assert.equal(isProSubscription({ status: "canceling", current_period_end: daqui(10) }), true);
    assert.equal(isProSubscription({ status: "active", current_period_end: daqui(-1) }), false);
  });
});

describe("checkout (api/checkout-mercadopago)", () => {
  beforeEach(() => reiniciar());

  it("responde ao preflight, recusa GET e pede login", async () => {
    assert.equal((await chamar(checkout, { method: "OPTIONS" })).res.statusCode, 204);
    assert.equal((await chamar(checkout, { method: "GET" })).res.statusCode, 405);
    assert.equal((await chamar(checkout, { body: { method: "card" } })).res.statusCode, 401);
    assert.equal((await chamar(checkout, { token: "token-vencido", body: { method: "card" } })).res.statusCode, 401);
    assert.equal(chamadasMp().length, 0);
  });

  it("recusa forma de pagamento desconhecida e e-mail inválido", async () => {
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "boleto" } });
    assert.equal(res.statusCode, 400);
    const r2 = await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "card", email: "carlos@" } });
    assert.equal(r2.res.statusCode, 400);
    assert.equal(r2.res.body.error, "E-mail inválido.");
    assert.equal(chamadasMp().length, 0);
  });

  it("cartão: cria a assinatura mensal pendente e devolve o link do Mercado Pago", async () => {
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "card", email: "conta.mp@exemplo.test" } });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { method: "card", checkoutUrl: INIT_POINT });

    const [criar] = chamadasMp();
    assert.equal(criar.method, "POST");
    assert.equal(criar.caminho, "/preapproval");
    assert.equal(criar.auth, "Bearer token-mp-de-teste", "o Access Token não foi enviado");
    assert.deepEqual(criar.corpo, {
      reason: "UltraOrça Pro",
      external_reference: UID,
      payer_email: "conta.mp@exemplo.test",
      auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: 19.9, currency_id: "BRL" },
      back_url: "https://www.ultraorca.com.br/app/subscription",
      status: "pending",
    });
    const [linha] = banco();
    assert.equal(linha.user_id, UID);
    assert.equal(linha.status, "pending");
    assert.equal(linha.provider, "mercadopago");
    assert.equal(linha.subscription_id, "pre_teste");
    assert.equal(linha.plan_type, "pro");
  });

  it("cartão sem e-mail usa o e-mail da conta do UltraOrça", async () => {
    await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "card" } });
    assert.equal(chamadasMp()[0].corpo.payer_email, USER.email);
  });

  it("quem já tem cartão ativo recebe 409 em qualquer forma", async () => {
    for (const method of ["card", "pix_month", "pix_year"]) {
      reiniciar({ subscriptions: [{ user_id: UID, status: "active", provider: "mercadopago", current_period_end: daqui(20) }] });
      const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: { method } });
      assert.equal(res.statusCode, 409, method);
      assert.equal(chamadasMp().length, 0);
    }
  });

  it("Pro no Pix que assina o cartão: a cobrança começa quando o Pix acaba e o Pro atual fica", async () => {
    const fim = daqui(12);
    reiniciar({ subscriptions: [{ user_id: UID, status: "active", provider: "mercadopago_pix", subscription_id: "1999", current_period_end: fim }] });
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "card" } });
    assert.equal(res.statusCode, 200);
    assert.equal(chamadasMp()[0].corpo.auto_recurring.start_date, fim);
    assert.equal(banco()[0].provider, "mercadopago_pix", "o checkout mexeu no Pro que já estava pago");
    assert.equal(banco()[0].status, "active");
  });

  it("Pix mensal: QR Code de R$ 19,90 que vence em 30 minutos, sem gravar nada", async () => {
    const antes = Date.now();
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "pix_month" } });
    assert.equal(res.statusCode, 200);
    const [criar] = chamadasMp();
    assert.equal(criar.caminho, "/v1/payments");
    assert.match(criar.idempotencia || "", /^[0-9a-f-]{36}$/, "sem X-Idempotency-Key");
    assert.equal(criar.corpo.transaction_amount, 19.9);
    assert.equal(criar.corpo.payment_method_id, "pix");
    assert.equal(criar.corpo.payer.email, USER.email);
    assert.equal(criar.corpo.external_reference, `${UID}:pix_month`);
    assert.match(criar.corpo.date_of_expiration, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}-03:00$/);
    const minutos = (new Date(criar.corpo.date_of_expiration) - antes) / 60000;
    assert.ok(minutos > 29 && minutos <= 30.1, `validade de ${minutos} min`);
    assert.equal(criar.corpo.notification_url, undefined, "o webhook do painel já cobre pagamentos");

    assert.equal(res.body.qrCode, "00020126580014br.gov.bcb.pix-de-teste");
    assert.equal(res.body.qrCodeBase64, "iVBORw0KGgo-de-teste");
    assert.equal(res.body.ticketUrl, "https://www.mercadopago.com.br/payments/2001/ticket");
    assert.equal(res.body.amount, 19.9);
    assert.equal(res.body.paymentId, "2001");
    assert.equal(banco().length, 0);
  });

  it("Pix anual: R$ 199 com a referência do plano anual", async () => {
    await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "pix_year" } });
    assert.equal(chamadasMp()[0].corpo.transaction_amount, 199);
    assert.equal(chamadasMp()[0].corpo.external_reference, `${UID}:pix_year`);
  });

  it("Pro no Pix pode renovar no Pix", async () => {
    reiniciar({ subscriptions: [{ user_id: UID, status: "active", provider: "mercadopago_pix", current_period_end: daqui(4) }] });
    assert.equal((await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "pix_month" } })).res.statusCode, 200);
  });

  it("erro do Mercado Pago: 500 genérico, motivo no log e nada gravado", async () => {
    responderMp("POST /preapproval", () => [400, { message: "Cannot operate between different countries", error: "bad_request", status: 400 }]);
    const { res, logs } = await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "card" } });
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.error, "Não deu para abrir o pagamento. Tente de novo em instantes.");
    assert.ok(logs.some((l) => l.includes("ERRO CHECKOUT MERCADO PAGO") && l.includes("different countries")), logs.join("\n"));
    assert.equal(banco().length, 0);
  });

  it("Pix sem QR Code na resposta dá 500", async () => {
    responderMp("POST /v1/payments", () => ({ id: 2001, status: "rejected" }));
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "pix_month" } });
    assert.equal(res.statusCode, 500);
  });

  it("falha ao gravar a assinatura pendente dá 500", async () => {
    falharBanco();
    assert.equal((await chamar(checkout, { token: TOKEN_VALIDO, body: { method: "card" } })).res.statusCode, 500);
  });
});

describe("assinatura do webhook (x-signature)", () => {
  const req = (headers, id) => ({ headers, query: id ? { "data.id": id } : {}, url: `/api/webhook-mercadopago${id ? `?data.id=${id}` : ""}` });

  it("aceita a assinatura certa e recusa segredo, id ou ts trocados", () => {
    assert.equal(assinaturaValida(req(assinar({ dataId: "123" }), "123")), true);
    assert.equal(assinaturaValida(req(assinar({ dataId: "123", segredo: "outro-segredo" }), "123")), false);
    assert.equal(assinaturaValida(req(assinar({ dataId: "123" }), "124")), false);
    const h = assinar({ dataId: "123" });
    h["x-signature"] = h["x-signature"].replace("ts=1766150000", "ts=1766150001");
    assert.equal(assinaturaValida(req(h, "123")), false);
  });

  it("sem cabeçalho, sem v1 ou sem segredo configurado é inválido", () => {
    assert.equal(assinaturaValida(req({}, "123")), false);
    assert.equal(assinaturaValida(req({ "x-signature": "ts=1766150000" }, "123")), false);
    assert.equal(assinaturaValida(req(assinar({ dataId: "123" }), "123"), ""), false);
  });

  it("id alfanumérico entra em minúsculas; parte ausente sai do manifesto", () => {
    assert.equal(assinaturaValida(req(assinar({ dataId: "ABC123def" }), "ABC123def")), true);
    assert.equal(assinaturaValida(req(assinar({ dataId: "123", requestId: null }), "123")), true);
    // O id também é lido da URL quando a Vercel não preenche req.query.
    const semQuery = { headers: assinar({ dataId: "77" }), url: "/api/webhook-mercadopago?data.id=77&type=payment" };
    assert.equal(assinaturaValida(semQuery), true);
  });
});

describe("webhook (api/webhook-mercadopago)", () => {
  const aprovadoEm = "2026-12-19T15:00:00.000-03:00";
  const pix = (id, extra = {}) => ({
    id: Number(id), status: "approved", transaction_amount: 19.9, date_approved: aprovadoEm,
    external_reference: `${UID}:pix_month`, payment_method_id: "pix", ...extra,
  });
  const linhaPix = (extra) => ({ user_id: UID, status: "active", provider: "mercadopago_pix", subscription_id: "1999", ...extra });

  it("recusa GET e notificação sem assinatura válida", async () => {
    reiniciar({ pagamentos: { 2001: pix(2001) } });
    assert.equal((await chamar(webhook, { method: "GET" })).res.statusCode, 405);
    const n = notificacao("payment", 2001);
    assert.equal((await chamar(webhook, { ...n, headers: {} })).res.statusCode, 401);
    assert.equal((await chamar(webhook, { ...n, headers: assinar({ dataId: "2001", segredo: "segredo-falso" }) })).res.statusCode, 401);
    assert.equal((await chamar(webhook, { ...n, query: { "data.id": "9999" } })).res.statusCode, 401, "id trocado na URL");
    assert.equal(chamadasMp().length, 0);
    assert.equal(banco().length, 0);
  });

  it("tipo desconhecido responde 200 sem chamar nada", async () => {
    reiniciar();
    const { res } = await chamar(webhook, notificacao("merchant_order", 55));
    assert.equal(res.statusCode, 200);
    assert.equal(chamadasMp().length, 0);
  });

  it("Pix mensal aprovado: Pro por 30 dias + 3 de tolerância, a partir da aprovação", async () => {
    reiniciar({ pagamentos: { 2001: pix(2001) } });
    const { res } = await chamar(webhook, notificacao("payment", 2001));
    assert.equal(res.statusCode, 200);
    assert.equal(chamadasMp()[0].caminho, "/v1/payments/2001");
    const [l] = banco();
    assert.equal(l.status, "active");
    assert.equal(l.provider, "mercadopago_pix");
    assert.equal(l.subscription_id, "2001");
    assert.equal(l.plan_type, "pro");
    assert.equal(l.current_period_end, addDays(aprovadoEm, 33));
  });

  it("a mesma notificação de novo não estende duas vezes", async () => {
    reiniciar({ pagamentos: { 2001: pix(2001) } });
    await chamar(webhook, notificacao("payment", 2001));
    const fim = banco()[0].current_period_end;
    const { res } = await chamar(webhook, notificacao("payment", 2001, { requestId: "req-teste-2" }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.result, "Pix já aplicado");
    assert.equal(banco()[0].current_period_end, fim);
  });

  it("renovação antecipada soma ao fim atual sem acumular a tolerância", async () => {
    const fimAtual = daqui(5); // já inclui 3 dias de tolerância
    reiniciar({ subscriptions: [linhaPix({ current_period_end: fimAtual })], pagamentos: { 2002: pix(2002) } });
    await chamar(webhook, notificacao("payment", 2002));
    assert.equal(banco()[0].current_period_end, addDays(fimAtual, 30));
    assert.equal(banco()[0].subscription_id, "2002");
  });

  it("Pro vencido conta a partir da aprovação", async () => {
    reiniciar({ subscriptions: [linhaPix({ current_period_end: daqui(-40) })], pagamentos: { 2003: pix(2003) } });
    await chamar(webhook, notificacao("payment", 2003));
    assert.equal(banco()[0].current_period_end, addDays(aprovadoEm, 33));
  });

  it("Pix anual libera 365 + 3 dias", async () => {
    reiniciar({ pagamentos: { 2004: pix(2004, { transaction_amount: 199, external_reference: `${UID}:pix_year` }) } });
    await chamar(webhook, notificacao("payment", 2004));
    assert.equal(banco()[0].current_period_end, addDays(aprovadoEm, 368));
  });

  for (const [caso, pagamento, resultado] of [
    ["pendente", pix(2005, { status: "pending" }), "pagamento pending"],
    ["recusado", pix(2005, { status: "rejected" }), "pagamento rejected"],
    ["do cartão (sem referência de Pix)", pix(2005, { external_reference: UID }), "pagamento que não é Pix do Pro"],
    ["com valor abaixo do plano", pix(2005, { transaction_amount: 1 }), "valor abaixo do plano"],
    ["anual pago com valor do mensal", pix(2005, { external_reference: `${UID}:pix_year` }), "valor abaixo do plano"],
  ]) {
    it(`pagamento ${caso} não libera nada`, async () => {
      reiniciar({ pagamentos: { 2005: pagamento } });
      const { res } = await chamar(webhook, notificacao("payment", 2005));
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.result, resultado);
      assert.equal(banco().length, 0);
    });
  }

  it("Pix pago por quem tem cartão ativo não mexe na assinatura (avisa no log)", async () => {
    const cartao = { user_id: UID, status: "active", provider: "mercadopago", subscription_id: "pre_teste", current_period_end: daqui(20) };
    reiniciar({ subscriptions: [cartao], pagamentos: { 2006: pix(2006) } });
    const { logs } = await chamar(webhook, notificacao("payment", 2006));
    assert.deepEqual(banco()[0], cartao);
    assert.ok(logs.some((l) => l.includes("estornar")));
  });

  it("notificação de teste do painel (id que não existe) responde 200", async () => {
    reiniciar();
    const { res } = await chamar(webhook, notificacao("payment", 123456));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.result, "ignorado");
  });

  it("Mercado Pago fora do ar ou banco falhando: 500 para tentar de novo", async () => {
    reiniciar({ pagamentos: { 2001: pix(2001) } });
    falharMp();
    assert.equal((await chamar(webhook, notificacao("payment", 2001))).res.statusCode, 500);
    reiniciar({ pagamentos: { 2001: pix(2001) } });
    falharBanco();
    assert.equal((await chamar(webhook, notificacao("payment", 2001))).res.statusCode, 500);
  });

  // ---- assinatura no cartão ----
  const proxima = "2027-01-19T10:00:00.000-03:00";
  const preapproval = (status, extra = {}) => ({ id: "pre_teste", status, external_reference: UID, next_payment_date: proxima, ...extra });
  const pendente = { user_id: UID, status: "pending", provider: "mercadopago", subscription_id: "pre_teste", current_period_end: null };

  it("assinatura autorizada: Pro no cartão até a próxima cobrança + 3 dias", async () => {
    reiniciar({ subscriptions: [pendente], assinaturas: { pre_teste: preapproval("authorized") } });
    const { res } = await chamar(webhook, notificacao("subscription_preapproval", "pre_teste"));
    assert.equal(res.statusCode, 200);
    assert.equal(chamadasMp()[0].caminho, "/preapproval/pre_teste");
    const [l] = banco();
    assert.equal(l.status, "active");
    assert.equal(l.provider, "mercadopago");
    assert.equal(l.subscription_id, "pre_teste");
    assert.equal(l.current_period_end, addDays(proxima, 3));
  });

  it("assinatura autorizada mesmo se a pessoa abriu outro checkout depois", async () => {
    reiniciar({
      subscriptions: [{ ...pendente, subscription_id: "pre_outro" }],
      assinaturas: { pre_teste: preapproval("authorized") },
    });
    await chamar(webhook, notificacao("subscription_preapproval", "pre_teste"));
    assert.equal(banco()[0].status, "active");
    assert.equal(banco()[0].subscription_id, "pre_teste");
  });

  it("quem tinha Pix pago com fim mais tarde não perde dias ao assinar o cartão", async () => {
    const fimPix = daqui(60);
    reiniciar({ subscriptions: [linhaPix({ current_period_end: fimPix })], assinaturas: { pre_teste: preapproval("authorized") } });
    await chamar(webhook, notificacao("subscription_preapproval", "pre_teste"));
    assert.equal(banco()[0].provider, "mercadopago");
    assert.equal(banco()[0].current_period_end, fimPix);
  });

  it("assinatura pausada marca atraso", async () => {
    reiniciar({ subscriptions: [{ ...pendente, status: "active", current_period_end: daqui(10) }], assinaturas: { pre_teste: preapproval("paused") } });
    await chamar(webhook, notificacao("subscription_preapproval", "pre_teste"));
    assert.equal(banco()[0].status, "past_due");
  });

  it("assinatura cancelada: o Pro continua até a data já paga", async () => {
    const fim = daqui(10);
    reiniciar({ subscriptions: [{ ...pendente, status: "active", current_period_end: fim }], assinaturas: { pre_teste: preapproval("cancelled") } });
    await chamar(webhook, notificacao("subscription_preapproval", "pre_teste"));
    assert.equal(banco()[0].status, "canceling");
    assert.equal(banco()[0].current_period_end, fim);
  });

  it("assinatura cancelada antes de pagar fica cancelada", async () => {
    reiniciar({ subscriptions: [pendente], assinaturas: { pre_teste: preapproval("cancelled") } });
    await chamar(webhook, notificacao("subscription_preapproval", "pre_teste"));
    assert.equal(banco()[0].status, "canceled");
  });

  it("pausa ou cancelamento de uma assinatura que não é a atual não mexe em nada", async () => {
    const atual = linhaPix({ current_period_end: daqui(10) });
    reiniciar({ subscriptions: [atual], assinaturas: { pre_teste: preapproval("cancelled") } });
    await chamar(webhook, notificacao("subscription_preapproval", "pre_teste"));
    assert.deepEqual(banco()[0], atual);
  });

  it("assinatura sem usuário na referência é ignorada", async () => {
    reiniciar({ assinaturas: { pre_teste: preapproval("authorized", { external_reference: "pedido-de-outro-sistema" }) } });
    const { res } = await chamar(webhook, notificacao("subscription_preapproval", "pre_teste"));
    assert.equal(res.statusCode, 200);
    assert.equal(banco().length, 0);
  });

  // ---- cobranças mensais do cartão ----
  const ativa = (extra) => ({ user_id: UID, status: "active", provider: "mercadopago", subscription_id: "pre_teste", current_period_end: daqui(2), ...extra });
  const fatura = (status) => ({ id: 7001, preapproval_id: "pre_teste", status: "processed", debit_date: "2026-12-19T10:00:00.000-03:00", payment: { id: 3001, status } });

  it("cobrança mensal aprovada empurra o fim para a próxima cobrança + 3 dias", async () => {
    reiniciar({ subscriptions: [ativa()], faturas: { 7001: fatura("approved") }, assinaturas: { pre_teste: preapproval("authorized") } });
    await chamar(webhook, notificacao("subscription_authorized_payment", 7001));
    assert.deepEqual(chamadasMp().map((c) => c.caminho), ["/authorized_payments/7001", "/preapproval/pre_teste"]);
    assert.equal(banco()[0].current_period_end, addDays(proxima, 3));
    assert.equal(banco()[0].status, "active");
  });

  it("cobrança recusada não muda o período", async () => {
    const l = ativa();
    reiniciar({ subscriptions: [l], faturas: { 7001: fatura("rejected") }, assinaturas: { pre_teste: preapproval("authorized") } });
    const { res } = await chamar(webhook, notificacao("subscription_authorized_payment", 7001));
    assert.equal(res.body.result, "cobrança rejected");
    assert.deepEqual(banco()[0], l);
  });

  it("cobrança de outra assinatura é ignorada", async () => {
    const l = ativa({ subscription_id: "pre_outro" });
    reiniciar({ subscriptions: [l], faturas: { 7001: fatura("approved") }, assinaturas: { pre_teste: preapproval("authorized") } });
    await chamar(webhook, notificacao("subscription_authorized_payment", 7001));
    assert.deepEqual(banco()[0], l);
  });

  it("cobrança de quem já cancelou estende o período e segue cancelando", async () => {
    reiniciar({ subscriptions: [ativa({ status: "canceling" })], faturas: { 7001: fatura("approved") }, assinaturas: { pre_teste: preapproval("cancelled") } });
    await chamar(webhook, notificacao("subscription_authorized_payment", 7001));
    assert.equal(banco()[0].status, "canceling");
    assert.equal(banco()[0].current_period_end, addDays(proxima, 3));
  });
});

describe("cancelamento (api/cancel-subscription)", () => {
  const assinatura = (extra) => ({ user_id: UID, subscription_id: "pre_teste", provider: "mercadopago", status: "active", ...extra });
  beforeEach(() => reiniciar({ subscriptions: [assinatura()] }));

  it("recusa GET e pedido sem login", async () => {
    assert.equal((await chamar(cancelar, { method: "GET", token: TOKEN_VALIDO })).res.statusCode, 405);
    assert.equal((await chamar(cancelar, {})).res.statusCode, 401);
    assert.equal(banco()[0].status, "active");
  });

  it("cartão ativo: cancela no Mercado Pago e o Pro vale até o fim do período", async () => {
    const { res } = await chamar(cancelar, { token: TOKEN_VALIDO });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(chamadasMp().map((c) => [c.method, c.caminho, c.corpo]), [["PUT", "/preapproval/pre_teste", { status: "cancelled" }]]);
    assert.equal(banco()[0].status, "canceling");
  });

  it("cartão pendente ou em atraso: cancela de vez", async () => {
    for (const status of ["pending", "past_due"]) {
      reiniciar({ subscriptions: [assinatura({ status })] });
      await chamar(cancelar, { token: TOKEN_VALIDO });
      assert.equal(banco()[0].status, "canceled", status);
    }
  });

  it("Pix não tem o que cancelar: 409 e nada muda", async () => {
    reiniciar({ subscriptions: [assinatura({ provider: "mercadopago_pix", subscription_id: "2001" })] });
    const { res } = await chamar(cancelar, { token: TOKEN_VALIDO });
    assert.equal(res.statusCode, 409);
    assert.equal(chamadasMp().length, 0);
    assert.equal(banco()[0].status, "active");
  });

  it("assinatura antiga do Stripe só muda no banco", async () => {
    reiniciar({ subscriptions: [assinatura({ provider: "stripe", subscription_id: "sub_stripe_antiga" })] });
    assert.equal((await chamar(cancelar, { token: TOKEN_VALIDO })).res.statusCode, 200);
    assert.equal(chamadasMp().length, 0);
    assert.equal(banco()[0].status, "canceling");
  });

  it("sem assinatura que dê para cancelar: 404", async () => {
    for (const status of ["canceling", "canceled"]) {
      reiniciar({ subscriptions: [assinatura({ status })] });
      assert.equal((await chamar(cancelar, { token: TOKEN_VALIDO })).res.statusCode, 404, status);
    }
  });

  it("Mercado Pago recusando: 500 e o plano continua como estava", async () => {
    responderMp("PUT /preapproval/pre_teste", () => [400, { message: "Invalid status transition" }]);
    const { res, logs } = await chamar(cancelar, { token: TOKEN_VALIDO });
    assert.equal(res.statusCode, 500);
    assert.ok(logs.some((l) => l.includes("Invalid status transition")));
    assert.equal(banco()[0].status, "active");
  });
});
