import { createHmac, timingSafeEqual } from "node:crypto";
import { adminClient, mp, mpError, addDays, laterOf, PIX_PLANS, GRACE_DAYS } from "./_lib/plan.js";

const supabase = adminClient();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = 24 * 60 * 60 * 1000;

// O Mercado Pago assina cada notificação com a "assinatura secreta" do painel:
// x-signature: ts=<ts>,v1=<hmac>, com HMAC-SHA256 sobre "id:<data.id>;request-id:<x-request-id>;ts:<ts>;".
// O data.id vem da URL da notificação; parte ausente sai do manifesto.
export function assinaturaValida(req, secret = process.env.MP_WEBHOOK_SECRET) {
  // Um espaço ou quebra de linha colado junto com o segredo na Vercel não pode derrubar a validação.
  secret = String(secret || "").trim();
  if (!secret) return false;
  const header = String(req.headers["x-signature"] || "");
  const partes = Object.fromEntries(
    header.split(",").map((p) => p.split("=").map((s) => s.trim())).filter((p) => p.length === 2)
  );
  const { ts, v1 } = partes;
  if (!ts || !v1) return false;

  let dataId = idDaUrl(req);
  if (dataId && /^[a-z0-9]+$/i.test(dataId)) dataId = dataId.toLowerCase();
  const requestId = req.headers["x-request-id"];
  const manifesto = `${dataId ? `id:${dataId};` : ""}${requestId ? `request-id:${requestId};` : ""}ts:${ts};`;

  const esperado = Buffer.from(createHmac("sha256", secret).update(manifesto).digest("hex"));
  const recebido = Buffer.from(String(v1));
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}

function idDaUrl(req) {
  const q = req.query || {};
  if (q["data.id"]) return String(q["data.id"]);
  try {
    return new URL(req.url || "", "http://local").searchParams.get("data.id") || "";
  } catch {
    return "";
  }
}

async function linhaDoUsuario(userId) {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("user_id, status, provider, subscription_id, current_period_end")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data;
}

