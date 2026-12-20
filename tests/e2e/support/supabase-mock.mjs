// Supabase simulado para os testes do Playwright.
// Responde às chamadas de auth, REST (PostgREST) e RPC com dados fictícios
// guardados em memória. Nada sai da máquina: o app roda com --mode localsb
// (127.0.0.1:54321) e toda requisição para esse endereço é respondida aqui.
//
// Dados fictícios existem SÓ aqui, nunca no app.

export const SUPABASE_URL = "http://127.0.0.1:54321";
export const STORAGE_KEY = "sb-127-auth-token";
export const USER_ID = "00000000-0000-4000-8000-000000000001";

const DAY = 24 * 60 * 60 * 1000;
const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}

export function fakeSession() {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24;
  const user = fakeUser();
  const access_token = `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({ sub: USER_ID, exp, role: "authenticated", email: user.email })}.teste`;
  return { access_token, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "refresh-teste", user };
}

function fakeUser() {
  return {
    id: USER_ID,
    aud: "authenticated",
    role: "authenticated",
    email: "eletricista.teste@exemplo.test",
    user_metadata: { full_name: "Carlos Teste", company_name: "Silva Elétrica (teste)", whatsapp: "(14) 99999-0000" },
    app_metadata: { provider: "email" },
    created_at: iso(90 * DAY),
  };
}

// Estados do plano (o que get_my_plan devolve).
export const PLANO_GRATIS = { is_pro: false, used_this_month: 3, free_limit: 5, status: null, current_period_end: null };
export const PLANO_PENDENTE = { ...PLANO_GRATIS, status: "pending", provider: "mercadopago" };
// current_period_end inclui 3 dias de tolerância, como o webhook grava.
const fimEm = (dias) => new Date(Date.now() + (dias + 3) * DAY).toISOString();
export const PLANO_PRO = { is_pro: true, used_this_month: 12, free_limit: 5, status: "active", provider: "mercadopago", current_period_end: fimEm(30) };
export const PLANO_PIX = { ...PLANO_PRO, provider: "mercadopago_pix", current_period_end: fimEm(20) };
export const PLANO_PIX_VENCENDO = { ...PLANO_PIX, current_period_end: fimEm(4) };

function item(description, quantity, price) {
  return { id: `it-${description.length}-${price}`, description, quantity, price };
}

