import { createClient } from "@supabase/supabase-js";

// Plano único pago do UltraOrça. O grátis tem até FREE_MONTHLY_LIMIT orçamentos por mês.
export const PRO_PRICE = 19.9; // cartão (renova sozinho) e Pix mensal
export const PRO_PIX_MONTH_DAYS = 30;
export const PRO_ANNUAL_PRICE = 199; // Pix anual
export const PRO_ANNUAL_DAYS = 365;
export const FREE_MONTHLY_LIMIT = 5;
// Dias de tolerância depois do vencimento antes de o Pro expirar sozinho.
export const GRACE_DAYS = 3;

// Pix é pagamento avulso: cada um libera um período, sem renovação automática.
export const PIX_PLANS = {
  pix_month: { price: PRO_PRICE, days: PRO_PIX_MONTH_DAYS, description: "UltraOrça Pro - 30 dias (Pix)" },
  pix_year: { price: PRO_ANNUAL_PRICE, days: PRO_ANNUAL_DAYS, description: "UltraOrça Pro - 12 meses (Pix)" },
};

export const MP_API = process.env.MP_API_URL || "https://api.mercadopago.com";

const DAY = 24 * 60 * 60 * 1000;

// Endereço do site para o retorno do Mercado Pago (no Preview da Vercel, o próprio Preview).
export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "https://www.ultraorca.com.br";
}

export function adminClient() {
  return createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

// Chamada à API do Mercado Pago com o Access Token do servidor.
export async function mp(path, { method = "GET", body, idempotencyKey } = {}) {
  const response = await fetch(`${MP_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN?.trim()}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

// Motivo legível de um erro do Mercado Pago, para o log.
export function mpError({ status, data }) {
  const cause = Array.isArray(data?.cause) && data.cause[0] ? ` (${data.cause[0].code}: ${data.cause[0].description})` : "";
  return `HTTP ${status} ${data?.error || ""} ${data?.message || ""}${cause}`.replace(/\s+/g, " ").trim();
}

// Valida o JWT do Supabase enviado no header Authorization e devolve o usuário.
export async function userFromRequest(supabaseAdmin, req) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * DAY).toISOString();
}

export function laterOf(a, b) {
  if (!a) return b;
  if (!b) return a;
  return new Date(a) > new Date(b) ? a : b;
}

// Data no fuso de Brasília no formato que o Mercado Pago aceita: 2026-12-19T15:30:00.000-03:00
export function brasiliaIso(date) {
  const local = new Date(new Date(date).getTime() - 3 * 60 * 60 * 1000);
  return `${local.toISOString().slice(0, 23)}-03:00`;
}

// Mesma regra do banco (public.is_pro_user): ativo ou cancelando, dentro do período.
export function isProSubscription(sub) {
  if (!sub) return false;
  if (!["active", "canceling"].includes(sub.status)) return false;
  if (!sub.current_period_end) return true;
  return new Date(sub.current_period_end) > new Date();
}
