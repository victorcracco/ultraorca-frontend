import { timingSafeEqual } from "node:crypto";
import { adminClient, periodEndFrom } from "./_lib/plan.js";

const supabase = adminClient();

function tokenOk(received) {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN || "";
  if (!received || !expected) return false;
  const a = Buffer.from(String(received));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Configure o mesmo token em: Asaas > Integrações > Webhooks > Token de autenticação.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  if (!tokenOk(req.headers["asaas-access-token"])) {
    console.warn("Webhook Asaas: token inválido ou ausente.");
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { event, payment } = req.body || {};
  const subscriptionId = payment?.subscription;
  if (!subscriptionId) return res.status(200).json({ received: true });

  // A assinatura precisa ter sido criada pelo nosso checkout.
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("user_id, status")
    .eq("subscription_id", subscriptionId)
    .maybeSingle();
  if (!sub) {
    console.warn("Webhook Asaas: assinatura desconhecida", subscriptionId);
    return res.status(200).json({ received: true });
  }

  let update = null;
  if (event === "PAYMENT_CONFIRMED" || event === "PAYMENT_RECEIVED") {
    update = {
      // Quem pediu cancelamento continua "cancelando", mas com o período estendido.
      status: sub.status === "canceling" ? "canceling" : "active",
      current_period_end: periodEndFrom(payment.dueDate),
    };
  } else if (event === "PAYMENT_OVERDUE") {
    update = { status: "past_due" };
  } else if (event === "PAYMENT_REFUNDED" || event === "PAYMENT_CHARGEBACK_REQUESTED") {
    update = { status: "canceled", current_period_end: new Date().toISOString() };
  }

  if (update) {
    const { error } = await supabase
      .from("subscriptions")
      .update({ ...update, updated_at: new Date().toISOString() })
      .eq("subscription_id", subscriptionId);
    if (error) {
      console.error("Webhook Asaas, erro no Supabase:", error.message);
      return res.status(500).json({ error: "db" });
    }
  }

  return res.status(200).json({ received: true });
}
