// Asaas e Supabase simulados para testar as funções de /api sem rede.
// Troca o fetch global: toda chamada para os endereços abaixo é respondida aqui,
// e qualquer outra falha na hora. Nenhuma chave de verdade é usada.

export const SUPABASE_URL = "http://supabase.teste";
export const ASAAS_URL = "http://asaas.teste/v3";
export const WEBHOOK_TOKEN = "token-webhook-teste";
export const USER = { id: "00000000-0000-4000-8000-000000000001", email: "eletricista.teste@exemplo.test" };
export const TOKEN_VALIDO = "jwt-de-teste";
// CPF de exemplo com dígitos verificadores certos (123.456.789-09), só para teste.
export const CPF_TESTE = "123.456.789-09";

// As funções leem o ambiente quando são importadas: isto precisa vir antes.
process.env.SUPABASE_URL = SUPABASE_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-de-teste";
process.env.ASAAS_URL = ASAAS_URL;
process.env.ASAAS_API_KEY = "chave-asaas-de-teste";
process.env.ASAAS_WEBHOOK_TOKEN = WEBHOOK_TOKEN;

const estado = {
  subscriptions: [],
  chamadasAsaas: [],
  falhaNoBanco: false,
  asaas: {},
};

const HOJE = () => new Date().toISOString().split("T")[0];

// Respostas padrão do Asaas; cada teste pode trocar uma delas.
function asaasPadrao() {
  return {
    "POST /customers": () => ({ id: "cus_teste" }),
    "GET /customers": () => ({ data: [{ id: "cus_existente" }] }),
    "POST /subscriptions": () => ({ id: "sub_teste" }),
    "GET /subscriptions/sub_teste/payments": () => ({ data: [{ invoiceUrl: "https://sandbox.asaas.com/i/teste", dueDate: HOJE() }] }),
    "DELETE /subscriptions/sub_teste": () => ({ deleted: true, id: "sub_teste" }),
  };
}

export function reiniciar({ subscriptions = [] } = {}) {
  estado.subscriptions = subscriptions.map((s) => ({ ...s }));
  estado.chamadasAsaas = [];
  estado.falhaNoBanco = false;
  estado.asaas = asaasPadrao();
  return estado;
}

export function responderAsaas(rota, fn) {
  estado.asaas[rota] = fn;
}

export const banco = () => estado.subscriptions;
export const chamadasAsaas = () => estado.chamadasAsaas;
export function falharBanco() {
  estado.falhaNoBanco = true;
}

function resposta(status, corpo) {
  return new Response(corpo === undefined ? null : JSON.stringify(corpo), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// PostgREST mínimo: eq. e in.() bastam para as funções de assinatura.
function filtrar(linhas, params) {
  return linhas.filter((linha) => {
    for (const [campo, valor] of params.entries()) {
      if (["select", "on_conflict", "limit", "order"].includes(campo)) continue;
      if (valor.startsWith("eq.") && String(linha[campo] ?? "") !== valor.slice(3)) return false;
      if (valor.startsWith("in.(")) {
        const lista = valor.slice(4, -1).split(",").map((v) => v.replace(/^"|"$/g, ""));
        if (!lista.includes(String(linha[campo]))) return false;
      }
    }
    return true;
  });
}

function supabaseRest(url, method, headers, corpo) {
  const tabela = url.pathname.replace("/rest/v1/", "");
  if (tabela !== "subscriptions") return resposta(404, { message: `tabela ${tabela} não simulada` });
  if (estado.falhaNoBanco && method !== "GET") return resposta(500, { message: "banco fora do ar (simulado)" });

  const objeto = (headers.get("accept") || "").includes("vnd.pgrst.object");
  if (method === "GET") {
    const linhas = filtrar(estado.subscriptions, url.searchParams);
    if (objeto) return linhas.length === 1 ? resposta(200, linhas[0]) : resposta(406, { code: "PGRST116", message: "0 ou várias linhas" });
    return resposta(200, linhas);
  }
  if (method === "POST") {
    // upsert com on_conflict=user_id
    const chave = url.searchParams.get("on_conflict") || "id";
    for (const linha of Array.isArray(corpo) ? corpo : [corpo]) {
      const existente = estado.subscriptions.find((s) => s[chave] === linha[chave]);
      if (existente) Object.assign(existente, linha);
      else estado.subscriptions.push({ ...linha });
    }
    return resposta(201);
  }
  if (method === "PATCH") {
    filtrar(estado.subscriptions, url.searchParams).forEach((linha) => Object.assign(linha, corpo));
    return resposta(204);
  }
  return resposta(405, { message: "método não simulado" });
}

globalThis.fetch = async (entrada, init = {}) => {
  const url = new URL(typeof entrada === "string" ? entrada : entrada.url);
  const method = (init.method || entrada.method || "GET").toUpperCase();
  const headers = new Headers(init.headers || entrada.headers);
  const corpo = init.body ? JSON.parse(init.body) : undefined;

  if (url.origin === SUPABASE_URL) {
    if (url.pathname === "/auth/v1/user") {
      const token = (headers.get("authorization") || "").replace("Bearer ", "");
      if (token !== TOKEN_VALIDO) return resposta(401, { code: 401, msg: "invalid JWT" });
      return resposta(200, { ...USER, aud: "authenticated", role: "authenticated" });
    }
    if (url.pathname.startsWith("/rest/v1/")) return supabaseRest(url, method, headers, corpo);
  }

  if (url.href.startsWith(ASAAS_URL)) {
    const caminho = url.pathname.replace(new URL(ASAAS_URL).pathname, "");
    estado.chamadasAsaas.push({ method, caminho, query: Object.fromEntries(url.searchParams), corpo, chave: headers.get("access_token") });
    const fn = estado.asaas[`${method} ${caminho}`];
    if (!fn) return resposta(404, { errors: [{ code: "not_found", description: `rota ${method} ${caminho} não simulada` }] });
    return resposta(200, fn({ corpo, query: url.searchParams }));
  }

  throw new Error(`Chamada de rede inesperada no teste: ${method} ${url.href}`);
};

// Requisição e resposta no formato que a Vercel entrega às funções.
export function requisicao({ method = "POST", token, headers = {}, body } = {}) {
  return {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body,
  };
}

export function respostaFalsa() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(nome, valor) {
      this.headers[nome.toLowerCase()] = valor;
    },
    status(codigo) {
      this.statusCode = codigo;
      return this;
    },
    json(corpo) {
      this.body = corpo;
      return this;
    },
    end() {
      return this;
    },
  };
}

// Guarda o que a função escreveu em console.error/warn sem sujar a saída do teste.
export async function capturarLogs(fn) {
  const linhas = [];
  const { error, warn } = console;
  console.error = (...a) => linhas.push(a.join(" "));
  console.warn = (...a) => linhas.push(a.join(" "));
  try {
    await fn();
  } finally {
    console.error = error;
    console.warn = warn;
  }
  return linhas;
}
