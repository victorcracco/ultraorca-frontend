import { supabase } from "./supabase";

// --- SALVAR ---
export async function saveBudget(budgetData) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuário não logado");

  // UPDATE
  if (budgetData.id) {
    const { error } = await supabase
      .from("budgets")
      .update({
        client_name: budgetData.client,
        client_address: budgetData.clientAddress,
        items: budgetData.items,
        total: budgetData.total,
        layout: budgetData.layout,
        primary_color: budgetData.primaryColor,
        validity_days: parseInt(budgetData.validityDays),
        ...(budgetData.clientId !== undefined ? { client_id: budgetData.clientId } : {}),
        updated_at: new Date(),
      })
      .eq("id", budgetData.id)
      .eq("user_id", user.id);

    if (error) throw error;
    return budgetData.id;
  }

  // INSERT — usa RPC atômica para evitar race condition no display_id
  const { data: nextDisplayId, error: rpcError } = await supabase
    .rpc("get_next_display_id", { user_uuid: user.id });

  const displayId = rpcError ? 1 : (nextDisplayId || 1);

  const { data, error } = await supabase
    .from("budgets")
    .insert([
      {
        user_id: user.id,
        display_id: displayId,
        client_name: budgetData.client,
        client_address: budgetData.clientAddress,
        items: budgetData.items,
        total: budgetData.total,
        layout: budgetData.layout,
        primary_color: budgetData.primaryColor,
        validity_days: parseInt(budgetData.validityDays),
        client_id: budgetData.clientId || null,
        status: "pending",
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data.id;
}

export async function getBudgets() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("budgets")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return [];
  return data;
}

export async function getBudgetById(id) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  // P7 FIX: filtra pelo user_id para garantir que só o dono vê seu orçamento
  const { data, error } = await supabase
    .from("budgets")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();
  if (error) return null;
  return data;
}

export async function deleteBudget(id) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");
  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw error;
}

export async function toggleBudgetPublic(id, isPublic) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");
  const { error } = await supabase
    .from("budgets")
    .update({ is_public: isPublic })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw error;
}

// Aceita um orçamento públio via RPC (sem autenticação necessária)
export async function acceptBudget(id) {
  const { data, error } = await supabase.rpc("accept_budget", { budget_id: id });
  if (error) throw error;
  return data; // true se aceitou, false se já estava aceito ou não encontrado
}

// Recusa um orçamento público via RPC (sem autenticação necessária)
export async function rejectBudget(id) {
  const { data, error } = await supabase.rpc("reject_budget", { budget_id: id });
  if (error) throw error;
  return data;
}

export async function updateBudgetStatus(id, status) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");
  const { error } = await supabase
    .from("budgets")
    .update({ status })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw error;
}

export async function duplicateBudget(id) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");

  const { data: original, error: fetchError } = await supabase
    .from("budgets")
    .select("client_name, client_address, items, total, layout, primary_color, validity_days")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();
  if (fetchError) throw fetchError;

  const { data: nextDisplayId } = await supabase
    .rpc("get_next_display_id", { user_uuid: user.id });

  const { data, error } = await supabase
    .from("budgets")
    .insert([{
      user_id: user.id,
      display_id: nextDisplayId || 1,
      client_name: `${original.client_name} (Cópia)`,
      client_address: original.client_address,
      items: original.items,
      total: original.total,
      layout: original.layout,
      primary_color: original.primary_color,
      validity_days: original.validity_days,
    }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Busca um orçamento público por ID (sem autenticação).
// A função do banco devolve só este orçamento e os dados de exibição da empresa.
export async function getPublicBudget(id) {
  const { data, error } = await supabase.rpc("get_public_budget", { p_budget_id: id });
  if (error) return null;
  return data;
}

// --- PLANO ---
export const FREE_MONTHLY_LIMIT = 5;
export const PRO_PRICE = 19.9; // cartão mensal e Pix de 30 dias
export const PRO_ANNUAL_PRICE = 199; // Pix de 12 meses
// O período gravado inclui 3 dias de tolerância depois do vencimento (igual a api/_lib/plan.js).
export const GRACE_DAYS = 3;

// Plano e uso do mês, calculados no banco (função get_my_plan).
// provider diz como o Pro foi pago: "mercadopago" (cartão), "mercadopago_pix" ou "stripe" (antigo).
export async function getMyPlan() {
  const [{ data, error }, { data: { session } = {} }] = await Promise.all([
    supabase.rpc("get_my_plan"),
    supabase.auth.getSession(),
  ]);
  if (error || !data) {
    return { is_pro: false, used_this_month: 0, free_limit: FREE_MONTHLY_LIMIT, status: null, current_period_end: null, provider: null };
  }
  let provider = null;
  const user = session?.user;
  if (user && data.status) {
    const { data: sub } = await supabase.from("subscriptions").select("provider").eq("user_id", user.id).maybeSingle();
    provider = sub?.provider || null;
  }
  return { ...data, provider };
}

// Dia em que o Pro pago vence (sem a tolerância) e quantos dias faltam.
export function proPaidUntil(plan) {
  if (!plan?.current_period_end) return null;
  return new Date(new Date(plan.current_period_end).getTime() - GRACE_DAYS * 24 * 60 * 60 * 1000);
}
export function proDaysLeft(plan) {
  const ate = proPaidUntil(plan);
  if (!ate) return null;
  return Math.ceil((ate.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}

// O banco recusa o 6º orçamento do mês no plano grátis com esta mensagem.
export function isFreeLimitError(error) {
  return String(error?.message || error || "").includes("LIMITE_PLANO_GRATIS");
}

// --- PAGAMENTO RECEBIDO ---
export const PAYMENT_METHODS = ["Pix", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Transferência", "Boleto"];

export async function markBudgetPaid(id, { amount, method, date }) {
  const paidAt = date ? new Date(`${date}T12:00:00-03:00`).toISOString() : new Date().toISOString();
  const { data, error } = await supabase
    .from("budgets")
    .update({ paid_at: paidAt, paid_amount: Number(amount) || 0, payment_method: method || null, updated_at: new Date() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function unmarkBudgetPaid(id) {
  const { data, error } = await supabase
    .from("budgets")
    .update({ paid_at: null, paid_amount: null, payment_method: null, updated_at: new Date() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}
