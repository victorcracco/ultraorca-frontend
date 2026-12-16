import { supabase } from "./supabase";

async function currentUserId() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuário não logado");
  return user.id;
}

// Só dígitos; aceita com ou sem o 55 do Brasil.
export function cleanPhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

// Link do WhatsApp para o número do cliente (ou sem número, para escolher o contato).
export function whatsappLink(phone, text = "") {
  let digits = cleanPhone(phone);
  if (digits && digits.length <= 11) digits = `55${digits}`;
  const base = digits ? `https://wa.me/${digits}` : "https://wa.me/";
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

// Lista os clientes com os orçamentos de cada um (para histórico e totais).
export async function listClients() {
  const userId = await currentUserId();
  const { data, error } = await supabase
    .from("clients")
    .select("*, budgets(id, display_id, total, status, created_at, paid_at, paid_amount)")
    .eq("user_id", userId)
    .order("name", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function searchClients(term) {
  const userId = await currentUserId();
  const safe = String(term || "").replace(/[%_\\]/g, (c) => `\\${c}`).trim();
  if (!safe) return [];
  const { data } = await supabase
    .from("clients")
    .select("id, name, phone, address")
    .eq("user_id", userId)
    .ilike("name", `%${safe}%`)
    .order("name")
    .limit(8);
  return data || [];
}

// Devolve o id do cliente com esse nome; cria se não existir.
// Atualiza telefone e endereço quando vierem preenchidos.
export async function ensureClient({ name, phone = "", address = "" }) {
  const cleanName = String(name || "").trim();
  if (!cleanName) return null;
  const userId = await currentUserId();
  const safe = cleanName.replace(/[%_\\]/g, (c) => `\\${c}`);

  const { data: found } = await supabase
    .from("clients")
    .select("id, phone, address")
    .eq("user_id", userId)
    .ilike("name", safe)
    .limit(1)
    .maybeSingle();

  if (found) {
    const patch = {};
    if (phone && cleanPhone(phone) !== cleanPhone(found.phone)) patch.phone = phone;
    if (address && address !== found.address) patch.address = address;
    if (Object.keys(patch).length) {
      await supabase.from("clients").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", found.id);
    }
    return found.id;
  }

  const { data, error } = await supabase
    .from("clients")
    .insert([{ user_id: userId, name: cleanName, phone: phone || null, address: address || null }])
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function updateClient(id, fields) {
  const { error } = await supabase
    .from("clients")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteClient(id) {
  const { error } = await supabase.from("clients").delete().eq("id", id);
  if (error) throw error;
}
