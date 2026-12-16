import React, { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { useToast } from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import { getMyPlan, FREE_MONTHLY_LIMIT, PRO_PRICE } from "../services/budgetService";

const PRICE_LABEL = PRO_PRICE.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const FREE_FEATURES = [
  `${FREE_MONTHLY_LIMIT} orçamentos novos por mês`,
  "PDF com sua logo e suas cores",
  "Link do orçamento para o cliente aceitar",
  "Selo \"Feito com UltraOrça\" no PDF e no link",
];

const PRO_FEATURES = [
  "Orçamentos ilimitados",
  "PDF e link sem o selo do UltraOrça",
  "Todos os modelos de PDF",
  "Cancele quando quiser, sem multa",
];

const formatCPF = (v) =>
  v.replace(/\D/g, "")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2")
    .slice(0, 14);

const validateCPF = (cpf) => {
  const c = cpf.replace(/\D/g, "");
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(c[i], 10) * (10 - i);
  let r = (sum * 10) % 11;
  if (r === 10) r = 0;
  if (r !== parseInt(c[9], 10)) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(c[i], 10) * (11 - i);
  r = (sum * 10) % 11;
  if (r === 10) r = 0;
  return r === parseInt(c[10], 10);
};

const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : null);

export default function Subscription() {
  const toast = useToast();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [form, setForm] = useState({ name: "", cpf: "", email: "", method: "PIX" });
  const [cpfError, setCpfError] = useState("");

  const refresh = async () => {
    const myPlan = await getMyPlan();
    setPlan(myPlan);
    return myPlan;
  };

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setForm((f) => ({ ...f, name: user.user_metadata?.full_name || "", email: user.email || "" }));
      }
      await refresh();
      setLoading(false);
    })();
  }, []);

  // Enquanto o pagamento está pendente, confere a cada 10 s se o Asaas já confirmou.
  useEffect(() => {
    if (plan?.status !== "pending" || plan?.is_pro) return undefined;
    const timer = setInterval(async () => {
      const updated = await refresh();
      if (updated.is_pro) toast.success("Pagamento confirmado! Bem-vindo ao Pro.");
    }, 10000);
    return () => clearInterval(timer);
  }, [plan?.status, plan?.is_pro]); // eslint-disable-line react-hooks/exhaustive-deps

  const authHeader = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` };
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!validateCPF(form.cpf)) {
      setCpfError("CPF inválido.");
      return;
    }
    setCpfError("");
    setPaying(true);
    try {
      const response = await fetch("/api/checkout-asaas", {
        method: "POST",
        headers: await authHeader(),
        body: JSON.stringify({ name: form.name, cpf: form.cpf, email: form.email, paymentMethod: form.method }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Erro ao iniciar o pagamento.");

      const url = new URL(data.invoiceUrl);
      if (!url.hostname.endsWith("asaas.com")) throw new Error("Link de pagamento inválido.");
      await refresh();
      window.location.href = url.toString();
    } catch (error) {
      toast.error(error.message);
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    setConfirmCancel(false);
    setCanceling(true);
    try {
      const response = await fetch("/api/cancel-subscription", { method: "POST", headers: await authHeader() });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Erro ao cancelar.");
      toast.success(data.message || "Assinatura cancelada.");
      await refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCanceling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-500 font-medium">Carregando seu plano...</p>
      </div>
    );
  }

  const used = Math.min(plan?.used_this_month || 0, FREE_MONTHLY_LIMIT);
  const periodEnd = formatDate(plan?.current_period_end);

  // ----- PRO -----
  if (plan?.is_pro) {
    const isCanceling = plan.status === "canceling";
    return (
      <div className="max-w-2xl mx-auto p-6 pb-24">
        <ConfirmModal
          open={confirmCancel}
          message="Cancelar o Pro? Você continua com o Pro até o fim do período já pago e depois volta para o plano grátis."
          confirmLabel="Cancelar assinatura"
          danger
          onConfirm={handleCancel}
          onCancel={() => setConfirmCancel(false)}
        />
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Seu plano</h1>
        <div className="bg-white border-2 border-green-500 rounded-2xl p-8 shadow-sm">
          <span className="inline-block bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full mb-4">PRO ATIVO</span>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Orçamentos ilimitados, sem selo</h2>
          <p className="text-gray-600 mb-6">
            {isCanceling
              ? `Assinatura cancelada. O Pro vale${periodEnd ? ` até ${periodEnd}` : " até o fim do período pago"}.`
              : `Plano Pro por ${PRICE_LABEL}/mês.${periodEnd ? ` Próxima renovação até ${periodEnd}.` : ""}`}
          </p>
          <ul className="space-y-2 mb-8">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex gap-2 text-gray-700"><span className="text-green-600 font-bold">✓</span>{f}</li>
            ))}
          </ul>
          {!isCanceling && (
            <button
              onClick={() => setConfirmCancel(true)}
              disabled={canceling}
              className="text-sm text-red-500 hover:text-red-700 underline disabled:opacity-50"
            >
              {canceling ? "Cancelando..." : "Cancelar assinatura"}
            </button>
          )}
        </div>
      </div>
    );
  }

  // ----- GRÁTIS -----
  return (
    <div className="max-w-4xl mx-auto p-6 pb-24">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Seu plano</h1>
      <p className="text-gray-500 mb-8">Você está no plano grátis.</p>

      <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-8">
        <div className="flex justify-between text-sm font-medium text-gray-700 mb-2">
          <span>Orçamentos novos este mês</span>
          <span>{used} de {FREE_MONTHLY_LIMIT}</span>
        </div>
        <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${used >= FREE_MONTHLY_LIMIT ? "bg-orange-500" : "bg-blue-500"}`}
            style={{ width: `${(used / FREE_MONTHLY_LIMIT) * 100}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-2">A contagem volta a zero no dia 1º de cada mês.</p>
      </div>

      {plan?.status === "pending" && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-xl p-4 mb-8 text-sm">
          Pagamento em processamento. Assim que o Asaas confirmar (no Pix leva poucos minutos), o Pro é liberado aqui automaticamente.
          <button onClick={refresh} className="ml-2 font-bold underline">Atualizar</button>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 mb-10">
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-gray-700 mb-1">Grátis</h3>
          <p className="text-3xl font-extrabold text-gray-900 mb-4">R$ 0</p>
          <ul className="space-y-2 text-sm text-gray-600">
            {FREE_FEATURES.map((f) => <li key={f} className="flex gap-2"><span className="text-gray-400">✓</span>{f}</li>)}
          </ul>
        </div>
        <div className="bg-white border-2 border-green-500 rounded-2xl p-6 shadow-lg relative">
          <span className="absolute -top-3 left-6 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">RECOMENDADO</span>
          <h3 className="text-lg font-bold text-green-700 mb-1">Pro</h3>
          <p className="text-3xl font-extrabold text-gray-900 mb-4">{PRICE_LABEL}<span className="text-base font-medium text-gray-500">/mês</span></p>
          <ul className="space-y-2 text-sm text-gray-700">
            {PRO_FEATURES.map((f) => <li key={f} className="flex gap-2"><span className="text-green-600 font-bold">✓</span>{f}</li>)}
          </ul>
        </div>
      </div>

      <form onSubmit={handleCheckout} className="bg-white border border-gray-200 rounded-2xl p-6 max-w-xl mx-auto space-y-4">
        <h3 className="text-lg font-bold text-gray-800">Assinar o Pro</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nome completo</label>
          <input required minLength={3} className="w-full p-2.5 border border-gray-300 rounded-lg" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">CPF</label>
            <input required inputMode="numeric" className={`w-full p-2.5 border rounded-lg ${cpfError ? "border-red-400" : "border-gray-300"}`}
              value={form.cpf} placeholder="000.000.000-00"
              onChange={(e) => setForm({ ...form, cpf: formatCPF(e.target.value) })} />
            {cpfError && <p className="text-xs text-red-500 mt-1">{cpfError}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
            <input required type="email" className="w-full p-2.5 border border-gray-300 rounded-lg" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
        </div>
        <div>
          <span className="block text-sm font-medium text-gray-700 mb-2">Forma de pagamento</span>
          <div className="grid grid-cols-2 gap-3">
            {[["PIX", "Pix"], ["CREDIT_CARD", "Cartão de crédito"]].map(([value, label]) => (
              <button type="button" key={value} onClick={() => setForm({ ...form, method: value })}
                className={`p-3 rounded-lg border-2 font-bold text-sm ${form.method === value ? "border-green-500 bg-green-50 text-green-700" : "border-gray-200 text-gray-600"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <button type="submit" disabled={paying}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg shadow disabled:opacity-60">
          {paying ? "Abrindo pagamento..." : `Assinar por ${PRICE_LABEL}/mês`}
        </button>
        <p className="text-xs text-gray-400 text-center">
          Pagamento processado pelo Asaas. Cobrança mensal; cancele quando quiser pela própria página.
        </p>
      </form>
    </div>
  );
}
