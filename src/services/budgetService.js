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
