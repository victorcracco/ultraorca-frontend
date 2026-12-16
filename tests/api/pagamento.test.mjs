// Testes das funções de pagamento em /api (checkout, webhook e cancelamento),
// com o Asaas e o Supabase simulados. Uso: node --test tests/api/
import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  reiniciar, responderAsaas, banco, chamadasAsaas, falharBanco,
  requisicao, respostaFalsa, capturarLogs,
  USER, TOKEN_VALIDO, CPF_TESTE, WEBHOOK_TOKEN,
} from "./support/fake-backend.mjs";

// Importa depois do fake-backend, que prepara o ambiente.
const { default: checkout } = await import("../../api/checkout-asaas.js");
const { default: webhook } = await import("../../api/webhook-asaas.js");
const { default: cancelar } = await import("../../api/cancel-subscription.js");
const { periodEndFrom, isProSubscription, PRO_PRICE } = await import("../../api/_lib/plan.js");

const DIA = 24 * 60 * 60 * 1000;
const futuro = () => new Date(Date.now() + 10 * DIA).toISOString();
const passado = () => new Date(Date.now() - 10 * DIA).toISOString();

async function chamar(handler, opcoes) {
  const res = respostaFalsa();
  const logs = await capturarLogs(() => handler(requisicao(opcoes), res));
  return { res, logs };
}

const pedidoValido = { name: "Carlos Teste", cpf: CPF_TESTE, email: USER.email, paymentMethod: "PIX" };

describe("regras do plano", () => {
  it("fim do período é o vencimento + 1 mês + 3 dias de tolerância", () => {
    assert.equal(periodEndFrom("2026-12-16"), "2027-01-19T15:00:00.000Z");
    assert.equal(periodEndFrom("2027-01-31"), new Date("2027-03-06T15:00:00.000Z").toISOString());
  });

  it("só conta como Pro ativo ou cancelando dentro do período", () => {
    assert.equal(isProSubscription(null), false);
    assert.equal(isProSubscription({ status: "pending" }), false);
    assert.equal(isProSubscription({ status: "past_due", current_period_end: futuro() }), false);
    assert.equal(isProSubscription({ status: "active", current_period_end: null }), true);
    assert.equal(isProSubscription({ status: "active", current_period_end: futuro() }), true);
    assert.equal(isProSubscription({ status: "canceling", current_period_end: futuro() }), true);
    assert.equal(isProSubscription({ status: "active", current_period_end: passado() }), false);
  });
});