// Estado inicial: plano grátis com 3 de 5 orçamentos usados no mês.
export function defaultState(overrides = {}) {
  const budgets = [
    {
      id: "b0000000-0000-4000-8000-000000000007", user_id: USER_ID, display_id: 7, client_name: "Mariana Couto",
      client_address: "Rua das Palmeiras, 120 - Centro", client_id: "c1", status: "pending", is_public: true,
      items: [item("Troca de disjuntores do quadro", 1, 380), item("Disjuntor bipolar 40A", 2, 65)],
      total: 510, layout: "modern", primary_color: "#2563eb", validity_days: 15, created_at: iso(1 * DAY),
      paid_at: null, paid_amount: null, payment_method: null,
    },
    {
      id: "b0000000-0000-4000-8000-000000000006", user_id: USER_ID, display_id: 6, client_name: "Restaurante Sabor da Serra",
      client_address: "Av. Brasil, 2450", client_id: "c2", status: "accepted", is_public: true,
      items: [item("Instalação de 6 tomadas industriais", 6, 95), item("Cabo PP 4mm (metro)", 30, 8.5)],
      total: 825, layout: "executive", primary_color: "#111827", validity_days: 30, created_at: iso(4 * DAY),
      paid_at: null, paid_amount: null, payment_method: null,
    },
    {
      id: "b0000000-0000-4000-8000-000000000005", user_id: USER_ID, display_id: 5, client_name: "José Antunes",
      client_address: "Rua Sete de Setembro, 88", client_id: "c3", status: "accepted", is_public: true,
      items: [item("Instalação de chuveiro 7500W", 1, 180)],
      total: 180, layout: "minimal", primary_color: "#16a34a", validity_days: 7, created_at: iso(9 * DAY),
      paid_at: iso(6 * DAY), paid_amount: 180, payment_method: "Pix",
    },
    {
      id: "b0000000-0000-4000-8000-000000000004", user_id: USER_ID, display_id: 4, client_name: "Condomínio Vila Rica",
      client_address: "Rua Ipê Amarelo, 300", client_id: "c4", status: "in_negotiation", is_public: false,
      items: [item("Revisão elétrica das áreas comuns", 1, 1200), item("Luminárias LED de emergência", 8, 89.9)],
      total: 1919.2, layout: "classic", primary_color: "#4f46e5", validity_days: 30, created_at: iso(20 * DAY),
      paid_at: null, paid_amount: null, payment_method: null,
    },
    {
      id: "b0000000-0000-4000-8000-000000000003", user_id: USER_ID, display_id: 3, client_name: "Ana Paula Ribeiro",
      client_address: "", client_id: "c5", status: "rejected", is_public: true,
      items: [item("Instalação de ventilador de teto", 2, 120)],
      total: 240, layout: "modern", primary_color: "#2563eb", validity_days: 15, created_at: iso(35 * DAY),
      paid_at: null, paid_amount: null, payment_method: null,
    },
    {
      id: "b0000000-0000-4000-8000-000000000002", user_id: USER_ID, display_id: 2, client_name: "Mariana Couto",
      client_address: "Rua das Palmeiras, 120 - Centro", client_id: "c1", status: "accepted", is_public: true,
      items: [item("Troca de fiação da cozinha", 1, 650)],
      total: 650, layout: "modern", primary_color: "#2563eb", validity_days: 15, created_at: iso(60 * DAY),
      paid_at: iso(55 * DAY), paid_amount: 650, payment_method: "Dinheiro",
    },
  ];

  const clients = [
    { id: "c1", user_id: USER_ID, name: "Mariana Couto", phone: "(14) 98888-1111", address: "Rua das Palmeiras, 120 - Centro", notes: "Prefere atendimento à tarde" },
    { id: "c2", user_id: USER_ID, name: "Restaurante Sabor da Serra", phone: "(14) 3222-4444", address: "Av. Brasil, 2450", notes: "" },
    { id: "c3", user_id: USER_ID, name: "José Antunes", phone: "(14) 97777-2222", address: "Rua Sete de Setembro, 88", notes: "" },
    { id: "c4", user_id: USER_ID, name: "Condomínio Vila Rica", phone: "", address: "Rua Ipê Amarelo, 300", notes: "Falar com o síndico" },
    { id: "c5", user_id: USER_ID, name: "Ana Paula Ribeiro", phone: "(14) 96666-3333", address: "", notes: "" },
  ];

  const products = [
    { id: "p1", user_id: USER_ID, name: "Visita técnica", price: 80, type: "service", created_at: iso(30 * DAY) },
    { id: "p2", user_id: USER_ID, name: "Instalação de tomada", price: 45, type: "service", created_at: iso(29 * DAY) },
    { id: "p3", user_id: USER_ID, name: "Disjuntor bipolar 40A", price: 65, type: "product", created_at: iso(28 * DAY) },
    { id: "p4", user_id: USER_ID, name: "Cabo flexível 2,5mm (metro)", price: 4.9, type: "product", created_at: iso(27 * DAY) },
  ];

  const profile = {
    id: USER_ID, company_name: "Silva Elétrica (teste)", cnpj: "", phone: "(14) 99999-0000",
    cep: "17010-000", street: "Rua Primeiro de Agosto", number: "500", neighborhood: "Centro", city: "Bauru", state: "SP",
    address: "Rua Primeiro de Agosto, 500 - Centro - Bauru/SP - CEP: 17010-000",
    logo_url: null, primary_color: "#2563eb", is_admin: false, onboarding_completed: true,
  };

  const notifications = [
    { id: "n1", user_id: USER_ID, type: "budget_accepted", message: "Restaurante Sabor da Serra aceitou o orçamento #6", budget_id: budgets[1].id, read: false, created_at: iso(2 * 60 * 60 * 1000) },
    { id: "n2", user_id: USER_ID, type: "budget_rejected", message: "Ana Paula Ribeiro recusou o orçamento #3", budget_id: budgets[4].id, read: true, created_at: iso(30 * DAY) },
  ];

  const plan = { ...PLANO_GRATIS };

  return {
    loggedIn: true,
    budgets, clients, products, profile, notifications, plan,
    ...overrides,
    // Cópia: um teste que mexe no plano não muda o de outro.
    plan: { ...(overrides.plan || plan) },
  };
}

// ---------- PostgREST mínimo ----------