async function gravar(userId, campos) {
  const { error } = await supabase
    .from("subscriptions")
    .upsert({ user_id: userId, plan_type: "pro", ...campos, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw new Error(`Supabase: ${error.message}`);
}

class Ignorar extends Error {}

// Busca o recurso na API do Mercado Pago. 404 = notificação de teste ou de outro sistema.
async function buscar(path) {
  const r = await mp(path);
  if (r.status === 404) throw new Ignorar(`não encontrado: ${path}`);
  if (!r.ok) throw new Error(`Mercado Pago ${path}: ${mpError(r)}`);
  return r.data;
}

// Pix aprovado: libera 30 ou 365 dias a partir do fim do período atual (ou da aprovação).
async function pagamento(id) {
  const p = await buscar(`/v1/payments/${encodeURIComponent(id)}`);
  if (p.status !== "approved") return `pagamento ${p.status}`;
  const m = /^([0-9a-f-]{36}):(pix_month|pix_year)$/i.exec(p.external_reference || "");
  if (!m) return "pagamento que não é Pix do Pro"; // cobranças do cartão chegam por aqui também
  const [, userId, tipo] = m;
  const plano = PIX_PLANS[tipo];
  if (Number(p.transaction_amount) + 0.001 < plano.price) {
    console.warn("Webhook MP: Pix com valor abaixo do plano", p.id, p.transaction_amount);
    return "valor abaixo do plano";
  }

  const linha = await linhaDoUsuario(userId);
  if (linha?.subscription_id === String(p.id)) return "Pix já aplicado"; // notificação repetida
  if (linha?.provider === "mercadopago" && linha.status === "active") {
    console.warn("Webhook MP: Pix pago por quem já tem cartão ativo; avalie estornar", p.id);
    return "cartão ativo";
  }

  // O período atual já inclui a tolerância: tira antes de somar, para ela não acumular.
  const aprovadoEm = p.date_approved || new Date().toISOString();
  const fimAtual = ["active", "canceling"].includes(linha?.status) && linha.current_period_end
    ? addDays(linha.current_period_end, -GRACE_DAYS)
    : null;
  const base = laterOf(fimAtual, aprovadoEm);
  await gravar(userId, {
    status: "active",
    provider: "mercadopago_pix",
    subscription_id: String(p.id),
    customer_id: null,
    current_period_end: addDays(base, plano.days + GRACE_DAYS),
  });
  return `Pix aplicado (${tipo})`;
}

// Assinatura no cartão criada, pausada ou cancelada.
async function assinatura(id) {
  const pre = await buscar(`/preapproval/${encodeURIComponent(id)}`);
  const userId = pre.external_reference;
  if (!UUID.test(userId || "")) return "assinatura sem usuário";
  const linha = await linhaDoUsuario(userId);
  const mesma = linha?.subscription_id === String(pre.id);

  if (pre.status === "authorized") {
    const proxima = pre.next_payment_date ? addDays(pre.next_payment_date, GRACE_DAYS) : addDays(new Date(), 30 + GRACE_DAYS);
    // Quem tinha Pix pago não perde dias: vale o que terminar depois.
    const fimAtual = ["active", "canceling"].includes(linha?.status) ? linha.current_period_end : null;
    await gravar(userId, {
      status: mesma && linha.status === "canceling" ? "canceling" : "active",
      provider: "mercadopago",
      subscription_id: String(pre.id),
      current_period_end: laterOf(fimAtual, proxima),
    });
    return "assinatura ativa";
  }
  if (!mesma) return `assinatura ${pre.status} que não é a atual`;
  if (pre.status === "paused") {
    await gravar(userId, { status: "past_due" });
    return "assinatura pausada";
  }
  if (pre.status === "cancelled") {
    const pago = linha.current_period_end && new Date(linha.current_period_end) > new Date();
    const status = linha.status === "canceling" || (linha.status === "active" && pago) ? "canceling" : "canceled";
    await gravar(userId, { status });
    return `assinatura cancelada (${status})`;
  }
  return `assinatura ${pre.status}`;
}

// Cobrança mensal do cartão: aprovada, o período vai até a próxima cobrança + tolerância.
async function cobrancaDaAssinatura(id) {
  const fatura = await buscar(`/authorized_payments/${encodeURIComponent(id)}`);
  if (fatura.payment?.status !== "approved") return `cobrança ${fatura.payment?.status || fatura.status}`;
  const pre = await buscar(`/preapproval/${encodeURIComponent(fatura.preapproval_id)}`);
  const userId = pre.external_reference;
  if (!UUID.test(userId || "")) return "cobrança sem usuário";
  const linha = await linhaDoUsuario(userId);
  if (linha?.subscription_id !== String(pre.id)) return "cobrança de assinatura que não é a atual";

  const proxima = pre.next_payment_date
    ? addDays(pre.next_payment_date, GRACE_DAYS)
    : addDays(new Date(new Date(fatura.debit_date || Date.now()).getTime() + 30 * DAY), GRACE_DAYS);
  await gravar(userId, {
    status: linha.status === "canceling" ? "canceling" : "active",
    current_period_end: laterOf(linha.current_period_end, proxima),
  });
  return "cobrança aplicada";
}

const TRATADORES = {
  payment: pagamento,
  subscription_preapproval: assinatura,
  subscription_authorized_payment: cobrancaDaAssinatura,
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  if (!assinaturaValida(req)) {
    console.warn("Webhook MP: assinatura inválida ou ausente.");
    return res.status(401).json({ error: "Unauthorized" });
  }

  const body = req.body || {};
  const tipo = body.type || req.query?.type || req.query?.topic;
  const id = body.data?.id || idDaUrl(req);
  const tratar = TRATADORES[tipo];
  if (!tratar || !id) return res.status(200).json({ received: true });

  try {
    const resultado = await tratar(String(id));
    return res.status(200).json({ received: true, result: resultado });
  } catch (error) {
    if (error instanceof Ignorar) return res.status(200).json({ received: true, result: "ignorado" });
    // 500 faz o Mercado Pago tentar de novo mais tarde.
    console.error("Webhook MP:", tipo, id, error.message);
    return res.status(500).json({ error: "retry" });
  }
}
