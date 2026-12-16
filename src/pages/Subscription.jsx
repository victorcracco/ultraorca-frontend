import React, { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { useToast } from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import { Check, QrCode, CreditCard, Lock, RefreshCw, Clock3 } from "lucide-react";
import Header from "../components/Header";
import Button from "../components/Button";
import Input from "../components/Input";
import { cx } from "../utils/cx";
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
      setCpfError("Confira o CPF: os números não batem.");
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
      <div className="space-y-4" role="status" aria-label="Carregando seu plano">
        <div className="skeleton h-10 w-48 rounded-field" />
        <div className="skeleton h-28 rounded-sheet" />
        <div className="skeleton h-64 rounded-sheet" />
      </div>
    );
  }

  const used = Math.min(plan?.used_this_month || 0, FREE_MONTHLY_LIMIT);
  const periodEnd = formatDate(plan?.current_period_end);

  // ----- PRO -----
  if (plan?.is_pro) {
    const isCanceling = plan.status === "canceling";
    return (
      <div className="max-w-2xl space-y-5">
        <ConfirmModal
          open={confirmCancel}
          message="Cancelar o Pro? Você continua com o Pro até o fim do período já pago e depois volta para o plano grátis."
          confirmLabel="Cancelar assinatura"
          danger
          onConfirm={handleCancel}
          onCancel={() => setConfirmCancel(false)}
        />
        <Header title="Seu plano" />
        <section className="panel border-[1.5px] border-ink p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-caption font-bold text-surface">
            <Check size={16} strokeWidth={3} aria-hidden="true" />
            {isCanceling ? "Pro até o fim do período" : "Pro ativo"}
          </span>
          <h2 className="mt-4 text-heading text-ink">Orçamentos ilimitados, sem selo</h2>
          <p className="mt-2 text-body text-ink-soft">
            {isCanceling
              ? `Assinatura cancelada. O Pro vale${periodEnd ? ` até ${periodEnd}` : " até o fim do período pago"}.`
              : `Plano Pro por ${PRICE_LABEL}/mês.${periodEnd ? ` Próxima renovação até ${periodEnd}.` : ""}`}
          </p>
          <Vantagens itens={PRO_FEATURES} className="mt-5" />
          {!isCanceling && (
            <div className="mt-6 border-t border-line pt-4">
              <Button variant="ghost-danger" size="sm" loading={canceling} onClick={() => setConfirmCancel(true)}>
                {canceling ? "Cancelando…" : "Cancelar assinatura"}
              </Button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ----- GRÁTIS -----
  const noLimite = used >= FREE_MONTHLY_LIMIT;
  return (
    <div className="space-y-6">
      <Header title="Seu plano" description="Você está no plano grátis." />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="space-y-6">
          {/* Uso do mês */}
          <section aria-labelledby="titulo-uso" className="panel p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="titulo-uso" className="text-label text-ink">Orçamentos novos este mês</h2>
              <p className="num text-title font-bold text-ink">
                {used} de {FREE_MONTHLY_LIMIT}
              </p>
            </div>
            <div
              className="mt-3 h-3 overflow-hidden rounded-full bg-canvas-deep"
              role="progressbar"
              aria-labelledby="titulo-uso"
              aria-valuemin={0}
              aria-valuemax={FREE_MONTHLY_LIMIT}
              aria-valuenow={used}
              aria-valuetext={`${used} de ${FREE_MONTHLY_LIMIT}`}
            >
              <div
                className={cx("h-full rounded-full", noLimite ? "bg-warning" : "bg-accent")}
                style={{ width: `${(used / FREE_MONTHLY_LIMIT) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-caption text-ink-soft">
              {noLimite ? "Você usou todos deste mês. " : ""}A contagem volta a zero no dia 1º de cada mês.
            </p>
          </section>

          {plan?.status === "pending" && (
            <div role="status" className="flex flex-wrap items-start gap-3 rounded-control bg-warning-soft p-4 text-warning-ink">
              <Clock3 size={22} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
              <p className="min-w-0 flex-1 text-body">
                Pagamento em processamento. Assim que o Asaas confirmar (no Pix leva poucos minutos), o Pro é liberado aqui sozinho.
              </p>
              <Button variant="secondary" size="sm" icon={RefreshCw} onClick={refresh}>
                Atualizar
              </Button>
            </div>
          )}

          {/* Planos */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <section aria-labelledby="titulo-gratis" className="panel p-5">
              <h2 id="titulo-gratis" className="text-title text-ink">Grátis</h2>
              <p className="num mt-1 text-amount font-bold text-ink">R$ 0</p>
              <Vantagens itens={FREE_FEATURES} suave className="mt-4" />
            </section>
            <section aria-labelledby="titulo-pro" className="panel relative border-[1.5px] border-ink p-5">
              <span className="absolute -top-3 left-5 rounded-full bg-ink px-3 py-0.5 text-caption font-bold text-surface">
                Recomendado
              </span>
              <h2 id="titulo-pro" className="text-title text-ink">Pro</h2>
              <p className="mt-1 text-ink">
                <span className="num text-amount font-bold">{PRICE_LABEL}</span>
                <span className="text-body text-ink-soft">/mês</span>
              </p>
              <Vantagens itens={PRO_FEATURES} className="mt-4" />
            </section>
          </div>
        </div>

        {/* Assinar */}
        <form onSubmit={handleCheckout} aria-labelledby="titulo-assinar" className="panel space-y-4 p-5 lg:sticky lg:top-6">
          <h2 id="titulo-assinar" className="text-title text-ink">Assinar o Pro</h2>
          <Input
            label="Nome completo"
            required
            minLength={3}
            autoComplete="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="CPF"
            required
            inputMode="numeric"
            autoComplete="off"
            inputClassName="num"
            placeholder="000.000.000-00"
            error={cpfError || undefined}
            value={form.cpf}
            onChange={(e) => setForm({ ...form, cpf: formatCPF(e.target.value) })}
          />
          <Input
            label="E-mail"
            required
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <fieldset>
            <legend className="mb-2 text-label text-ink">Forma de pagamento</legend>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["PIX", "Pix", QrCode],
                ["CREDIT_CARD", "Cartão de crédito", CreditCard],
              ].map((opcao) => {
                const [value, label, Icone] = opcao;
                const marcado = form.method === value;
                return (
                  <label
                    key={value}
                    className={cx(
                      "flex min-h-control cursor-pointer items-center justify-center gap-2 rounded-control border-[1.5px] px-3 text-center text-label transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink",
                      marcado ? "border-ink bg-ink text-surface" : "border-line-strong text-ink hover:border-ink"
                    )}
                  >
                    <input
                      type="radio"
                      name="forma-pagamento"
                      value={value}
                      checked={marcado}
                      onChange={() => setForm({ ...form, method: value })}
                      className="sr-only"
                    />
                    <Icone size={20} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                    {label}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <Button type="submit" size="lg" block loading={paying}>
            {paying ? "Abrindo o pagamento…" : `Assinar por ${PRICE_LABEL}/mês`}
          </Button>
          <p className="flex items-start justify-center gap-1.5 text-center text-caption text-ink-soft">
            <Lock size={16} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
            Pagamento processado pelo Asaas. Cobrança mensal; cancele quando quiser por esta página.
          </p>
        </form>
      </div>
    </div>
  );
}

function Vantagens({ itens, suave, className }) {
  return (
    <ul className={cx("space-y-2", className)}>
      {itens.map((f) => (
        <li key={f} className="flex gap-2.5 text-body text-ink">
          <Check
            size={20}
            strokeWidth={2.5}
            aria-hidden="true"
            className={cx("mt-0.5 shrink-0", suave ? "text-ink-soft" : "text-accent")}
          />
          <span className={suave ? "text-ink-soft" : undefined}>{f}</span>
        </li>
      ))}
    </ul>
  );
}
