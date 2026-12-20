import { randomUUID } from "node:crypto";
import { handlePreflight } from "./_cors.js";
import {
  adminClient, userFromRequest, isProSubscription, mp, mpError, siteUrl, brasiliaIso,
  PRO_PRICE, PIX_PLANS,
} from "./_lib/plan.js";

const supabaseAdmin = adminClient();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PIX_VALIDADE_MIN = 30;

// Inicia o pagamento do Pro. Nada aqui ativa o plano: quem ativa é o webhook,
// depois de conferir o pagamento direto na API do Mercado Pago.
export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== "POST") return res.status(405).end();

  const user = await userFromRequest(supabaseAdmin, req);
  if (!user) return res.status(401).json({ error: "Sessão inválida ou expirada." });

  const { method, email } = req.body || {};
  if (method !== "card" && !PIX_PLANS[method]) {
    return res.status(400).json({ error: "Forma de pagamento inválida." });
  }
  const payerEmail = (typeof email === "string" && email.trim()) || user.email || "";
  if (!EMAIL.test(payerEmail)) return res.status(400).json({ error: "E-mail inválido." });

  const { data: atual } = await supabaseAdmin
    .from("subscriptions")
    .select("status, provider, current_period_end")
    .eq("user_id", user.id)
    .maybeSingle();
  const pro = isProSubscription(atual);
  if (pro && atual.provider === "mercadopago" && atual.status === "active") {
    return res.status(409).json({ error: "Você já tem o Pro no cartão, com renovação automática." });
  }

  try {
    if (method === "card") {
      // Quem ainda tem Pro pago no Pix começa a pagar no cartão quando o Pix acabar.
      const inicio = pro && atual.current_period_end && new Date(atual.current_period_end) > new Date()
        ? atual.current_period_end
        : undefined;
      const r = await mp("/preapproval", {
        method: "POST",
        body: {
          reason: "UltraOrça Pro",
          external_reference: user.id,
          payer_email: payerEmail,
          auto_recurring: {
            frequency: 1,
            frequency_type: "months",
            transaction_amount: PRO_PRICE,
            currency_id: "BRL",
            ...(inicio ? { start_date: inicio } : {}),
          },
          back_url: `${siteUrl()}/app/subscription`,
          status: "pending",
        },
      });
      if (!r.ok || !r.data?.init_point) throw new Error(`Assinatura: ${mpError(r)}`);

      // Pendente até o webhook confirmar. Quem já é Pro (no Pix) continua como está.
      if (!pro) {
        const { error } = await supabaseAdmin.from("subscriptions").upsert(
          {
            user_id: user.id,
            status: "pending",
            plan_type: "pro",
            provider: "mercadopago",
            subscription_id: String(r.data.id),
            customer_id: null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
        if (error) throw new Error(`Supabase: ${error.message}`);
      }
      return res.status(200).json({ method, checkoutUrl: r.data.init_point });
    }

    // Pix mensal ou anual: pagamento avulso com QR Code.
    const plano = PIX_PLANS[method];
    const expiraEm = new Date(Date.now() + PIX_VALIDADE_MIN * 60 * 1000);
    const r = await mp("/v1/payments", {
      method: "POST",
      idempotencyKey: randomUUID(),
      body: {
        transaction_amount: plano.price,
        description: plano.description,
        payment_method_id: "pix",
        payer: { email: payerEmail },
        external_reference: `${user.id}:${method}`,
        date_of_expiration: brasiliaIso(expiraEm),
      },
    });
    const pix = r.data?.point_of_interaction?.transaction_data;
    if (!r.ok || !pix?.qr_code) throw new Error(`Pix: ${mpError(r)}`);

    return res.status(200).json({
      method,
      paymentId: String(r.data.id),
      qrCode: pix.qr_code,
      qrCodeBase64: pix.qr_code_base64 || null,
      ticketUrl: pix.ticket_url || null,
      expiresAt: expiraEm.toISOString(),
      amount: plano.price,
    });
  } catch (error) {
    console.error("ERRO CHECKOUT MERCADO PAGO:", error.message);
    return res.status(500).json({ error: "Não deu para abrir o pagamento. Tente de novo em instantes." });
  }
}
