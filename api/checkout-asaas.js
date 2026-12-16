import { handlePreflight } from "./_cors.js";
import { adminClient, userFromRequest, isProSubscription, PRO_PRICE, ASAAS_URL } from "./_lib/plan.js";

const supabaseAdmin = adminClient();

async function asaas(path, options = {}) {
  const response = await fetch(`${ASAAS_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", access_token: process.env.ASAAS_API_KEY },
  });
  return response.json();
}

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== "POST") return res.status(405).end();

  const user = await userFromRequest(supabaseAdmin, req);
  if (!user) return res.status(401).json({ error: "Sessão inválida ou expirada." });

  const { name, cpf, email, paymentMethod } = req.body || {};

  if (!name || typeof name !== "string" || name.trim().length < 3) {
    return res.status(400).json({ error: "Nome inválido." });
  }
  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "E-mail inválido." });
  }
  const cpfClean = typeof cpf === "string" ? cpf.replace(/\D/g, "") : "";
  if (cpfClean.length !== 11 || /^(\d)\1{10}$/.test(cpfClean)) {
    return res.status(400).json({ error: "CPF inválido." });
  }
  const billingType = ["CREDIT_CARD", "PIX"].includes(paymentMethod) ? paymentMethod : "PIX";

  // Quem já é Pro não gera outra assinatura.
  const { data: existing } = await supabaseAdmin
    .from("subscriptions")
    .select("status, current_period_end")
    .eq("user_id", user.id)
    .maybeSingle();
  if (isProSubscription(existing)) {
    return res.status(409).json({ error: "Você já tem o plano Pro ativo." });
  }

  try {
    // 1. Cliente no Asaas (reaproveita se o e-mail já existir)
    let customerId = null;
    const created = await asaas("/customers", {
      method: "POST",
      body: JSON.stringify({ name: name.trim(), cpfCnpj: cpfClean, email, externalReference: user.id }),
    });
    if (created.errors) {
      const found = await asaas(`/customers?email=${encodeURIComponent(email)}`);
      customerId = found?.data?.[0]?.id || null;
      if (!customerId) throw new Error(`Cliente Asaas: ${created.errors[0].description}`);
    } else {
      customerId = created.id;
    }

    // 2. Assinatura mensal do Pro
    const sub = await asaas("/subscriptions", {
      method: "POST",
      body: JSON.stringify({
        customer: customerId,
        billingType,
        value: PRO_PRICE,
        nextDueDate: new Date().toISOString().split("T")[0],
        cycle: "MONTHLY",
        description: "Plano Pro - UltraOrça",
        externalReference: user.id,
      }),
    });
    if (sub.errors) throw new Error(`Assinatura Asaas: ${sub.errors[0].description}`);

    // 3. Registra a assinatura como pendente; o webhook ativa quando o pagamento cair.
    const { error: dbError } = await supabaseAdmin.from("subscriptions").upsert(
      {
        user_id: user.id,
        customer_id: customerId,
        subscription_id: sub.id,
        status: "pending",
        plan_type: "pro",
        provider: "asaas",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (dbError) throw new Error(`Supabase: ${dbError.message}`);

    // 4. Link da primeira cobrança
    const payments = await asaas(`/subscriptions/${sub.id}/payments`);
    const invoiceUrl = payments?.data?.[0]?.invoiceUrl;
    if (!invoiceUrl) throw new Error("Assinatura criada, mas nenhuma cobrança foi gerada.");

    return res.status(200).json({ invoiceUrl });
  } catch (error) {
    console.error("ERRO CHECKOUT ASAAS:", error.message);
    return res.status(500).json({ error: "Erro ao processar pagamento. Tente novamente." });
  }
}
