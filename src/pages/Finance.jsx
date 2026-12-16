import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getBudgets, getMyPlan } from "../services/budgetService";
import { supabase } from "../services/supabase";
import { useToast } from "../components/Toast";

const money = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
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
      toast.error("Erro ao gerar o relatório.");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <p className="text-gray-400 text-center py-20">Carregando...</p>;

  return (
    <div className="max-w-4xl mx-auto p-6 pb-24 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-800 mb-1">Meu Caixa</h1>
        <p className="text-gray-500">Quanto entrou e quanto falta receber dos seus orçamentos.</p>
      </div>

      <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-2">
        <button onClick={() => shiftMonth(-1)} className="px-4 py-2 text-xl text-gray-500 hover:bg-gray-50 rounded-lg" aria-label="Mês anterior">‹</button>
        <span className="font-bold text-gray-800">{monthLabel}</span>
        <button onClick={() => shiftMonth(1)} className="px-4 py-2 text-xl text-gray-500 hover:bg-gray-50 rounded-lg" aria-label="Próximo mês">›</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card label="Recebido no mês" value={money(data.received)} tone="green" />
        <Card label="A receber" value={money(data.toReceive)} hint="aceitos e não pagos" tone="blue" />
        <Card label="Em aberto" value={money(data.openValue)} hint={`${data.open.length} aguardando resposta`} />
        <Card label="Taxa de aceite" value={`${data.acceptRate}%`} hint={`${data.created} enviados no mês`} />
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <p className="text-sm font-bold text-gray-700 mb-4">Recebido nos últimos 6 meses</p>
        <div className="flex items-end gap-3 h-36">
          {data.history.map((h) => (
            <div key={h.label} className="flex-1 flex flex-col items-center justify-end h-full">
              <span className="text-[10px] text-gray-500 mb-1">{h.total ? money(h.total).replace(",00", "") : ""}</span>
              <div className={`w-full rounded-t-md ${h.current ? "bg-green-500" : "bg-gray-300"}`} style={{ height: `${Math.max(2, (h.total / maxHistory) * 100)}%` }} />
              <span className={`text-xs mt-1 ${h.current ? "font-bold text-gray-800" : "text-gray-500"}`}>{h.label}</span>
            </div>
          ))}
        </div>
      </div>

      <button onClick={handleReport} disabled={generating}
        className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl disabled:opacity-60">
        {generating ? "Gerando..." : "📄 Baixar relatório do mês em PDF"}
      </button>

      <Section title="Recebimentos do mês" empty="Nenhum pagamento registrado neste mês. Abra um orçamento e toque em “Registrar pagamento”.">
        {data.payments.map((b) => (
          <Row key={b.id} left={`${b.client_name} · #${b.display_id || "—"}`} sub={`${new Date(b.paid_at).toLocaleDateString("pt-BR")}${b.payment_method ? ` · ${b.payment_method}` : ""}`} right={money(b.paid_amount)} />
        ))}
      </Section>

      <Section title="A receber" empty="Nada pendente. 🎉">
        {data.pending.map((b) => (
          <Row key={b.id} left={`${b.client_name} · #${b.display_id || "—"}`} sub={`criado em ${new Date(b.created_at).toLocaleDateString("pt-BR")}`} right={money(b.total)} />
        ))}
      </Section>

      <p className="text-center text-sm text-gray-500">
        Para registrar um pagamento, abra o orçamento em <Link to="/app/budgets" className="text-blue-600 font-semibold underline">Meus Orçamentos</Link>.
      </p>
    </div>
  );
}

function Card({ label, value, hint, tone }) {
  const color = tone === "green" ? "text-green-700" : tone === "blue" ? "text-blue-700" : "text-gray-900";
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-xl font-extrabold ${color}`}>{value}</p>
      {hint && <p className="text-[11px] text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

function Section({ title, empty, children }) {
  const has = React.Children.count(children) > 0;
  return (
    <div className="bg-white border border-gray-200 rounded-xl">
      <p className="text-sm font-bold text-gray-700 p-4 border-b border-gray-100">{title}</p>
      {has ? <ul className="divide-y divide-gray-100">{children}</ul> : <p className="p-4 text-sm text-gray-400">{empty}</p>}
    </div>
  );
}

function Row({ left, sub, right }) {
  return (
    <li className="flex justify-between items-center p-4 gap-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-800 truncate">{left}</p>
        <p className="text-xs text-gray-500">{sub}</p>
      </div>
      <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{right}</span>
    </li>
  );
}
