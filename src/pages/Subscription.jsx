import React, { useEffect, useRef, useState } from "react";
import { supabase } from "../services/supabase";
import { useToast } from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import { Check, QrCode, CreditCard, CalendarDays, Lock, RefreshCw, Clock3, Copy, ExternalLink, CircleCheck } from "lucide-react";
import Header from "../components/Header";
import Button from "../components/Button";
import Input from "../components/Input";
import { cx } from "../utils/cx";
import {
  getMyPlan, proPaidUntil, proDaysLeft, FREE_MONTHLY_LIMIT, PRO_PRICE, PRO_ANNUAL_PRICE,
} from "../services/budgetService";

const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const PRICE_LABEL = brl(PRO_PRICE);
const ANNUAL_LABEL = brl(PRO_ANNUAL_PRICE);

const OPCOES = [
  { value: "card", titulo: "Cartão", preco: `${PRICE_LABEL}/mês`, detalhe: "Renova sozinho todo mês", Icone: CreditCard },
  { value: "pix_month", titulo: "Pix", preco: PRICE_LABEL, detalhe: "Vale 30 dias", Icone: QrCode },
  { value: "pix_year", titulo: "Pix anual", preco: ANNUAL_LABEL, detalhe: "Vale 12 meses", Icone: CalendarDays },
];
const OPCOES_PIX = OPCOES.filter((o) => o.value !== "card");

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
  "No cartão, cancele quando quiser, sem multa",
];
const PRO_FEATURES_PIX = [...PRO_FEATURES.slice(0, 3), "No Pix, sem renovação automática: renove quando quiser"];

// Só seguimos para páginas do próprio Mercado Pago.
const ehMercadoPago = (link) => {
  try {
    const { protocol, hostname } = new URL(link);
    return protocol === "https:" && /(^|\.)mercadopago\.com(\.br)?$/.test(hostname);
  } catch {
    return false;
  }
};

const dataCurta = (d) => (d ? new Date(d).toLocaleDateString("pt-BR") : null);
const hora = (d) => new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