function matchFilters(row, params) {
  for (const [key, raw] of params.entries()) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(key)) continue;
    const value = String(raw);
    const field = row[key];
    if (value.startsWith("eq.")) {
      const v = value.slice(3);
      if (v === "true" || v === "false") { if (String(!!field) !== v) return false; continue; }
      if (String(field ?? "") !== v) return false;
    } else if (value.startsWith("gte.")) {
      if (!(String(field) >= value.slice(4))) return false;
    } else if (value.startsWith("ilike.")) {
      const pattern = value.slice(6).replace(/\\([%_\\])/g, "$1");
      const needle = pattern.replace(/^%|%$/g, "").toLowerCase();
      const hay = String(field ?? "").toLowerCase();
      if (pattern.startsWith("%") || pattern.endsWith("%")) { if (!hay.includes(needle)) return false; }
      else if (hay !== needle) return false;
    } else if (value.startsWith("in.(")) {
      const list = value.slice(4, -1).split(",").map((s) => s.replace(/^"|"$/g, ""));
      if (!list.includes(String(field))) return false;
    }
  }
  return true;
}

function tableRows(state, table) {
  if (table === "profiles") return [state.profile];
  // A linha da assinatura acompanha o plano simulado (o app lê dela o provedor).
  if (table === "subscriptions") {
    const p = state.plan;
    return p.status ? [{ user_id: USER_ID, status: p.status, provider: p.provider ?? null, current_period_end: p.current_period_end }] : [];
  }
  return state[table] || [];
}

function withEmbeds(state, table, rows, select) {
  if (table === "clients" && select && select.includes("budgets(")) {
    return rows.map((c) => ({ ...c, budgets: state.budgets.filter((b) => b.client_id === c.id) }));
  }
  return rows;
}

function json(route, status, body, headers = {}) {
  return route.fulfill({
    status,
    contentType: "application/json",
    headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-expose-headers": "content-range", ...headers },
    body: body === undefined ? "" : JSON.stringify(body),
  });
}

let idSeq = 100;

