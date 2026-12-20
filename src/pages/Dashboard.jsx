import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ChevronRight, Check, Users, Package, Wallet, Building2, BadgeCheck, Compass, ReceiptText } from "lucide-react";
import { getBudgets, getMyPlan, proDaysLeft } from "../services/budgetService";
import { supabase } from "../services/supabase";
import Button from "../components/Button";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import { money, shortDate } from "../utils/format";
import { cx } from "../utils/cx";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

const ATALHOS = [
  { nome: "Clientes", path: "/app/clients", icon: Users },
  { nome: "Produtos e serviços", path: "/app/products", icon: Package },
  { nome: "Meu Caixa", path: "/app/finance", icon: Wallet },
  { nome: "Dados da empresa", path: "/app/my-data", icon: Building2 },
  { nome: "Meu plano", path: "/app/subscription", icon: BadgeCheck },
];

const PASSOS_TOUR = [
  { element: "#welcome-card", popover: { title: "Seu início", description: "Aqui você vê o que está esperando resposta do cliente." } },
  { element: "#btn-new-budget", popover: { title: "Criar orçamento", description: "Coloque o cliente e os serviços. Em um minuto está pronto para enviar no WhatsApp." } },
  { element: "#stats-cards", popover: { title: "Seus números", description: "Quantos orçamentos você fez e quanto somam, no mês e no total." } },
  { element: "#budget-list", popover: { title: "Últimos orçamentos", description: "Toque em um para abrir e editar. A lista completa fica em Orçamentos." } },
];

