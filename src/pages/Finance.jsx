import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getBudgets, getMyPlan } from "../services/budgetService";
import { supabase } from "../services/supabase";
import { ChevronLeft, ChevronRight, FileDown } from "lucide-react";
import { useToast } from "../components/Toast";
import Header from "../components/Header";
import Button, { IconButton } from "../components/Button";
import { money, shortDate } from "../utils/format";
import { cx } from "../utils/cx";

// Valor curto para o gráfico: 1.005 vira "1 mil"
const curto = (v) => new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(v);
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// Ano e mês (0–11) de uma data no horário de Brasília.
function ym(date) {
  const [y, m] = new Date(date).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }).split("-");
  return { y: Number(y), m: Number(m) - 1 };
}
const sameMonth = (date, y, m) => {
  if (!date) return false;
  const d = ym(date);
  return d.y === y && d.m === m;
};

export default function Finance() {
  const toast = useToast();
  const now = ym(new Date());
  const [year, setYear] = useState(now.y);
  const [month, setMonth] = useState(now.m);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    getBudgets().then(setBudgets).finally(() => setLoading(false));
  }, []);

  const shiftMonth = (delta) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const data = useMemo(() => {
    const payments = budgets
      .filter((b) => sameMonth(b.paid_at, year, month))
      .sort((a, b) => (a.paid_at < b.paid_at ? 1 : -1));
    const pending = budgets.filter((b) => b.status === "accepted" && !b.paid_at);
    const createdInMonth = budgets.filter((b) => sameMonth(b.created_at, year, month));
    const open = createdInMonth.filter((b) => !b.paid_at && (b.status === "pending" || b.status === "in_negotiation" || !b.status));
    const won = createdInMonth.filter((b) => b.status === "accepted" || b.paid_at);
    const received = payments.reduce((acc, b) => acc + Number(b.paid_amount || 0), 0);
    const toReceive = pending.reduce((acc, b) => acc + Number(b.total || 0), 0);
    const openValue = open.reduce((acc, b) => acc + Number(b.total || 0), 0);
    const acceptRate = createdInMonth.length ? Math.round((won.length / createdInMonth.length) * 100) : 0;

    // Recebido nos últimos 6 meses (para o gráfico de barras)
    const history = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(year, month - 5 + i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const total = budgets.filter((b) => sameMonth(b.paid_at, y, m)).reduce((acc, b) => acc + Number(b.paid_amount || 0), 0);
      return { label: MONTHS[m].slice(0, 3), total, current: y === year && m === month };
    });

    return { payments, pending, open, openValue, received, toReceive, acceptRate, created: createdInMonth.length, history };
  }, [budgets, year, month]);

  const monthLabel = `${MONTHS[month].charAt(0).toUpperCase()}${MONTHS[month].slice(1)} de ${year}`;
  const maxHistory = Math.max(1, ...data.history.map((h) => h.total));

  const handleReport = async () => {
    setGenerating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const [{ data: profile }, plan, { generateMonthlyReportPDF }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        getMyPlan(),
        import("../utils/generateMonthlyReportPDF"),
      ]);
      await generateMonthlyReportPDF({
        monthLabel,
        summary: { received: data.received, toReceive: data.toReceive, created: data.created, acceptRate: data.acceptRate },
        payments: data.payments,
        pending: data.pending,
        companyData: profile,
        isPro: plan.is_pro,
      });
    } catch (error) {
      console.error(error);
      toast.error("Não deu para gerar o relatório. Tente de novo.");
    } finally {
      setGenerating(false);
    }
  };

  const ehMesAtual = year === now.y && month === now.m;

  return (
    <div className="space-y-6">
      <Header title="Meu Caixa" description="Quanto entrou e quanto falta receber dos seus orçamentos." />

      {/* Mês */}
      <div className="panel flex items-center justify-between gap-2 p-1.5">
        <IconButton icon={ChevronLeft} label="Mês anterior" onClick={() => shiftMonth(-1)} />
        <p className="text-center" aria-live="polite">
          <span className="block text-title text-ink">{monthLabel}</span>
          {ehMesAtual && <span className="block text-caption text-ink-soft">mês atual</span>}
        </p>
        <IconButton icon={ChevronRight} label="Próximo mês" onClick={() => shiftMonth(1)} />
      </div>

      {loading ? (
        <div className="space-y-4" role="status" aria-label="Carregando o caixa">
          <div className="skeleton h-40 rounded-sheet" />
          <div className="skeleton h-48 rounded-sheet" />
        </div>
      ) : (
        <>
          {/* Números do mês */}
          <section aria-label={`Resumo de ${monthLabel}`} className="panel overflow-hidden">
            <div className="border-b border-dashed border-line-strong px-5 py-4">
              <p className="text-label text-ink-soft">Recebido no mês</p>
              <p className="num mt-1 text-amount-lg font-bold text-ink">{money(data.received)}</p>
              <p className="text-caption text-ink-soft">
                {data.payments.length === 0
                  ? "Nenhum pagamento registrado"
                  : `${data.payments.length} pagamento${data.payments.length !== 1 ? "s" : ""} registrado${data.payments.length !== 1 ? "s" : ""}`}
              </p>
            </div>
            <dl className="grid grid-cols-1 gap-px bg-line sm:grid-cols-3">
              <Numero rotulo="A receber" valor={money(data.toReceive)} dica="aceitos e ainda não pagos" />
              <Numero rotulo="Esperando resposta" valor={money(data.openValue)} dica={`${data.open.length} orçamento${data.open.length !== 1 ? "s" : ""} do mês`} />
              <Numero rotulo="Taxa de aceite" valor={`${data.acceptRate}%`} dica={`de ${data.created} criado${data.created !== 1 ? "s" : ""} no mês`} />
            </dl>
          </section>

          {/* Últimos 6 meses */}
          <figure className="panel px-5 pb-4 pt-5">
            <figcaption className="text-title text-ink">Recebido nos últimos 6 meses</figcaption>
            <p className="text-caption text-ink-soft">Em reais. O mês escolhido fica em verde.</p>
            <ol className="mt-5 flex h-44 items-end gap-2 sm:gap-4">
              {data.history.map((h) => (
                <li
                  key={h.label}
                  className="flex h-full flex-1 flex-col items-center justify-end"
                  aria-label={`${h.label}: ${money(h.total)}`}
                >
                  <span className={cx("num mb-1 text-caption", h.current ? "font-bold text-ink" : "text-ink-soft")} aria-hidden="true">
                    {h.total ? curto(h.total) : "0"}
                  </span>
                  <span
                    className={cx("w-full max-w-[3.5rem] rounded-t-slip", h.current ? "bg-accent" : "bg-line-strong")}
                    style={{ height: `${Math.max(2, (h.total / maxHistory) * 100)}%` }}
                    aria-hidden="true"
                  />
                  <span
                    className={cx("mt-1.5 text-caption", h.current ? "font-bold text-ink" : "text-ink-soft")}
                    aria-hidden="true"
                  >
                    {h.label}
                  </span>
                </li>
              ))}
            </ol>
          </figure>

          <Button variant="dark" block icon={FileDown} loading={generating} onClick={handleReport}>
            {generating ? "Gerando o relatório…" : "Baixar relatório do mês em PDF"}
          </Button>

          <Lista
            titulo="Recebimentos do mês"
            vazio="Nenhum pagamento registrado neste mês. Abra um orçamento e toque em “Registrar pagamento”."
          >
            {data.payments.map((b) => (
              <Linha
                key={b.id}
                titulo={b.client_name}
                sub={
                  <>
                    <span className="num">Nº {b.display_id || "—"} · {shortDate(b.paid_at)}</span>
                    {b.payment_method ? ` · ${b.payment_method}` : ""}
                  </>
                }
                valor={money(b.paid_amount)}
              />
            ))}
          </Lista>

          <Lista titulo="A receber" vazio="Nada pendente: todo orçamento aceito já foi pago.">
            {data.pending.map((b) => (
              <Linha
                key={b.id}
                titulo={b.client_name}
                sub={
                  <>
                    <span className="num">Nº {b.display_id || "—"}</span> · criado em <span className="num">{shortDate(b.created_at)}</span>
                  </>
                }
                valor={money(b.total)}
              />
            ))}
          </Lista>

          <p className="text-center text-caption text-ink-soft">
            Para registrar um pagamento, abra o orçamento em{" "}
            <Link to="/app/budgets" className="font-semibold text-ink underline underline-offset-4">
              Orçamentos
            </Link>
            .
          </p>
        </>
      )}
    </div>
  );
}

function Numero({ rotulo, valor, dica }) {
  return (
    <div className="bg-surface px-5 py-3">
      <dt className="text-caption text-ink-soft">{rotulo}</dt>
      <dd className="num mt-0.5 text-title font-bold text-ink">{valor}</dd>
      <dd className="text-caption text-ink-soft">{dica}</dd>
    </div>
  );
}

function Lista({ titulo, vazio, children }) {
  const tem = React.Children.count(children) > 0;
  return (
    <section className="panel overflow-hidden">
      <h2 className="border-b border-line px-5 py-3 text-title text-ink">{titulo}</h2>
      {tem ? (
        <ul className="divide-y divide-dashed divide-line-strong">{children}</ul>
      ) : (
        <p className="px-5 py-4 text-body text-ink-soft">{vazio}</p>
      )}
    </section>
  );
}

function Linha({ titulo, sub, valor }) {
  return (
    <li className="flex items-center justify-between gap-3 px-5 py-3">
      <div className="min-w-0">
        <p className="truncate text-body font-bold text-ink">{titulo}</p>
        <p className="text-caption text-ink-soft">{sub}</p>
      </div>
      <span className="num shrink-0 text-body font-bold text-ink">{valor}</span>
    </li>
  );
}