describe("checkout do Pro (api/checkout-asaas)", () => {
  beforeEach(() => reiniciar());

  it("responde ao preflight e recusa GET", async () => {
    assert.equal((await chamar(checkout, { method: "OPTIONS" })).res.statusCode, 204);
    assert.equal((await chamar(checkout, { method: "GET" })).res.statusCode, 405);
  });

  it("sem login ou com login vencido dá 401 e não chama o Asaas", async () => {
    assert.equal((await chamar(checkout, { body: pedidoValido })).res.statusCode, 401);
    assert.equal((await chamar(checkout, { token: "token-vencido", body: pedidoValido })).res.statusCode, 401);
    assert.equal(chamadasAsaas().length, 0);
  });

  for (const [caso, corpo, erro] of [
    ["nome curto", { ...pedidoValido, name: "Al" }, "Nome inválido."],
    ["e-mail sem domínio", { ...pedidoValido, email: "carlos@" }, "E-mail inválido."],
    ["CPF com 10 dígitos", { ...pedidoValido, cpf: "123.456.789-0" }, "CPF inválido."],
    ["CPF repetido", { ...pedidoValido, cpf: "111.111.111-11" }, "CPF inválido."],
    ["corpo vazio", undefined, "Nome inválido."],
  ]) {
    it(`recusa ${caso} com 400`, async () => {
      const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: corpo });
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.error, erro);
      assert.equal(chamadasAsaas().length, 0);
    });
  }

  it("quem já é Pro recebe 409 e nenhuma cobrança nova", async () => {
    reiniciar({ subscriptions: [{ user_id: USER.id, status: "active", current_period_end: futuro() }] });
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: pedidoValido });
    assert.equal(res.statusCode, 409);
    assert.equal(chamadasAsaas().length, 0);
  });

  it("Pro vencido pode assinar de novo", async () => {
    reiniciar({ subscriptions: [{ user_id: USER.id, status: "active", current_period_end: passado() }] });
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: pedidoValido });
    assert.equal(res.statusCode, 200);
  });

  it("Pix: cria cliente e assinatura mensal, grava pendente e devolve o link", async () => {
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: pedidoValido });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.invoiceUrl, "https://sandbox.asaas.com/i/teste");

    const [cliente, assinatura, cobrancas] = chamadasAsaas();
    assert.equal(cliente.caminho, "/customers");
    assert.deepEqual(cliente.corpo, { name: "Carlos Teste", cpfCnpj: "12345678909", email: USER.email, externalReference: USER.id });
    assert.equal(cliente.chave, "chave-asaas-de-teste", "a chave do Asaas não foi enviada");

    assert.equal(assinatura.caminho, "/subscriptions");
    assert.equal(assinatura.corpo.customer, "cus_teste");
    assert.equal(assinatura.corpo.billingType, "PIX");
    assert.equal(assinatura.corpo.value, PRO_PRICE);
    assert.equal(assinatura.corpo.cycle, "MONTHLY");
    assert.equal(assinatura.corpo.externalReference, USER.id);
    assert.equal(cobrancas.caminho, "/subscriptions/sub_teste/payments");

    assert.deepEqual(
      banco().map(({ user_id, customer_id, subscription_id, status, plan_type, provider }) => ({ user_id, customer_id, subscription_id, status, plan_type, provider })),
      [{ user_id: USER.id, customer_id: "cus_teste", subscription_id: "sub_teste", status: "pending", plan_type: "pro", provider: "asaas" }]
    );
  });

  it("cartão vai como CREDIT_CARD; forma desconhecida vira Pix", async () => {
    await chamar(checkout, { token: TOKEN_VALIDO, body: { ...pedidoValido, paymentMethod: "CREDIT_CARD" } });
    assert.equal(chamadasAsaas()[1].corpo.billingType, "CREDIT_CARD");
    reiniciar();
    await chamar(checkout, { token: TOKEN_VALIDO, body: { ...pedidoValido, paymentMethod: "BOLETO" } });
    assert.equal(chamadasAsaas()[1].corpo.billingType, "PIX");
  });

  it("cliente que já existe no Asaas é reaproveitado pelo e-mail", async () => {
    responderAsaas("POST /customers", () => ({ errors: [{ code: "invalid_email", description: "E-mail já cadastrado" }] }));
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: pedidoValido });
    assert.equal(res.statusCode, 200);
    const busca = chamadasAsaas()[1];
    assert.equal(busca.method, "GET");
    assert.equal(busca.query.email, USER.email);
    assert.equal(chamadasAsaas()[2].corpo.customer, "cus_existente");
  });

  it("conta do Asaas recusando: 500 genérico, motivo no log e nada gravado", async () => {
    responderAsaas("POST /subscriptions", () => ({ errors: [{ code: "invalid_action", description: "Conta desabilitada (simulado)" }] }));
    const { res, logs } = await chamar(checkout, { token: TOKEN_VALIDO, body: pedidoValido });
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.error, "Erro ao processar pagamento. Tente novamente.");
    assert.ok(logs.some((l) => l.includes("ERRO CHECKOUT ASAAS") && l.includes("Conta desabilitada")), "o motivo do Asaas não foi para o log");
    assert.equal(banco().length, 0);
  });

  it("cliente que não pode ser criado nem achado dá 500", async () => {
    responderAsaas("POST /customers", () => ({ errors: [{ code: "invalid_cpfCnpj", description: "CPF inválido no Asaas" }] }));
    responderAsaas("GET /customers", () => ({ data: [] }));
    const { res, logs } = await chamar(checkout, { token: TOKEN_VALIDO, body: pedidoValido });
    assert.equal(res.statusCode, 500);
    assert.ok(logs.some((l) => l.includes("CPF inválido no Asaas")));
  });

  it("assinatura sem cobrança gerada dá 500", async () => {
    responderAsaas("GET /subscriptions/sub_teste/payments", () => ({ data: [] }));
    const { res } = await chamar(checkout, { token: TOKEN_VALIDO, body: pedidoValido });
    assert.equal(res.statusCode, 500);
  });

  it("falha ao gravar no banco dá 500", async () => {
    falharBanco();
    const { res, logs } = await chamar(checkout, { token: TOKEN_VALIDO, body: pedidoValido });
    assert.equal(res.statusCode, 500);
    assert.ok(logs.some((l) => l.includes("Supabase")));
  });
});

