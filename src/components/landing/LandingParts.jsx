import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  Plus,
  X,
} from "lucide-react";
import Button from "../Button";
import StatusBadge from "../StatusBadge";
import BrandMark from "../icons/BrandMark";
import WhatsAppIcon from "../icons/WhatsAppIcon";
import DevStarterCredit from "../DevStarterCredit";
import { linkSuporte } from "../navigation";
import { cx } from "../../utils/cx";

// Peças das duas landings ("/" e "/comecar"). Regras de pré-renderização:
// nada de window, document ou localStorage durante o render; o que usa o
// navegador fica dentro de useEffect, e a página já nasce completa sem JS.

// Mesma coluna em todas as faixas: bordas esquerda e direita iguais
const WRAP =
  "wrap mx-auto w-[calc(100%-2.5rem)] max-w-[1200px] sm:w-[calc(100%-4rem)] lg:w-[calc(100%-6rem)]";
// Duas colunas: a da direita sempre começa na coluna 7 de 12 (mesma linha em todas as seções)
const SPLIT = "grid items-start gap-12 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-0";
const ESQ = "lg:col-span-6";
const DIR = "lg:col-span-6 lg:col-start-7";
// Cada seção ocupa pelo menos uma tela inteira e começa pelo título
const SECTION =
  "relative flex min-h-[100svh] flex-col pb-20 pt-24 lg:pb-20 lg:pt-[120px]";

const ACAO = "Criar conta grátis";
const FATO = "5 orçamentos grátis por mês, sem cartão";

// ---------------------------------------------------------------------------
// Cabeçalho
// ---------------------------------------------------------------------------
const LINKS = [
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#precos", label: "Preços" },
  { href: "#duvidas", label: "Dúvidas" },
];

function Marca() {
  return (
    <Link
      to="/"
      className="inline-flex min-h-touch items-center gap-2 rounded-field text-title font-extrabold text-ink"
    >
      <BrandMark
        size={26}
        paper="rgb(var(--c-ink))"
        ink="rgb(var(--c-surface))"
      />
      UltraOrça
    </Link>
  );
}

