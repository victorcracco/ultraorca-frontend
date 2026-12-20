import { handlePreflight } from "./_cors.js";
import { adminClient, userFromRequest, mp, mpError } from "./_lib/plan.js";

const supabaseAdmin = adminClient();

// Cancela as próximas cobranças do cartão. O Pro continua até o fim do período já pago.
export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const user = await userFromRequest(supabaseAdmin, req);
  if (!user) return res.status(401).json({ error: "Sessão inválida ou expirada." });

  const { data: sub } = await supabaseAdmin
    .from("subscriptions")
    .select("subscription_id, status, provider")
    .eq("user_id", user.id)
    .in("status", ["active", "past_due", "pending"])
    .maybeSingle();

  if (!sub) return res.status(404).json({ error: "Nenhuma assinatura ativa encontrada." });
  if (sub.provider === "mercadopago_pix") {
    return res.status(409).json({ error: "O Pix não renova sozinho: é só não pagar de novo." });
  }

  try {
    if (sub.provider === "mercadopago" && sub.subscription_id) {
      const r = await mp(`/preapproval/${encodeURIComponent(sub.subscription_id)}`, {
        method: "PUT",
        body: { status: "cancelled" },
      });
      if (!r.ok) throw new Error(`Mercado Pago: ${mpError(r)}`);
    }

    const { error } = await supabaseAdmin
      .from("subscriptions")
      .update({ status: sub.status === "active" ? "canceling" : "canceled", updated_at: new Date().toISOString() })
      .eq("user_id", user.id);
    if (error) throw error;

    return res.status(200).json({ success: true, message: "Assinatura cancelada. O Pro vale até o fim do período pago." });
  } catch (err) {
    console.error("Erro cancelamento:", err.message || err);
    return res.status(500).json({ error: "Erro ao cancelar assinatura. Tente novamente." });
  }
}