async function handleRest(route, state, url) {
  const req = route.request();
  const method = req.method();
  const table = url.pathname.replace("/rest/v1/", "");
  const params = url.searchParams;
  const accept = req.headers()["accept"] || "";
  const prefer = req.headers()["prefer"] || "";
  const single = accept.includes("vnd.pgrst.object");

  // RPC
  if (table.startsWith("rpc/")) {
    const fn = table.slice(4);
    const body = req.postDataJSON?.() || {};
    if (fn === "get_my_plan") return json(route, 200, state.plan);
    if (fn === "get_next_display_id") return json(route, 200, Math.max(0, ...state.budgets.map((b) => b.display_id)) + 1);
    if (fn === "get_public_budget") {
      const b = state.budgets.find((x) => x.id === body.p_budget_id && x.is_public);
      if (!b) return json(route, 200, null);
      const { company_name, cnpj, phone, address, logo_url } = state.profile;
      return json(route, 200, { ...b, is_pro: state.plan.is_pro, profiles: { company_name, cnpj, phone, address, logo_url } });
    }
    if (fn === "accept_budget" || fn === "reject_budget") {
      const b = state.budgets.find((x) => x.id === body.budget_id);
      if (b) b.status = fn === "accept_budget" ? "accepted" : "rejected";
      return json(route, 200, !!b);
    }
    return json(route, 404, { message: `rpc ${fn} não simulada` });
  }

  const all = tableRows(state, table);

  if (method === "HEAD") {
    const rows = all.filter((r) => matchFilters(r, params));
    const count = prefer.includes("count=exact") ? rows.length : 0;
    return route.fulfill({ status: 200, headers: { "content-range": `0-0/${count}`, "access-control-expose-headers": "content-range" }, body: "" });
  }

  if (method === "GET") {
    let rows = all.filter((r) => matchFilters(r, params));
    rows = withEmbeds(state, table, rows, params.get("select"));
    const limit = Number(params.get("limit")) || undefined;
    if (limit) rows = rows.slice(0, limit);
    if (single) {
      if (rows.length === 0) return json(route, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" });
      return json(route, 200, rows[0]);
    }
    return json(route, 200, rows, { "content-range": `0-${Math.max(0, rows.length - 1)}/${rows.length}` });
  }

  if (method === "POST") {
    const body = req.postDataJSON();
    const inserted = (Array.isArray(body) ? body : [body]).map((row) => ({
      id: row.id || `${table.slice(0, 1)}0000000-0000-4000-8000-${String(++idSeq).padStart(12, "0")}`,
      created_at: new Date().toISOString(),
      ...row,
    }));
    if (table === "budgets" && !state.plan.is_pro && state.plan.used_this_month >= state.plan.free_limit) {
      return json(route, 400, { code: "P0001", message: "LIMITE_PLANO_GRATIS: limite de 5 orçamentos por mês no plano grátis" });
    }
    if (table === "profiles") {
      Object.assign(state.profile, inserted[0]);
      return json(route, 201, single ? state.profile : [state.profile]);
    }
    state[table] = [...inserted, ...(state[table] || [])];
    if (table === "budgets") state.plan.used_this_month += inserted.length;
    return json(route, 201, single ? inserted[0] : inserted);
  }

  if (method === "PATCH") {
    const patch = req.postDataJSON();
    const rows = all.filter((r) => matchFilters(r, params));
    rows.forEach((r) => Object.assign(r, patch));
    return json(route, 200, single ? rows[0] ?? null : rows);
  }

  if (method === "DELETE") {
    const keep = all.filter((r) => !matchFilters(r, params));
    if (table !== "profiles") state[table] = keep;
    return json(route, 204);
  }

  return json(route, 405, { message: "método não simulado" });
}

// Instala o simulador num BrowserContext do Playwright.
// Devolve o estado em memória para o teste inspecionar ou alterar.
export async function installSupabaseMock(context, overrides = {}) {
  const state = defaultState(overrides);

  if (state.loggedIn) {
    const session = fakeSession();
    await context.addInitScript(([key, value]) => {
      try { window.localStorage.setItem(key, value); } catch { /* sem storage */ }
    }, [STORAGE_KEY, JSON.stringify(session)]);
  }

  await context.route(`${SUPABASE_URL}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === "OPTIONS") return json(route, 200, {});
    if (url.pathname.startsWith("/auth/v1/user")) {
      if (!state.loggedIn) return json(route, 401, { message: "no session" });
      return json(route, 200, fakeUser());
    }
    if (url.pathname.startsWith("/auth/v1/logout")) { state.loggedIn = false; return json(route, 204); }
    if (url.pathname.startsWith("/auth/v1/token")) {
      if (!state.loggedIn) return json(route, 400, { error: "invalid_grant", error_description: "Invalid login credentials" });
      return json(route, 200, fakeSession());
    }
    if (url.pathname.startsWith("/auth/v1/")) return json(route, 200, {});
    if (url.pathname.startsWith("/rest/v1/")) return handleRest(route, state, url);
    if (url.pathname.startsWith("/storage/v1/")) return json(route, 200, { Key: "teste" });
    return route.abort();
  });

  // Realtime (websocket) fica sem servidor: o sino só não recebe novidades ao vivo.
  // Para simular o tempo real, use installRealtimeMock.
  return state;
}

// ---------- Realtime (websocket do Supabase, protocolo Phoenix vsn 2.0.0) ----------
// Mensagens de texto são arrays: [join_ref, ref, topic, event, payload].
// Devolve inserir(tabela, registro), que entrega um INSERT a todo canal inscrito nela.
export async function installRealtimeMock(context) {
  const canais = []; // { ws, topic, id, table }
  let proximoId = 1;

  await context.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
    ws.onMessage((bruto) => {
      if (typeof bruto !== "string") return;
      const [joinRef, ref, topic, event, payload] = JSON.parse(bruto);
      const responder = (response = {}) => ws.send(JSON.stringify([joinRef, ref, topic, "phx_reply", { status: "ok", response }]));
      if (event === "heartbeat") return responder();
      if (event === "phx_join") {
        const pedidos = payload?.config?.postgres_changes || [];
        const aceitos = pedidos.map((p) => ({ ...p, id: proximoId++ }));
        aceitos.forEach((a) => canais.push({ ws, topic, joinRef, id: a.id, table: a.table }));
        return responder({ postgres_changes: aceitos });
      }
      if (event === "phx_leave") {
        for (let i = canais.length - 1; i >= 0; i--) if (canais[i].topic === topic) canais.splice(i, 1);
        return responder();
      }
      if (ref) responder(); // access_token e afins
    });
  });

  const tipos = (registro) =>
    Object.entries(registro).map(([name, v]) => ({ name, type: typeof v === "boolean" ? "bool" : name.endsWith("_at") ? "timestamptz" : "text" }));

  return {
    inscritos: (table) => canais.filter((c) => c.table === table).length,
    inserir(table, registro) {
      for (const c of canais.filter((x) => x.table === table)) {
        c.ws.send(JSON.stringify([c.joinRef, null, c.topic, "postgres_changes", {
          ids: [c.id],
          data: {
            type: "INSERT", schema: "public", table, commit_timestamp: new Date().toISOString(),
            columns: tipos(registro), record: registro, errors: null,
          },
        }]));
      }
    },
  };
}