async function authHeader() {
  const { data: { session } } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` };
}

async function iniciarPagamento(method, email) {
  const response = await fetch("/api/checkout-mercadopago", {
    method: "POST",
    headers: await authHeader(),
    body: JSON.stringify({ method, email }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não deu para abrir o pagamento.");
  return data;
}

export default function Subscription() {
  const toast = useToast();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [metodo, setMetodo] = useState("card");
  const [email, setEmail] = useState("");
  const [pix, setPix] = useState(null);
  const [confirmado, setConfirmado] = useState(false);
  const eraPro = useRef(null);
  const fimAntes = useRef(null);

  const refresh = async () => {
    const myPlan = await getMyPlan();
    // Virou Pro, ou o Pro foi estendido, com a tela aberta: o webhook confirmou o pagamento.
    const virouPro = eraPro.current === false && myPlan.is_pro;
    const renovou = eraPro.current && myPlan.is_pro && fimAntes.current && myPlan.current_period_end
      && new Date(myPlan.current_period_end) > new Date(fimAntes.current);
    if (virouPro || renovou) {
      setConfirmado(true);
      setPix(null);
      toast.success(virouPro ? "Pagamento confirmado, seu Pro está ativo." : "Pagamento confirmado, seu Pro foi renovado.");
    }
    eraPro.current = myPlan.is_pro;
    fimAntes.current = myPlan.current_period_end;
    setPlan(myPlan);
    return myPlan;
  };

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email) setEmail(user.email);
      await refresh();
      setLoading(false);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Esperando pagamento (Pix na tela ou cartão pendente): confere o plano a cada 10 s.
  const esperando = !!pix || (plan?.status === "pending" && !plan?.is_pro);
  useEffect(() => {
    if (!esperando) return undefined;
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, [esperando]); // eslint-disable-line react-hooks/exhaustive-deps

  const pagar = async (method) => {
    setPaying(true);
    try {
      const data = await iniciarPagamento(method, method === "card" ? email : undefined);
      if (method === "card") {
        if (!ehMercadoPago(data.checkoutUrl)) throw new Error("Link de pagamento inválido.");
        await refresh();
        window.location.href = data.checkoutUrl;
        return;
      }
      setPix(data);
      setPaying(false);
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

  // ----- PRO -----
  if (plan?.is_pro) {
    const isCanceling = plan.status === "canceling";
    const noPix = plan.provider === "mercadopago_pix";
    const pagoAte = dataCurta(proPaidUntil(plan));
    const faltam = proDaysLeft(plan);
    const podeRenovar = noPix && faltam !== null && faltam <= 7;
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
        {confirmado && (
          <div role="status" className="flex items-start gap-3 rounded-control bg-accent-soft p-4 text-ink">
            <CircleCheck size={22} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
            <p className="text-body font-semibold">Pagamento confirmado, seu Pro está ativo{noPix && pagoAte ? ` até ${pagoAte}` : ""}.</p>
          </div>
        )}
        <section className="panel border-[1.5px] border-ink p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-caption font-bold text-surface">
            <Check size={16} strokeWidth={3} aria-hidden="true" />
            {isCanceling ? "Pro até o fim do período" : "Pro ativo"}
          </span>
          <h2 className="mt-4 text-heading text-ink">Orçamentos ilimitados, sem selo</h2>
          <p className="mt-2 text-body text-ink-soft">
            {isCanceling
              ? `Assinatura cancelada. O Pro vale${pagoAte ? ` até ${pagoAte}` : " até o fim do período pago"}.`
              : noPix
                ? `Pro ativo até ${pagoAte}. Pago no Pix, não renova sozinho.`
                : `Plano Pro por ${PRICE_LABEL}/mês no cartão.${pagoAte ? ` Próxima cobrança em ${pagoAte}.` : ""}`}
          </p>
          <Vantagens itens={noPix ? PRO_FEATURES_PIX : PRO_FEATURES} className="mt-5" />
          {!isCanceling && !noPix && (
            <div className="mt-6 border-t border-line pt-4">
              <Button variant="ghost-danger" size="sm" loading={canceling} onClick={() => setConfirmCancel(true)}>
                {canceling ? "Cancelando…" : "Cancelar assinatura"}
              </Button>
            </div>
          )}
        </section>

        {podeRenovar && (
          <section aria-labelledby="titulo-renovar" className="panel space-y-4 p-5">
            <div>
              <h2 id="titulo-renovar" className="text-title text-ink">Renovar no Pix</h2>
              <p className="mt-1 text-body text-ink-soft">
                {faltam <= 0 ? "Seu Pro venceu hoje." : `Faltam ${faltam} dia${faltam === 1 ? "" : "s"}.`} Os dias novos contam a partir de {pagoAte}, nada se perde.
              </p>
            </div>
            {pix ? (
              <PixPagamento pix={pix} onVoltar={() => setPix(null)} />
            ) : (
              <EscolhaPix metodo={metodo === "card" ? "pix_month" : metodo} onMetodo={setMetodo} paying={paying} onPagar={pagar} />
            )}
          </section>
        )}
      </div>
    );
  }

  // ----- GRÁTIS -----
  const noLimite = used >= FREE_MONTHLY_LIMIT;
  const opcao = OPCOES.find((o) => o.value === metodo);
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

          {plan?.status === "pending" && !pix && (
            <div role="status" className="flex flex-wrap items-start gap-3 rounded-control bg-warning-soft p-4 text-warning-ink">
              <Clock3 size={22} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
              <p className="min-w-0 flex-1 text-body">
                Pagamento no cartão em processamento. Assim que o Mercado Pago confirmar, o Pro é liberado aqui sozinho. Se você não
                terminou o pagamento, é só escolher de novo.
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
              <p className="text-caption text-ink-soft">ou {ANNUAL_LABEL} por 12 meses no Pix</p>
              <Vantagens itens={PRO_FEATURES} className="mt-4" />
            </section>
          </div>
        </div>

        {/* Assinar */}
        <section aria-labelledby="titulo-assinar" className="panel space-y-4 p-5 lg:sticky lg:top-6">
          <h2 id="titulo-assinar" className="text-title text-ink">Assinar o Pro</h2>
          {pix ? (
            <PixPagamento pix={pix} onVoltar={() => setPix(null)} />
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                pagar(metodo);
              }}
            >
              <Opcoes opcoes={OPCOES} legenda="Como você quer pagar" metodo={metodo} onMetodo={setMetodo} />
              {metodo === "card" && (
                <Input
                  label="E-mail da sua conta do Mercado Pago"
                  required
                  type="email"
                  autoComplete="email"
                  hint="Precisa ser o mesmo e-mail da conta que vai pagar, senão o Mercado Pago recusa."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              )}
              <Button type="submit" size="lg" block loading={paying}>
                {paying
                  ? "Abrindo o pagamento…"
                  : metodo === "card"
                    ? "Continuar no Mercado Pago"
                    : `Gerar o Pix de ${opcao.preco}`}
              </Button>
              <p className="flex items-start justify-center gap-1.5 text-center text-caption text-ink-soft">
                <Lock size={16} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
                Pagamento processado pelo Mercado Pago. No cartão, cancele quando quiser por esta página. O Pix não renova sozinho.
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

// Escolha entre as formas de pagamento (cartões de rádio).
function Opcoes({ opcoes, legenda, metodo, onMetodo }) {
  return (
    <fieldset>
      <legend className="mb-2 text-label text-ink">{legenda}</legend>
      <div className="space-y-2">
        {opcoes.map((opcao) => {
          const { value, titulo, preco, detalhe, Icone } = opcao;
          const marcado = metodo === value;
          return (
            <label
              key={value}
              className={cx(
                "flex min-h-control cursor-pointer items-center gap-3 rounded-control border-[1.5px] px-4 py-3 transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink",
                marcado ? "border-ink bg-ink text-surface" : "border-line-strong text-ink hover:border-ink"
              )}
            >
              <input
                type="radio"
                name="forma-pagamento"
                value={value}
                checked={marcado}
                onChange={() => onMetodo(value)}
                className="sr-only"
              />
              <Icone size={22} strokeWidth={2} aria-hidden="true" className="shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-label">{titulo}</span>
                <span className={cx("block text-caption", marcado ? "text-surface/80" : "text-ink-soft")}>{detalhe}</span>
              </span>
              <span className="num shrink-0 text-label font-bold">{preco}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function EscolhaPix({ metodo, onMetodo, paying, onPagar }) {
  const opcao = OPCOES_PIX.find((o) => o.value === metodo) || OPCOES_PIX[0];
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onPagar(opcao.value);
      }}
    >
      <Opcoes opcoes={OPCOES_PIX} legenda="Quanto tempo renovar" metodo={opcao.value} onMetodo={onMetodo} />
      <Button type="submit" size="lg" block loading={paying} icon={QrCode}>
        {paying ? "Gerando o Pix…" : "Renovar no Pix"}
      </Button>
    </form>
  );
}

// QR Code do Pix, código copia e cola e a validade. O Pro chega pelo webhook; a tela só confere.
function PixPagamento({ pix, onVoltar }) {
  const toast = useToast();
  const codigoRef = useRef(null);
  const caixaRef = useRef(null);

  useEffect(() => {
    const calmo = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    caixaRef.current?.scrollIntoView({ block: "start", behavior: calmo ? "auto" : "smooth" });
  }, []);
  const [vencido, setVencido] = useState(() => new Date(pix.expiresAt) <= new Date());

  useEffect(() => {
    const timer = setInterval(() => setVencido(new Date(pix.expiresAt) <= new Date()), 15000);
    return () => clearInterval(timer);
  }, [pix.expiresAt]);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(pix.qrCode);
      toast.success("Código copiado. Cole no app do seu banco, em Pix copia e cola.");
    } catch {
      codigoRef.current?.select();
      toast.error("Não deu para copiar sozinho. O código está selecionado: copie com o dedo ou o mouse.");
    }
  };

  if (vencido) {
    return (
      <div className="space-y-3">
        <p className="text-body text-ink">Este Pix venceu. Gere outro para pagar.</p>
        <Button variant="secondary" block onClick={onVoltar}>
          Gerar outro Pix
        </Button>
      </div>
    );
  }

  return (
    <div ref={caixaRef} className="scroll-mt-24 space-y-4">
      <p className="text-body text-ink">
        Pix de <strong className="num font-bold">{brl(pix.amount)}</strong>. Vale por 30 minutos, até{" "}
        <strong className="num font-bold">{hora(pix.expiresAt)}</strong>.
      </p>
      {pix.qrCodeBase64 && (
        <img
          src={`data:image/png;base64,${pix.qrCodeBase64}`}
          alt="QR Code do Pix"
          width={220}
          height={220}
          className="mx-auto h-[220px] w-[220px] rounded-field border border-line bg-surface p-2"
        />
      )}
      <Input
        ref={codigoRef}
        label="Pix copia e cola"
        readOnly
        value={pix.qrCode}
        inputClassName="num text-caption"
        onFocus={(e) => e.target.select()}
      />
      <Button block size="lg" icon={Copy} onClick={copiar}>
        Copiar código Pix
      </Button>
      {pix.ticketUrl && ehMercadoPago(pix.ticketUrl) && (
        <a
          href={pix.ticketUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-touch items-center justify-center gap-1.5 text-label text-ink underline underline-offset-4"
        >
          Abrir o Pix no Mercado Pago
          <ExternalLink size={18} strokeWidth={2} aria-hidden="true" />
        </a>
      )}
      <p role="status" className="flex items-start gap-2 rounded-control bg-canvas p-3 text-caption text-ink">
        <Clock3 size={18} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
        Esperando o pagamento. Assim que o Pix cair, o Pro é liberado aqui sozinho, em poucos segundos.
      </p>
      <Button variant="text" block onClick={onVoltar}>
        Escolher outra forma de pagamento
      </Button>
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
          <span>{f}</span>
        </li>
      ))}
    </ul>
  );
}