describe("webhook do Asaas (api/webhook-asaas)", () => {
  const assinaturaPendente = () => ({ user_id: USER.id, subscription_id: "sub_teste", status: "pending", current_period_end: null });
  beforeEach(() => reiniciar({ subscriptions: [assinaturaPendente()] }));

  const evento = (event, payment = {}) => ({
    headers: { "asaas-access-token": WEBHOOK_TOKEN },
    body: { event, payment: { subscription: "sub_teste", dueDate: "2026-12-16", ...payment } },
  });

  it("recusa GET e token errado ou ausente", async () => {
    assert.equal((await chamar(webhook, { method: "GET" })).res.statusCode, 405);
    assert.equal((await chamar(webhook, { body: evento("PAYMENT_CONFIRMED").body })).res.statusCode, 401);
    const errado = { ...evento("PAYMENT_CONFIRMED"), headers: { "asaas-access-token": "token-errado-de-teste" } };
    assert.equal((await chamar(webhook, errado)).res.statusCode, 401);
    assert.equal(banco()[0].status, "pending");
  });

  for (const ev of ["PAYMENT_CONFIRMED", "PAYMENT_RECEIVED"]) {
    it(`${ev} ativa o Pro até vencimento + 1 mês + 3 dias`, async () => {
      const { res } = await chamar(webhook, evento(ev));
      assert.equal(res.statusCode, 200);
      assert.equal(banco()[0].status, "active");
      assert.equal(banco()[0].current_period_end, "2027-01-19T15:00:00.000Z");
    });
  }

  it("pagamento de quem pediu cancelamento estende o período sem reativar", async () => {
    reiniciar({ subscriptions: [{ ...assinaturaPendente(), status: "canceling" }] });
    await chamar(webhook, evento("PAYMENT_RECEIVED"));
    assert.equal(banco()[0].status, "canceling");
    assert.equal(banco()[0].current_period_end, "2027-01-19T15:00:00.000Z");
  });

  it("PAYMENT_OVERDUE marca atraso", async () => {
    await chamar(webhook, evento("PAYMENT_OVERDUE"));
    assert.equal(banco()[0].status, "past_due");
  });

  for (const ev of ["PAYMENT_REFUNDED", "PAYMENT_CHARGEBACK_REQUESTED"]) {
    it(`${ev} cancela na hora`, async () => {
      await chamar(webhook, evento(ev));
      assert.equal(banco()[0].status, "canceled");
      assert.ok(new Date(banco()[0].current_period_end) <= new Date());
    });
  }

  it("evento que não muda o plano só confirma o recebimento", async () => {
    const { res } = await chamar(webhook, evento("PAYMENT_CREATED"));
    assert.equal(res.statusCode, 200);
    assert.equal(banco()[0].status, "pending");
  });

  it("cobrança avulsa ou assinatura desconhecida não mexem no banco", async () => {
    const avulsa = evento("PAYMENT_CONFIRMED", { subscription: undefined });
    assert.equal((await chamar(webhook, avulsa)).res.statusCode, 200);
    const outra = evento("PAYMENT_CONFIRMED", { subscription: "sub_de_outro_sistema" });
    const { res, logs } = await chamar(webhook, outra);
    assert.equal(res.statusCode, 200);
    assert.ok(logs.some((l) => l.includes("assinatura desconhecida")));
    assert.equal(banco()[0].status, "pending");
  });

  it("erro no banco devolve 500 para o Asaas tentar de novo", async () => {
    falharBanco();
    const { res } = await chamar(webhook, evento("PAYMENT_CONFIRMED"));
    assert.equal(res.statusCode, 500);
  });
});

describe("cancelamento (api/cancel-subscription)", () => {
  const assinatura = (extra) => ({ user_id: USER.id, subscription_id: "sub_teste", provider: "asaas", status: "active", ...extra });
  beforeEach(() => reiniciar({ subscriptions: [assinatura()] }));

  it("recusa GET e pedido sem login", async () => {
    assert.equal((await chamar(cancelar, { method: "GET", token: TOKEN_VALIDO })).res.statusCode, 405);
    assert.equal((await chamar(cancelar, {})).res.statusCode, 401);
    assert.equal(banco()[0].status, "active");
  });

  it("Pro ativo: cancela no Asaas e fica valendo até o fim do período", async () => {
    const { res } = await chamar(cancelar, { token: TOKEN_VALIDO });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.deepEqual(chamadasAsaas().map((c) => `${c.method} ${c.caminho}`), ["DELETE /subscriptions/sub_teste"]);
    assert.equal(banco()[0].status, "canceling");
  });

  it("pendente ou em atraso: cancela de vez", async () => {
    for (const status of ["pending", "past_due"]) {
      reiniciar({ subscriptions: [assinatura({ status })] });
      await chamar(cancelar, { token: TOKEN_VALIDO });
      assert.equal(banco()[0].status, "canceled", `status ${status}`);
    }
  });

  it("assinatura antiga do Stripe só muda no banco", async () => {
    reiniciar({ subscriptions: [assinatura({ provider: "stripe", subscription_id: "sub_stripe_antiga" })] });
    const { res } = await chamar(cancelar, { token: TOKEN_VALIDO });
    assert.equal(res.statusCode, 200);
    assert.equal(chamadasAsaas().length, 0);
    assert.equal(banco()[0].status, "canceling");
  });

  it("sem assinatura que dê para cancelar: 404", async () => {
    for (const status of ["canceling", "canceled"]) {
      reiniciar({ subscriptions: [assinatura({ status })] });
      assert.equal((await chamar(cancelar, { token: TOKEN_VALIDO })).res.statusCode, 404, `status ${status}`);
    }
    reiniciar();
    assert.equal((await chamar(cancelar, { token: TOKEN_VALIDO })).res.statusCode, 404);
  });

  it("Asaas recusando o cancelamento: 500 e o plano continua como estava", async () => {
    responderAsaas("DELETE /subscriptions/sub_teste", () => ({ errors: [{ description: "Assinatura não encontrada (simulado)" }] }));
    const { res, logs } = await chamar(cancelar, { token: TOKEN_VALIDO });
    assert.equal(res.statusCode, 500);
    assert.ok(logs.some((l) => l.includes("Assinatura não encontrada")));
    assert.equal(banco()[0].status, "active");
  });
});
