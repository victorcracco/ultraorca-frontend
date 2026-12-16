import { createClient } from "@supabase/supabase-js";

// Plano único pago do UltraOrça. O grátis tem até FREE_MONTHLY_LIMIT orçamentos por mês.
export const PRO_PRICE = 19.9;
export const FREE_MONTHLY_LIMIT = 5;
// Dias de tolerância depois do vencimento antes de o Pro expirar sozinho.
export const GRACE_DAYS = 3;

export const ASAAS_URL = process.env.ASAAS_URL || "https://www.asaas.com/api/v3";

export function adminClient() {
  return createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

// Valida o JWT do Supabase enviado no header Authorization e devolve o usuário.
export async function userFromRequest(supabaseAdmin, req) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

// Fim do período pago: vencimento + 1 mês + tolerância.
export function periodEndFrom(dueDate) {
  const base = dueDate ? new Date(`${dueDate}T12:00:00-03:00`) : new Date();
  base.setMonth(base.getMonth() + 1);
  base.setDate(base.getDate() + GRACE_DAYS);
  return base.toISOString();
}

// Mesma regra do banco (public.is_pro_user): ativo ou cancelando, dentro do período.
export function isProSubscription(sub) {
  if (!sub) return false;
  if (!["active", "canceling"].includes(sub.status)) return false;
  if (!sub.current_period_end) return true;
  return new Date(sub.current_period_end) > new Date();
}
