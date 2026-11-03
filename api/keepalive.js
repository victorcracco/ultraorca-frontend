/* global process */
// Mantém o projeto Supabase ativo: no plano grátis ele é pausado depois de
// alguns dias sem uso do banco. A Vercel chama esta rota uma vez por dia (vercel.json).
export default async function handler(req, res) {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(500).json({ ok: false, error: "Supabase não configurado." });
  }

  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

  // Consultas leves que chegam ao Postgres; sem login, as políticas devolvem resultado vazio.
  const requests = [
    fetch(`${url}/rest/v1/budgets?select=id&limit=1`, { headers }),
    fetch(`${url}/rest/v1/rpc/get_public_budget`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_budget_id: "00000000-0000-0000-0000-000000000000" }),
    }),
    fetch(`${url}/auth/v1/health`, { headers }),
  ];

  const results = await Promise.allSettled(requests);
  const statuses = results.map((r) => (r.status === "fulfilled" ? r.value.status : 0));
  const ok = statuses.every((s) => s >= 200 && s < 300);
  if (!ok) console.error("Keepalive do Supabase falhou:", statuses);

  return res.status(ok ? 200 : 502).json({ ok, statuses });
}