const hojeExtenso = () => {
  const t = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export default function Dashboard() {
  const [empresa, setEmpresa] = useState("Visitante");
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [plano, setPlano] = useState(null);
  const userIdRef = useRef(null);

  // Tour guiado. Ao terminar, grava no aparelho e no perfil (vale para outros aparelhos).
  const startTutorial = () => {
    const driverObj = driver({
      showProgress: true,
      progressText: "{{current}} de {{total}}",
      nextBtnText: "Próximo",
      prevBtnText: "Voltar",
      doneBtnText: "Entendi",
      steps: PASSOS_TOUR.filter((p) => document.querySelector(p.element)),
      onDestroyStarted: () => {
        localStorage.setItem("tutorial_v1_completed", "true");
        const uid = userIdRef.current;
        if (uid) {
          // O .then() é o que dispara a gravação no Supabase
          supabase.from("profiles").update({ onboarding_completed: true }).eq("id", uid).then(() => {});
        }
        driverObj.destroy();
      },
    });
    driverObj.drive();
  };

  useEffect(() => {
    if (!loading) {
      const localDone = localStorage.getItem("tutorial_v1_completed");
      if (!localDone) {
        const timer = setTimeout(() => startTutorial(), 600);
        return () => clearTimeout(timer);
      }
    }
  }, [loading]);

  // Carregamento
  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        userIdRef.current = user.id;
        const { data: profile } = await supabase
          .from("profiles")
          .select("company_name, onboarding_completed")
          .eq("id", user.id)
          .single();
        setEmpresa(profile?.company_name || user.user_metadata?.full_name || user.email.split("@")[0]);
        // Marca no localStorage se o DB diz que já completou (sincroniza entre dispositivos)
        if (profile?.onboarding_completed) {
          localStorage.setItem("tutorial_v1_completed", "true");
        }
      }
      await fetchBudgets();
    }
    loadData();
    // Plano só para o aviso de vencimento do Pix: não segura o carregamento da tela.
    getMyPlan().then(setPlano).catch(() => {});
  }, []);

  async function fetchBudgets() {
    setLoading(true);
    const data = await getBudgets();
    setBudgets(data);
    setLoading(false);
  }

  // Métricas calculadas a partir dos dados já carregados
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const budgetsThisMonth = budgets.filter((b) => new Date(b.created_at) >= startOfMonth);
  const totalValue = budgets.reduce((acc, b) => acc + Number(b.total || 0), 0);
  const totalValueMonth = budgetsThisMonth.reduce((acc, b) => acc + Number(b.total || 0), 0);
  const aguardando = budgets.filter((b) => (b.status || "pending") === "pending" || b.status === "in_negotiation");
  const valorAguardando = aguardando.reduce((acc, b) => acc + Number(b.total || 0), 0);

  const numeros = [
    { rotulo: "Orçamentos este mês", valor: budgetsThisMonth.length },
    { rotulo: "Valor este mês", valor: money(totalValueMonth) },
    { rotulo: "Orçamentos no total", valor: budgets.length },
    { rotulo: "Valor no total", valor: money(totalValue) },
  ];

  const semOrcamentos = !loading && budgets.length === 0;
  // Pro pago no Pix não renova sozinho: avisa quando faltam 5 dias ou menos.
  const diasPix = plano?.is_pro && plano.provider === "mercadopago_pix" ? proDaysLeft(plano) : null;
  const avisoPix = diasPix !== null && diasPix <= 5;

  return (
    <div className="space-y-6">
      {/* Boas-vindas + ação principal */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div id="welcome-card" className="min-w-0">
          <p className="text-caption text-ink-soft">{hojeExtenso()}</p>
          <h1 className="mt-0.5 break-words text-heading text-ink md:text-display">Olá, {empresa}</h1>
          {/* no celular a frase final costuma ter duas linhas: reservadas desde o carregamento */}
          <p className="mt-1 min-h-[3em] text-body text-ink-soft sm:min-h-0">
            {loading ? (
              "Carregando seus orçamentos…"
            ) : semOrcamentos ? (
              "Vamos fazer o seu primeiro orçamento?"
            ) : aguardando.length > 0 ? (
              <>
                <strong className="font-bold text-ink">
                  {aguardando.length} orçamento{aguardando.length !== 1 ? "s" : ""}
                </strong>{" "}
                esperando resposta do cliente, somando <strong className="num font-bold text-ink">{money(valorAguardando)}</strong>.
              </>
            ) : (
              "Nenhum orçamento esperando resposta."
            )}
          </p>
        </div>
        <Button id="btn-new-budget" to="/app/new-budget" size="lg" icon={Plus} className="w-full sm:w-auto">
          Criar orçamento
        </Button>
      </div>

      {avisoPix && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-control bg-warning-soft px-4 py-3 text-body text-warning-ink">
          <span>
            {diasPix <= 0 ? "Seu Pro no Pix venceu." : `Seu Pro no Pix vence em ${diasPix} dia${diasPix === 1 ? "" : "s"}.`}
          </span>
          <Link to="/app/subscription" className="inline-flex min-h-touch items-center font-bold underline underline-offset-4">
            Renovar no Pix
          </Link>
        </p>
      )}

      {/* Primeiro acesso: o caminho em três passos */}
      {semOrcamentos && (
        <section aria-labelledby="titulo-passos" className="panel p-5">
          <h2 id="titulo-passos" className="text-title text-ink">Seus primeiros passos</h2>
          <ol className="mt-4 space-y-3">
            {[
              { texto: "Conta criada", feito: true },
              { texto: "Criar o primeiro orçamento: cliente, serviços e valores", atual: true },
              { texto: "Enviar para o cliente no WhatsApp ou por link" },
            ].map((p, i) => (
              <li key={p.texto} className="flex items-start gap-3">
                <span
                  className={cx(
                    "num grid h-8 w-8 shrink-0 place-items-center rounded-full text-label",
                    p.feito ? "bg-accent text-surface" : p.atual ? "bg-ink text-surface" : "border-[1.5px] border-line-strong text-ink-soft"
                  )}
                  aria-hidden="true"
                >
                  {p.feito ? <Check size={18} strokeWidth={3} /> : i + 1}
                </span>
                <span className={cx("pt-1 text-body", p.feito ? "text-ink-soft line-through" : p.atual ? "font-bold text-ink" : "text-ink-soft")}>
                  {p.texto}
                  {p.feito && <span className="sr-only"> (feito)</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-6">
          {/* Números */}
          {/* No carregamento os quadros já ocupam o lugar, só sem o número: nada pula quando os dados chegam */}
          {(loading || budgets.length > 0) && (
            <dl id="stats-cards" className="panel grid grid-cols-2 gap-px overflow-hidden bg-line">
              {numeros.map((n) => (
                <div key={n.rotulo} className="bg-surface px-4 py-3">
                  <dt className="text-caption text-ink-soft">{n.rotulo}</dt>
                  <dd className="num mt-0.5 text-title font-bold text-ink">
                    {loading ? (
                      <>
                        <span className="skeleton inline-block h-[0.9em] w-20 rounded-field align-middle" aria-hidden="true" />
                        <span className="sr-only">carregando</span>
                      </>
                    ) : (
                      n.valor
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {/* Últimos orçamentos */}
          <section id="budget-list" aria-labelledby="titulo-recentes" className="panel overflow-hidden">
            <div className="flex min-h-[61px] items-center justify-between gap-3 border-b border-line py-2 pl-5 pr-2">
              <h2 id="titulo-recentes" className="text-title text-ink">Últimos orçamentos</h2>
              {budgets.length > 0 && (
                <Link to="/app/budgets" className="inline-flex min-h-touch items-center gap-1 rounded-field px-3 text-label text-ink underline-offset-4 hover:underline">
                  Ver todos
                  <ChevronRight size={18} strokeWidth={2.25} aria-hidden="true" />
                </Link>
              )}
            </div>

            {loading ? (
              // cinco linhas da mesma altura das de verdade: a lista não empurra os atalhos ao chegar
              <div className="divide-y divide-dashed divide-line-strong" role="status" aria-label="Carregando orçamentos">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex h-[78px] flex-col justify-center gap-2.5 pl-5 pr-12">
                    <div className="flex justify-between gap-3">
                      <span className="skeleton h-5 w-2/5 rounded-field" />
                      <span className="skeleton h-5 w-20 rounded-field" />
                    </div>
                    <span className="skeleton h-4 w-1/3 rounded-field" />
                  </div>
                ))}
              </div>
            ) : budgets.length === 0 ? (
              <EmptyState icon={ReceiptText} title="Nenhum orçamento ainda" className="rounded-none border-0">
                Quando você criar, os últimos aparecem aqui com o status de cada um.
              </EmptyState>
            ) : (
              <>
                <ul className="divide-y divide-dashed divide-line-strong">
                  {budgets.slice(0, 5).map((b) => (
                    <li key={b.id}>
                      <Link
                        to={`/app/new-budget?id=${b.id}`}
                        className="flex items-center gap-3 py-3 pl-5 pr-3 hover:bg-canvas/60"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="truncate text-body font-bold text-ink">{b.client_name}</span>
                            <span className="num shrink-0 text-body font-bold text-ink">{money(b.total)}</span>
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="num text-caption text-ink-soft">
                              Nº {b.display_id || "—"} · {shortDate(b.created_at)}
                            </span>
                            <StatusBadge status={b.status} />
                            {b.paid_at && <StatusBadge paid />}
                          </span>
                        </span>
                        <ChevronRight size={22} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ink-soft" />
                      </Link>
                    </li>
                  ))}
                </ul>
                {budgets.length > 5 && (
                  <Link
                    to="/app/budgets"
                    className="flex min-h-touch items-center justify-center border-t border-line text-label text-ink underline-offset-4 hover:underline"
                  >
                    Ver todos os <span className="num mx-1">{budgets.length}</span> orçamentos
                  </Link>
                )}
              </>
            )}
          </section>
        </div>

        {/* Atalhos */}
        <nav aria-labelledby="titulo-atalhos" className="self-start">
          <h2 id="titulo-atalhos" className="mb-2 text-label text-ink-soft">
            Atalhos
          </h2>
          <ul className="panel divide-y divide-line overflow-hidden">
            {ATALHOS.map(({ nome, path, icon }) => {
              const Icone = icon;
              return (
              <li key={path}>
                <Link to={path} className="flex min-h-[3.25rem] items-center gap-3 px-4 text-body font-semibold text-ink hover:bg-canvas/60">
                  <Icone size={22} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ink-soft" />
                  <span className="flex-1">{nome}</span>
                  <ChevronRight size={20} strokeWidth={2} aria-hidden="true" className="text-ink-soft" />
                </Link>
              </li>
              );
            })}
            <li>
              <button
                type="button"
                onClick={() => startTutorial()}
                className="flex min-h-[3.25rem] w-full items-center gap-3 px-4 text-left text-body font-semibold text-ink hover:bg-canvas/60"
              >
                <Compass size={22} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ink-soft" />
                <span className="flex-1">Ver o tour de novo</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}