export function SiteHeader({ minimal = false }) {
  return (
    <header className="nav fixed inset-x-0 top-0 z-header border-b border-line/70 bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/80">
      <a
        href="#conteudo"
        className="sr-only rounded-control bg-ink px-4 py-3 font-bold text-surface focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-toast"
      >
        Pular para o conteúdo
      </a>
      <div
        className={cx(
          WRAP,
          "flex h-16 items-center justify-between gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]",
        )}
      >
        <div className="justify-self-start">
          <Marca />
        </div>
        {!minimal && (
          <nav
            aria-label="Seções da página"
            className="hidden items-center gap-1 lg:flex"
          >
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="inline-flex min-h-touch items-center rounded-field px-3 text-label text-ink-soft transition-colors duration-fast hover:text-ink"
              >
                {l.label}
              </a>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-2 justify-self-end">
          {!minimal && (
            <Button
              to="/login"
              variant="secondary"
              size="sm"
              className="sm:border-transparent sm:bg-transparent sm:hover:bg-ink/5"
            >
              Entrar
            </Button>
          )}
          <Button
            to="/register"
            size="sm"
            iconRight={ArrowRight}
            className={minimal ? undefined : "hidden sm:inline-flex"}
          >
            {ACAO}
          </Button>
        </div>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Herói: título centrado sobre a janela do app
// ---------------------------------------------------------------------------
const LINHAS = [
  {
    nome: "Mariana Couto",
    n: 128,
    data: "16/12",
    valor: "R$ 355,00",
    status: "pending",
    vira: true,
  },
  {
    nome: "Restaurante Sabor da Serra",
    n: 127,
    data: "12/12",
    valor: "R$ 825,00",
    status: "accepted",
  },
  {
    nome: "José Antunes",
    n: 126,
    data: "07/12",
    valor: "R$ 180,00",
    status: "accepted",
    paid: true,
  },
  {
    nome: "Condomínio Vila Rica",
    n: 125,
    data: "26/11",
    valor: "R$ 1.919,20",
    status: "in_negotiation",
  },
  {
    nome: "Ana Paula Ribeiro",
    n: 124,
    data: "11/11",
    valor: "R$ 240,00",
    status: "rejected",
  },
];

const ITENS_ELETRICA = [
  { desc: "Troca de disjuntor 40 A", qtd: "1 × R$ 85,00", total: "R$ 85,00" },
  { desc: "Instalação de chuveiro", qtd: "1 × R$ 120,00", total: "R$ 120,00" },
  { desc: "Tomada 20 A com caixa", qtd: "3 × R$ 50,00", total: "R$ 150,00" },
];

// Status que passa de Aguardando a Aceito uma vez, sem mudar de tamanho
function StatusQueVira({ className, fim = false }) {
  return (
    <span
      className={cx(
        "grid",
        fim ? "justify-items-end" : "justify-items-start",
        className,
      )}
    >
      <StatusBadge
        status="pending"
        className="swap-out col-start-1 row-start-1"
      />
      <StatusBadge
        status="accepted"
        className="swap-in col-start-1 row-start-1"
      />
    </span>
  );
}

function OrcamentoAberto() {
  return (
    <div className="w-full max-w-[460px] self-start drop-shadow-[0_10px_22px_rgba(15,27,23,0.14)]">
      <div className="slip px-4 pb-6 pt-5 sm:px-7">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-field bg-accent text-label font-extrabold text-surface">
              SE
            </span>
            <div className="min-w-0">
              <p className="truncate text-label font-bold text-ink">
                Silva Elétrica
              </p>
              <p className="truncate text-caption text-ink-soft">
                Instalações e reparos
              </p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-caption text-ink-soft">Orçamento</p>
            <p className="num text-label font-bold text-ink">Nº 128</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-y border-dashed border-line py-3">
          <div className="min-w-0">
            <p className="text-caption text-ink-soft">Para</p>
            <p className="truncate text-body font-bold text-ink">
              Mariana Couto
            </p>
          </div>
          <StatusQueVira fim />
        </div>
        <ul className="mt-1">
          {ITENS_ELETRICA.map((i) => (
            <li
              key={i.desc}
              className="rule-dashed flex items-baseline justify-between gap-3 py-2.5"
            >
              <span className="min-w-0">
                <span className="block text-body text-ink">{i.desc}</span>
                <span className="num block text-caption text-ink-soft">
                  {i.qtd}
                </span>
              </span>
              <span className="num shrink-0 text-body text-ink">{i.total}</span>
            </li>
          ))}
        </ul>
        <div className="mt-1 flex items-baseline justify-between border-t-2 border-ink pt-3">
          <span className="text-title text-ink">Total</span>
          <span className="num text-amount-lg text-ink">R$ 355,00</span>
        </div>
        <span className="mt-5 flex min-h-control items-center justify-center rounded-control bg-ink px-5 font-bold text-surface">
          Registrar pagamento
        </span>
      </div>
    </div>
  );
}

function JanelaDoApp() {
  return (
    <div
      role="img"
      data-ui=""
      aria-label="Tela do UltraOrça: a lista de orçamentos e o orçamento Nº 128, de R$ 355,00, que a cliente Mariana Couto aceitou pelo link."
      className="enter fade-foot relative flex flex-1 overflow-hidden rounded-t-[20px] border border-b-0 border-line bg-canvas-deep px-2 pt-2 sm:px-8 sm:pt-8"
      style={{ "--i": 4 }}
    >
      <div
        aria-hidden="true"
        className="flex w-full overflow-hidden rounded-t-[14px] border border-b-0 border-line bg-surface"
      >
        <div className="hidden w-[340px] shrink-0 border-r border-line md:block">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="text-title text-ink">Orçamentos</span>
            <span className="inline-flex h-9 items-center gap-1.5 rounded-control bg-accent px-3 text-label text-surface">
              <Plus size={18} strokeWidth={2.25} aria-hidden="true" />
              Criar
            </span>
          </div>
          <ul>
            {LINHAS.map((l) => (
              <li
                key={l.n}
                className={cx(
                  "border-b border-dashed border-line px-5 py-3",
                  l.vira &&
                    "bg-accent-soft/40 shadow-[inset_3px_0_0_rgb(var(--c-accent))]",
                )}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-label font-bold text-ink">
                    {l.nome}
                  </span>
                  <span className="num shrink-0 text-label text-ink">
                    {l.valor}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="num text-caption text-ink-soft">
                    Nº {l.n} · {l.data}
                  </span>
                  {l.vira ? (
                    <StatusQueVira />
                  ) : (
                    <StatusBadge status={l.status} paid={l.paid} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-1 justify-center bg-canvas px-2 pt-3 sm:px-8 sm:pt-8">
          <OrcamentoAberto />
        </div>
      </div>
    </div>
  );
}

export function Hero({ title, lead, comoFunciona = true }) {
  return (
    <section
      aria-labelledby="hero-titulo"
      data-enter=""
      className="hero flex h-[100svh] min-h-[640px] flex-col overflow-hidden pb-6 pt-[6.5rem] sm:pt-[7.5rem] lg:pt-32"
    >
      <div className={cx(WRAP, "flex min-h-0 flex-1 flex-col")}>
        <div className="hero-text flex flex-col items-center text-center">
          <p
            className="enter inline-flex min-h-8 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-caption font-bold text-ink"
            style={{ "--i": 0 }}
          >
            <Check
              size={16}
              strokeWidth={2.5}
              className="text-accent"
              aria-hidden="true"
            />
            {FATO}
          </p>
          <h1
            id="hero-titulo"
            className="enter mt-5 max-w-[16ch] text-balance text-hero text-ink"
            style={{ "--i": 1 }}
          >
            {title}
          </h1>
          <p
            className="enter mt-5 max-w-[48ch] text-balance text-lead text-ink-soft"
            style={{ "--i": 2 }}
          >
            {lead}
          </p>
          <div
            className="enter mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
            style={{ "--i": 3 }}
          >
            <Button to="/register" size="lg" iconRight={ArrowRight}>
              {ACAO}
            </Button>
            {comoFunciona && (
              <Button href="#como-funciona" size="lg" variant="secondary">
                Ver como funciona
              </Button>
            )}
          </div>
        </div>
        <div className="mt-8 flex min-h-[220px] flex-1 overflow-hidden lg:mt-12">
          <JanelaDoApp />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Como funciona: faixa escura com a conversa no WhatsApp
// ---------------------------------------------------------------------------
const PASSOS = [
  {
    titulo: "Monte o orçamento",
    texto:
      "Escolha o cliente e puxe os serviços do seu catálogo. O total sai somado.",
  },
  {
    titulo: "Envie no WhatsApp",
    texto: "O cliente recebe o link do orçamento e o PDF com a sua logo.",
  },
  {
    titulo: "O cliente aceita pelo link",
    texto: "Ele toca em Aceitar ou Recusar, e o aviso chega no seu app.",
  },
  {
    titulo: "Registre o pagamento",
    texto: "Marque como ele pagou e gere o recibo em PDF para mandar de volta.",
  },
];

function Balao({ de, children, hora, lido }) {
  const meu = de === "eu";
  return (
    <div className={cx("flex", meu ? "justify-end" : "justify-start")}>
      <div
        className={cx(
          "max-w-[86%] rounded-[14px] px-3 pb-1.5 pt-2 text-[0.9375rem] leading-snug text-ink",
          meu
            ? "rounded-tr-[4px] bg-accent-soft"
            : "rounded-tl-[4px] bg-surface",
        )}
      >
        {children}
        <span className="num mt-1 block text-right text-[0.8125rem] text-ink-soft">
          {hora}
          {lido && " ✓✓"}
        </span>
      </div>
    </div>
  );
}

function ConversaWhatsApp() {
  return (
    <div
      role="img"
      data-ui=""
      aria-label="Conversa no WhatsApp: a Silva Elétrica manda o link do orçamento Nº 128 e a cliente Mariana Couto responde que aceitou."
      className="mx-auto w-full max-w-[360px] rounded-[2.25rem] border border-surface/15 bg-ink p-2.5"
    >
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-[1.75rem] bg-canvas text-ink"
      >
        <div className="flex items-center gap-3 bg-surface px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-canvas-deep text-label font-bold text-ink">
            MC
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-label font-bold text-ink">Mariana Couto</p>
            <p className="text-caption text-ink-soft">online</p>
          </div>
          <WhatsAppIcon size={24} className="shrink-0 text-[#25D366]" />
        </div>
        <div className="space-y-2 px-3 pb-5 pt-4">
          <Balao de="eu" hora="14:02" lido>
            Oi, Mariana! Segue o orçamento da parte elétrica.
          </Balao>
          <Balao de="eu" hora="14:02" lido>
            <span className="mb-1.5 flex items-center gap-3 rounded-[10px] bg-surface p-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-ink">
                <BrandMark
                  size={22}
                  paper="rgb(var(--c-surface))"
                  ink="rgb(var(--c-ink))"
                />
              </span>
              <span className="min-w-0">
                <span className="block text-label font-bold text-ink">
                  Orçamento Nº 128
                </span>
                <span className="num block text-caption text-ink-soft">
                  Silva Elétrica · R$ 355,00
                </span>
              </span>
            </span>
            <span className="break-all text-accent-strong underline">
              ultraorca.com.br/orcamento/…
            </span>
          </Balao>
          <Balao de="ela" hora="14:20">
            Aceitei pelo link. Pode vir na quinta às 9h?
          </Balao>
        </div>
      </div>
    </div>
  );
}

export function StepsSection() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="como-titulo"
      className={cx(SECTION, "on-dark bg-ink text-surface")}
    >
      <div className={cx(WRAP, SPLIT)}>
        <div className={ESQ}>
          <h2 id="como-titulo" className="max-w-[18ch] text-section">
            Como o orçamento chega ao cliente
          </h2>
          <p className="mt-5 max-w-[46ch] text-lead text-surface/80">
            Pelo WhatsApp, que o seu cliente já usa. Ele abre o link no celular
            e não precisa baixar nada.
          </p>
          <ol className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {PASSOS.map((p, i) => (
              <li key={p.titulo} className="border-t border-surface/20 pt-5">
                <span className="num text-label text-surface/65">0{i + 1}</span>
                <h3 className="mt-1.5 text-title text-surface">{p.titulo}</h3>
                <p className="mt-2 text-body text-surface/80">{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className={cx(DIR, "flex justify-center rounded-sheet bg-surface/[0.06] px-4 py-6 lg:py-10")}>
          <ConversaWhatsApp />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Antes e depois: mensagem solta x orçamento por escrito
// ---------------------------------------------------------------------------
const ITENS_PINTURA = [
  { desc: "Pintura de sala, 32 m²", total: "R$ 640,00" },
  { desc: "Pintura de quarto, 18 m²", total: "R$ 360,00" },
  { desc: "Massa corrida em 2 paredes", total: "R$ 180,00" },
];

function Lista({ itens, bom }) {
  const Icone = bom ? Check : X;
  return (
    <ul className="mt-6 space-y-2.5">
      {itens.map((t) => (
        <li key={t} className="flex items-start gap-2.5 text-body text-ink">
          <Icone
            size={20}
            strokeWidth={2.5}
            aria-hidden="true"
            className={cx(
              "mt-0.5 shrink-0",
              bom ? "text-accent" : "text-danger",
            )}
          />
          {t}
        </li>
      ))}
    </ul>
  );
}

export function ComparisonSection() {
  return (
    <section
      aria-labelledby="comparar-titulo"
      className={cx(SECTION, "bg-surface")}
    >
      <div className={WRAP}>
        <h2 id="comparar-titulo" className="max-w-[22ch] text-section text-ink">
          Preço solto no WhatsApp ou orçamento por escrito
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="flex flex-col rounded-sheet bg-canvas p-6 sm:p-8">
            <h3 className="text-title text-ink">Mensagem solta</h3>
            <div className="mt-5 flex-1">
              <div
                role="img"
                data-ui=""
                aria-label="Mensagem no WhatsApp: oi, tá bom sim, o serviço fica em torno de 800 a 1200, depende do que precisar."
                className="max-w-[300px] rounded-[14px] rounded-tl-[4px] bg-surface px-4 pb-2 pt-3"
              >
                <p
                  aria-hidden="true"
                  className="whitespace-pre-line text-body leading-snug text-ink"
                >
                  {
                    "oi, tá bom sim\no serviço fica em torno\nde 800 a 1200, depende\ndo que precisar"
                  }
                </p>
                <p
                  aria-hidden="true"
                  className="num mt-1 text-right text-[0.8125rem] text-ink-soft"
                >
                  21:47
                </p>
              </div>
            </div>
            <Lista
              bom={false}
              itens={[
                "Sem os itens nem os valores",
                "Sem prazo de validade",
                "Sem o seu nome e CNPJ",
              ]}
            />
          </div>
          <div className="flex flex-col rounded-sheet bg-canvas p-6 sm:p-8">
            <h3 className="text-title text-ink">Orçamento do UltraOrça</h3>
            <div className="mt-5 flex-1">
              <div
                role="img"
                data-ui=""
                aria-label="Orçamento Nº 64 da Renato Alves Pinturas: três itens e total de R$ 1.180,00, válido por 15 dias."
                className="slip max-w-[360px] px-5 pb-5 pt-4"
              >
                <div
                  aria-hidden="true"
                  className="flex items-start justify-between gap-3"
                >
                  <p className="text-label font-bold text-ink">
                    Renato Alves Pinturas
                  </p>
                  <p className="num shrink-0 text-label text-ink">Nº 64</p>
                </div>
                <ul aria-hidden="true" className="mt-2">
                  {ITENS_PINTURA.map((i) => (
                    <li
                      key={i.desc}
                      className="rule-dashed flex items-baseline justify-between gap-3 py-2"
                    >
                      <span className="text-[0.9375rem] text-ink">
                        {i.desc}
                      </span>
                      <span className="num shrink-0 text-[0.9375rem] text-ink">
                        {i.total}
                      </span>
                    </li>
                  ))}
                </ul>
                <div
                  aria-hidden="true"
                  className="mt-1 flex items-baseline justify-between border-t-2 border-ink pt-2.5"
                >
                  <span className="text-label font-bold text-ink">Total</span>
                  <span className="num text-amount text-ink">R$ 1.180,00</span>
                </div>
                <p
                  aria-hidden="true"
                  className="mt-2 text-caption text-ink-soft"
                >
                  Válido por 15 dias
                </p>
              </div>
            </div>
            <Lista
              bom
              itens={[
                "Cada item com o seu valor",
                "Validade escrita no documento",
                "Sua logo, seu nome e seu CNPJ",
              ]}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pagamento, recibo e Meu Caixa
// ---------------------------------------------------------------------------
const MESES = [
  { m: "jul", h: 52 },
  { m: "ago", h: 38 },
  { m: "set", h: 64 },
  { m: "out", h: 47 },
  { m: "nov", h: 71 },
  { m: "dez", h: 88 },
];

function MeuCaixa() {
  return (
    <div
      role="img"
      data-ui=""
      aria-label="Meu Caixa de dezembro: R$ 4.324,20 recebidos, R$ 1.919,20 a receber e o gráfico dos últimos seis meses."
      className="panel p-6 sm:p-8"
    >
      <div aria-hidden="true">
        <p className="text-label text-ink-soft">Recebido em dezembro</p>
        <p className="num mt-1 text-amount-lg text-ink">R$ 4.324,20</p>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
          <div>
            <p className="text-caption text-ink-soft">A receber</p>
            <p className="num mt-0.5 text-title text-ink">R$ 1.919,20</p>
          </div>
          <div>
            <p className="text-caption text-ink-soft">Esperando resposta</p>
            <p className="num mt-0.5 text-title text-ink">R$ 510,00</p>
          </div>
        </div>
        <div className="mt-6 flex h-36 items-end gap-3 border-b border-line">
          {MESES.map((b, i) => (
            <div key={b.m} className="flex h-full flex-1 flex-col justify-end">
              <div
                className={cx(
                  "w-full rounded-t-[6px]",
                  i === MESES.length - 1 ? "bg-accent" : "bg-line",
                )}
                style={{ height: `${b.h}%` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-3">
          {MESES.map((b) => (
            <span
              key={b.m}
              className="flex-1 text-center text-caption text-ink-soft"
            >
              {b.m}
            </span>
          ))}
        </div>
        <span className="mt-6 flex min-h-control items-center justify-center gap-2.5 rounded-control bg-ink px-5 font-bold text-surface">
          <Download size={20} strokeWidth={2} aria-hidden="true" />
          Baixar relatório do mês em PDF
        </span>
      </div>
    </div>
  );
}

export function CaixaSection() {
  return (
    <section
      aria-labelledby="caixa-titulo"
      className={cx(SECTION, "bg-canvas")}
    >
      <div
        className={cx(WRAP, SPLIT)}
      >
        <div className={ESQ}>
          <h2 id="caixa-titulo" className="max-w-[16ch] text-section text-ink">
            Pagamento, recibo e o caixa do mês
          </h2>
          <p className="mt-5 max-w-[46ch] text-lead text-ink-soft">
            Quando o dinheiro cair, registre o pagamento. O UltraOrça gera o
            recibo em PDF e soma tudo no Meu Caixa.
          </p>
          <ul className="mt-8 space-y-3">
            {[
              "Pix, dinheiro, cartão, transferência ou boleto",
              "Recibo com o valor escrito por extenso",
              "Relatório do mês em PDF e os últimos 6 meses no gráfico",
            ].map((t) => (
              <li
                key={t}
                className="flex items-start gap-2.5 text-body text-ink"
              >
                <Check
                  size={20}
                  strokeWidth={2.5}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-accent"
                />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className={DIR}>
          <MeuCaixa />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Preços
// ---------------------------------------------------------------------------
function Item({ children, claro }) {
  return (
    <li className="flex items-start gap-2.5 text-body">
      <Check
        size={20}
        strokeWidth={2.5}
        aria-hidden="true"
        className={cx(
          "mt-0.5 shrink-0",
          claro ? "text-surface" : "text-accent",
        )}
      />
      <span>{children}</span>
    </li>
  );
}

export function PricingSection() {
  return (
    <section
      id="precos"
      aria-labelledby="precos-titulo"
      className={cx(SECTION, "bg-surface")}
    >
      <div className={WRAP}>
        <h2 id="precos-titulo" className="text-section text-ink">
          Planos e preços
        </h2>
        <p className="mt-5 max-w-[52ch] text-lead text-ink-soft">
          Comece no grátis. Assine o Pro quando precisar de mais de 5 orçamentos
          no mês.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="flex flex-col rounded-sheet border border-line bg-canvas p-6 sm:p-8">
            <h3 className="text-title text-ink">Grátis</h3>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="num whitespace-nowrap text-[2.5rem] font-bold leading-none text-ink sm:text-[3rem]">
                R$ 0
              </span>
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-ink">
              <Item>5 orçamentos novos por mês</Item>
              <Item>Link para o cliente aceitar e envio no WhatsApp</Item>
              <Item>Sua logo, sua cor e 4 modelos de PDF</Item>
              <Item>Clientes, catálogo, recibo e Meu Caixa</Item>
              <li className="flex items-start gap-2.5 text-body text-ink-soft">
                <span
                  aria-hidden="true"
                  className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-ink-soft"
                />
                Selo “Feito com UltraOrça” no PDF e no link
              </li>
            </ul>
            <Button
              to="/register"
              size="lg"
              block
              iconRight={ArrowRight}
              className="mt-8"
            >
              {ACAO}
            </Button>
          </div>
          <div className="on-dark flex flex-col rounded-sheet bg-ink p-6 text-surface sm:p-8">
            <h3 className="text-title text-surface">Pro</h3>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="num whitespace-nowrap text-[2.5rem] font-bold leading-none sm:text-[3rem]">
                R$ 19,90
              </span>
              <span className="text-body text-surface/80">por mês</span>
            </p>
            <ul className="mt-6 flex-1 space-y-3">
              <Item claro>Orçamentos ilimitados</Item>
              <Item claro>PDF e link sem o selo do UltraOrça</Item>
              <Item claro>Tudo o que o plano grátis tem</Item>
              <Item claro>
                Pix ou cartão, sem fidelidade: cancele quando quiser
              </Item>
            </ul>
            <p className="mt-8 border-t border-surface/20 pt-5 text-body text-surface/80">
              Você assina dentro do app, em Meu plano, depois de criar a conta.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Perguntas frequentes (details nativo: abre e fecha sem JavaScript)
// ---------------------------------------------------------------------------
const PERGUNTAS = [
  {
    q: "Quanto custa?",
    a: "O plano grátis tem 5 orçamentos novos por mês e não pede cartão. O Pro custa R$ 19,90 por mês, com orçamentos ilimitados e sem o selo do UltraOrça. Não tem fidelidade.",
  },
  {
    q: "Serve para o meu tipo de serviço?",
    a: "Serve para quem cobra por serviço: eletricista, encanador, pintor, pedreiro, gesseiro, marceneiro, montador de móveis, técnico de ar-condicionado e outros. Os itens e os valores você escreve do seu jeito.",
  },
  {
    q: "O cliente precisa instalar alguma coisa?",
    a: "Não. Ele abre o link que chegou no WhatsApp, vê o orçamento no celular e toca em Aceitar ou Recusar.",
  },
  {
    q: "Funciona no celular e no computador?",
    a: "Funciona nos dois, direto no navegador. No celular, dá para colocar o UltraOrça na tela inicial e abrir como um aplicativo.",
  },
  {
    q: "Posso colocar a logo e a cor da minha empresa?",
    a: "Pode. Você envia a logo em Dados da empresa e, no orçamento, escolhe a cor e um dos 4 modelos de PDF.",
  },
  {
    q: "Quem vê os dados dos meus clientes?",
    a: "Só você, com o seu login. Um orçamento fica visível para outra pessoa apenas quando você manda o link dele. Os detalhes estão na Política de Privacidade.",
  },
];

export function FaqSection() {
  return (
    <section
      id="duvidas"
      aria-labelledby="duvidas-titulo"
      className={cx(SECTION, "bg-canvas")}
    >
      <div
        className={cx(
          WRAP,
          SPLIT,
        )}
      >
        <div className={ESQ}>
          <h2
            id="duvidas-titulo"
            className="max-w-[14ch] text-section text-ink"
          >
            Perguntas frequentes
          </h2>
          <p className="mt-5 max-w-[40ch] text-lead text-ink-soft">
            Não achou a sua dúvida?{" "}
            <a
              href={linkSuporte("Olá! Tenho uma dúvida sobre o UltraOrça.")}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-ink underline decoration-1 underline-offset-4 hover:decoration-2"
            >
              Fale com o suporte no WhatsApp
            </a>
            .
          </p>
        </div>
        <div className={cx(DIR, "panel divide-y divide-line")}>
          {PERGUNTAS.map((f, i) => (
            <details key={f.q} className="group" open={i === 0}>
              <summary className="flex min-h-[3.5rem] cursor-pointer list-none items-center justify-between gap-4 rounded-sheet px-5 py-4 text-body font-bold text-ink [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown
                  size={22}
                  strokeWidth={2}
                  aria-hidden="true"
                  className="shrink-0 text-ink-soft transition-transform duration-base ease-out group-open:rotate-180"
                />
              </summary>
              <p className="px-5 pb-5 text-body text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Fim da página: a frase grande cujas letras se montam ao subir
// ---------------------------------------------------------------------------
const FRASE = [
  { palavra: "Aceito", destaque: true },
  { palavra: "pelo" },
  { palavra: "cliente." },
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOutQuint = (x) => 1 - Math.pow(1 - x, 5);

// Mesmo comportamento do momento "letters-assemble" da skill: cada letra parte
// de um lugar fixo (gerador com semente), só transform e opacity. Em tela
// menor que 640 px, com movimento reduzido ou sem JS, a frase fica parada.
function useLetrasQueSeMontam(ref) {
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof window === "undefined" || !window.matchMedia)
      return undefined;
    if (
      !window.matchMedia(
        "(min-width: 640px) and (prefers-reduced-motion: no-preference)",
      ).matches
    )
      return undefined;
    const letras = Array.from(root.querySelectorAll("[data-letter]"));
    if (!letras.length) return undefined;

    let a = 0x9e3779b1;
    const rnd = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const n = letras.length;
    const sementes = letras.map((_, i) => ({
      x: (rnd() * 2 - 1) * 1.5,
      y: (0.5 + rnd() * 1.3) * (rnd() < 0.55 ? 1 : -1),
      r: (rnd() * 2 - 1) * 46,
      at: (i / Math.max(1, n - 1)) * 0.5,
    }));

    root.classList.add("is-live");
    let raf = 0;
    const desenhar = () => {
      raf = 0;
      const vh = window.innerHeight;
      const top = root.getBoundingClientRect().top;
      const t = clamp01((vh - top) / Math.max(1, vh * 0.5));
      letras.forEach((c, i) => {
        const k = sementes[i];
        const e = easeOutQuint(clamp01((t - k.at * 0.6) / 0.4));
        const u = 1 - e;
        c.style.transform =
          u < 0.002
            ? ""
            : `translate(${(k.x * u).toFixed(3)}em, ${(k.y * u).toFixed(3)}em) rotate(${(k.r * u).toFixed(2)}deg)`;
        c.style.opacity = u < 0.002 ? "" : (0.08 + 0.92 * e).toFixed(3);
      });
    };
    const agendar = () => {
      if (!raf) raf = window.requestAnimationFrame(desenhar);
    };
    desenhar();
    window.addEventListener("scroll", agendar, { passive: true });
    window.addEventListener("resize", agendar);
    return () => {
      window.removeEventListener("scroll", agendar);
      window.removeEventListener("resize", agendar);
      if (raf) window.cancelAnimationFrame(raf);
      letras.forEach((c) => {
        c.style.transform = "";
        c.style.opacity = "";
      });
      root.classList.remove("is-live");
    };
  }, [ref]);
}

const RODAPE = [
  { to: "/terms", label: "Termos de Uso" },
  { to: "/privacy", label: "Privacidade" },
];

export function ClosingFooter({ source = "rodape" }) {
  const fraseRef = useRef(null);
  useLetrasQueSeMontam(fraseRef);

  return (
    <footer
      data-moment="letters-assemble"
      className="closing flex min-h-[100svh] flex-col bg-surface pt-24 lg:pt-[120px]"
    >
      <div className={cx(WRAP, "flex flex-1 flex-col")}>
        <div>
        <h2 ref={fraseRef} className="la max-w-[11ch] text-statement text-ink">
          <span className="sr-only">Aceito pelo cliente.</span>
          <span aria-hidden="true">
            {FRASE.map((w, wi) => (
              <React.Fragment key={w.palavra}>
                <span
                  className={cx(
                    "inline-block whitespace-nowrap",
                    w.destaque && "text-accent",
                  )}
                >
                  {Array.from(w.palavra).map((ch, ci) => (
                    <span key={ci} data-letter="">
                      {ch}
                    </span>
                  ))}
                </span>
                {wi < FRASE.length - 1 && " "}
              </React.Fragment>
            ))}
          </span>
        </h2>
        <p className="mt-8 max-w-[44ch] text-lead text-ink-soft">
          Crie a conta, monte o primeiro orçamento e mande pelo WhatsApp hoje
          mesmo.
        </p>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Button to="/register" size="lg" iconRight={ArrowRight}>
            {ACAO}
          </Button>
          <p className="text-body text-ink-soft">{FATO}.</p>
        </div>
        </div>

        <div className="mt-auto pt-12">
          <div className="flex flex-col gap-6 border-t border-line py-8 md:flex-row md:items-center md:justify-between">
            <Marca />
            <nav
              aria-label="Rodapé"
              className="-mx-2 flex flex-wrap items-center gap-x-2"
            >
              {RODAPE.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="inline-flex min-h-touch items-center rounded-field px-2 text-label text-ink-soft hover:text-ink hover:underline"
                >
                  {l.label}
                </Link>
              ))}
              <a
                href="https://www.instagram.com/ultraorcabr/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-touch items-center rounded-field px-2 text-label text-ink-soft hover:text-ink hover:underline"
              >
                Instagram
              </a>
              <a
                href={linkSuporte()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-touch items-center rounded-field px-2 text-label text-ink-soft hover:text-ink hover:underline"
              >
                Suporte no WhatsApp
              </a>
              <a
                href="mailto:contato@devstarter.com.br"
                className="inline-flex min-h-touch items-center rounded-field px-2 text-label text-ink-soft hover:text-ink hover:underline"
              >
                Contato por e-mail
              </a>
            </nav>
            <p className="text-caption text-ink-soft">
              © 2026 UltraOrça ·{" "}
              <DevStarterCredit source={source} className="text-ink-soft" />
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
