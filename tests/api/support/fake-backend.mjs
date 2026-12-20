// Mercado Pago e Supabase simulados para testar as funções de /api sem rede.
// Troca o fetch global: toda chamada para os endereços abaixo é respondida aqui,
// e qualquer outra falha na hora. Nenhuma chave de verdade é usada.
import { createHmac } from "node:crypto";

export const SUPABASE_URL = "http://supabase.teste";
export const MP_URL = "http://mercadopago.teste";
export const WEBHOOK_SECRET = "segredo-webhook-de-teste";
export const USER = { id: "00000000-0000-4000-8000-000000000001", email: "eletricista.teste@exemplo.test" };
export const TOKEN_VALIDO = "jwt-de-teste";

// As funções leem o ambiente quando são importadas: isto precisa vir antes.
process.env.SUPABASE_URL = SUPABASE_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-de-teste";
process.env.MP_API_URL = MP_URL;
process.env.MP_ACCESS_TOKEN = "token-mp-de-teste";
process.env.MP_WEBHOOK_SECRET = WEBHOOK_SECRET;
delete process.env.SITE_URL;
delete process.env.VERCEL_ENV;
delete process.env.VERCEL_URL;

export const INIT_POINT = "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=pre_teste";

const estado = {
  subscriptions: [],
  chamadasMp: [],
  falhaNoBanco: false,
  mp: {},
  pagamentos: {},
  assinaturas: {},
  faturas: {},
  falhaNoMp: false,
};

function mpPadrao() {
  return {
    "POST /preapproval": () => ({ id: "pre_teste", init_point: INIT_POINT, status: "pending" }),
    "POST /v1/payments": ({ corpo }) => ({
      id: 2001,
      status: "pending",
      transaction_amount: corpo.transaction_amount,
      point_of_interaction: {
        transaction_data: {
          qr_code: "00020126580014br.gov.bcb.pix-de-teste",
          qr_code_base64: "iVBORw0KGgo-de-teste",
          ticket_url: "https://www.mercadopago.com.br/payments/2001/ticket",
        },
      },
    }),
    "PUT /preapproval/pre_teste": ({ corpo }) => ({ id: "pre_teste", status: corpo.status }),
  };
}

export function reiniciar({ subscriptions = [], pagamentos = {}, assinaturas = {}, faturas = {} } = {}) {
  estado.subscriptions = subscriptions.map((s) => ({ ...s }));
  estado.chamadasMp = [];
  estado.falhaNoBanco = false;
  estado.falhaNoMp = false;
  estado.mp = mpPadrao();
  estado.pagamentos = pagamentos;
  estado.assinaturas = assinaturas;
  estado.faturas = faturas;
  return estado;
}

// Troca a resposta de uma rota: fn recebe { corpo } e devolve [status, corpo] ou só o corpo (200).
export function responderMp(rota, fn) {
  estado.mp[rota] = fn;
}

export const banco = () => estado.subscriptions;
export const chamadasMp = () => estado.chamadasMp;
export const falharBanco = () => { estado.falhaNoBanco = true; };
export const falharMp = () => { estado.falhaNoMp = true; };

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
  if (estado.falhaNoBanco) return resposta(500, { message: "banco fora do ar (simulado)" });

  const objeto = (headers.get("accept") || "").includes("vnd.pgrst.object");
  if (method === "GET") {
    const linhas = filtrar(estado.subscriptions, url.searchParams);
    if (objeto) return linhas.length === 1 ? resposta(200, linhas[0]) : resposta(406, { code: "PGRST116", message: "0 ou várias linhas" });
    return resposta(200, linhas);
  }
  if (method === "POST") {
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

function mercadoPago(url, method, headers, corpo) {
  const caminho = url.pathname;
  estado.chamadasMp.push({
    method, caminho, corpo,
    auth: headers.get("authorization"),
    idempotencia: headers.get("x-idempotency-key"),
  });
  if (estado.falhaNoMp) return resposta(500, { message: "internal_error", error: "simulado" });

  const fn = estado.mp[`${method} ${caminho}`];
  if (fn) {
    const r = fn({ corpo });
    return Array.isArray(r) ? resposta(r[0], r[1]) : resposta(200, r);
  }
  if (method === "GET") {
    const [, recurso, id] = /^\/(v1\/payments|preapproval|authorized_payments)\/(.+)$/.exec(caminho) || [];
    const mapa = { "v1/payments": estado.pagamentos, preapproval: estado.assinaturas, authorized_payments: estado.faturas }[recurso];
    if (mapa && mapa[id]) return resposta(200, mapa[id]);
  }
  return resposta(404, { message: "resource not found", error: "not_found", status: 404 });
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
  if (url.origin === MP_URL) return mercadoPago(url, method, headers, corpo);

  throw new Error(`Chamada de rede inesperada no teste: ${method} ${url.href}`);
};

// Requisição e resposta no formato que a Vercel entrega às funções.
export function requisicao({ method = "POST", token, headers = {}, body, query = {} } = {}) {
  const qs = new URLSearchParams(query).toString();
  return {
    method,
    url: `/api/teste${qs ? `?${qs}` : ""}`,
    query,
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

// Cabeçalhos de uma notificação assinada como o Mercado Pago faz.
export function assinar({ dataId, requestId = "req-teste-1", ts = "1766150000", segredo = WEBHOOK_SECRET } = {}) {
  let id = dataId;
  if (id && /^[a-z0-9]+$/i.test(id)) id = id.toLowerCase();
  const manifesto = `${id ? `id:${id};` : ""}${requestId ? `request-id:${requestId};` : ""}ts:${ts};`;
  const v1 = createHmac("sha256", segredo).update(manifesto).digest("hex");
  return { "x-signature": `ts=${ts},v1=${v1}`, ...(requestId ? { "x-request-id": requestId } : {}) };
}

// Notificação completa (cabeçalhos, URL e corpo) de um tipo e id.
export function notificacao(tipo, id, opcoes = {}) {
  return {
    headers: assinar({ dataId: String(id), ...opcoes }),
    query: { "data.id": String(id), type: tipo },
    body: { type: tipo, action: `${tipo}.updated`, data: { id: String(id) } },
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
