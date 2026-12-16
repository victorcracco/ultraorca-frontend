import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Clock, CircleCheck, CircleX, CalendarX, Check, SearchX, LoaderCircle } from "lucide-react";
import { getPublicBudget, acceptBudget, rejectBudget } from "../services/budgetService";
import { whatsappLink } from "../services/clientService";
import DevStarterCredit from "../components/DevStarterCredit";
import Button from "../components/Button";
import ConfirmModal from "../components/ConfirmModal";
import WhatsAppIcon from "../components/icons/WhatsAppIcon";
import { money, shortDate } from "../utils/format";
import { cx } from "../utils/cx";

// Iniciais para quem ainda não tem logo: "Silva Elétrica" -> "SE"
const iniciais = (nome = "") =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

// Marca do prestador no topo: o link é dele, não do UltraOrça.
function Prestador({ profile, primaryColor }) {
  if (!profile.company_name) return null;
  return (
    <header className="flex items-center gap-4 px-5 pb-5 pt-6 sm:px-7">
      {profile.logo_url ? (
        <img src={profile.logo_url} alt={`Logo de ${profile.company_name}`} className="h-14 w-14 shrink-0 rounded-control border border-line bg-surface object-contain" />
      ) : (
        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-control text-title font-extrabold text-surface"
          style={{ backgroundColor: primaryColor }}
        >
          {iniciais(profile.company_name)}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-title font-extrabold leading-tight text-ink">{profile.company_name}</p>
        <div className="mt-0.5 space-y-0.5 text-caption text-ink-soft">
          {profile.phone && <p>Telefone: <span className="num">{profile.phone}</span></p>}
          {profile.cnpj && <p>CNPJ: <span className="num">{profile.cnpj}</span></p>}
          {profile.address && <p>{profile.address}</p>}
        </div>
      </div>
    </header>
  );
}

// Faixa de status: sempre no mesmo lugar, uma cor por estado.
const FAIXAS = {
  espera: { cls: "bg-warning", Icon: Clock },
  aceito: { cls: "bg-accent", Icon: CircleCheck },
  recusado: { cls: "bg-danger", Icon: CircleX },
  vencido: { cls: "bg-ink-soft", Icon: CalendarX },
};

function Faixa({ tipo, children }) {
  const { cls, Icon } = FAIXAS[tipo];
  return (
    <div role="status" className={cx("flex items-center gap-2.5 px-5 py-3 text-body font-bold text-surface sm:px-7", cls)}>
      <Icon size={22} strokeWidth={2.25} aria-hidden="true" className="shrink-0" />
      {children}
    </div>
  );
}

function Folha({ children }) {
  return (
    <div className="min-h-screen bg-canvas sm:px-4 sm:py-10">
      <div className="mx-auto min-h-screen max-w-2xl overflow-clip bg-surface sm:min-h-0 sm:rounded-sheet sm:border sm:border-line">{children}</div>
    </div>
  );
}

export default function PublicBudget() {
  const { id } = useParams();
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [expired, setExpired] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    async function load() {
      const data = await getPublicBudget(id);
      if (!data) {
        setNotFound(true);
      } else {
        // Verifica se o orçamento já expirou
        const issueDate = new Date(data.created_at);
        const expiry = new Date(issueDate);
        expiry.setDate(expiry.getDate() + (data.validity_days || 15));
        if (new Date() > expiry && data.status !== "accepted") {
          setExpired(true);
          setBudget(data);
        } else {
          setBudget(data);
          if (data.status === "accepted") setAccepted(true);
          if (data.status === "rejected") setRejected(true);
        }
      }
      setLoading(false);
    }
    load();
  }, [id]);

  const handleAccept = async () => {
    if (accepted || accepting) return;
    setAccepting(true);
    setActionError("");
    try {
      await acceptBudget(id);
      setAccepted(true);
      setBudget((prev) => ({ ...prev, status: "accepted" }));
    } catch (e) {
      console.error("Erro ao aceitar orçamento:", e);
      setActionError("Não deu para registrar o aceite. Confira a internet e toque de novo.");
    } finally {
      setAccepting(false);
    }
  };

  const handleReject = async () => {
    setConfirmReject(false);
    if (rejected || rejecting) return;
    setRejecting(true);
    setActionError("");
    try {
      await rejectBudget(id);
      setRejected(true);
      setBudget((prev) => ({ ...prev, status: "rejected" }));
    } catch (e) {
      console.error("Erro ao recusar orçamento:", e);
      setActionError("Não deu para registrar a recusa. Confira a internet e toque de novo.");
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-ink-soft" role="status">
        <LoaderCircle size={32} strokeWidth={2} className="animate-spin" aria-hidden="true" />
        <span className="text-label">Abrindo o orçamento…</span>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center">
        <span className="mb-5 grid h-16 w-16 place-items-center rounded-sheet bg-surface text-ink">
          <SearchX size={32} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="text-heading text-ink">Orçamento não encontrado</h1>
        <p className="mt-2 max-w-sm text-body text-ink-soft">
          Este link não existe ou o orçamento não está mais aberto para consulta. Peça um link novo a quem enviou.
        </p>
        <Link to="/" className="mt-6 min-h-touch content-center text-label text-ink underline underline-offset-4">
          Ir para o início
        </Link>
      </div>
    );
  }

  const profile = budget.profiles || {};
  const primaryColor = budget.primary_color || "#2563eb";
  const empresa = profile.company_name || "O prestador";
  const contato = profile.phone
    ? whatsappLink(profile.phone, `Olá! Tenho uma dúvida sobre o orçamento Nº ${budget.display_id || ""}.`)
    : null;

  if (expired && budget) {
    return (
      <Folha>
        <Prestador profile={profile} primaryColor={primaryColor} />
        <Faixa tipo="vencido">Prazo deste orçamento encerrado</Faixa>
        <div className="px-5 py-8 sm:px-7">
          <h1 className="text-heading text-ink">Orçamento expirado</h1>
          <p className="mt-2 text-body text-ink-soft">
            O orçamento <span className="num font-bold text-ink">Nº {budget.display_id}</span> para{" "}
            <strong className="text-ink">{budget.client_name}</strong> não está mais disponível.
          </p>
          <p className="mt-2 text-body text-ink-soft">Fale com {empresa} para pedir um orçamento atualizado.</p>
          {contato && (
            <Button href={contato} target="_blank" rel="noopener noreferrer" size="lg" block icon={WhatsAppIcon} className="mt-6">
              Pedir orçamento novo
            </Button>
          )}
        </div>
      </Folha>
    );
  }

  const issueDate = new Date(budget.created_at);
  const expiryDate = new Date(issueDate);
  expiryDate.setDate(expiryDate.getDate() + (budget.validity_days || 15));
  const isExpired = new Date() > expiryDate;

  const items = Array.isArray(budget.items) ? budget.items : [];
  const total = Number(budget.total || 0);
  const podeResponder = !isExpired && !accepted && !rejected;

  return (
    <Folha>
      <ConfirmModal
        open={confirmReject}
        message={`Recusar este orçamento? ${empresa} vai ser avisado.`}
        confirmLabel="Recusar"
        danger
        onConfirm={handleReject}
        onCancel={() => setConfirmReject(false)}
      />

      <Prestador profile={profile} primaryColor={primaryColor} />

      {accepted ? (
        <Faixa tipo="aceito">Você aceitou este orçamento</Faixa>
      ) : rejected ? (
        <Faixa tipo="recusado">Você recusou este orçamento</Faixa>
      ) : isExpired ? (
        <Faixa tipo="vencido">Prazo encerrado</Faixa>
      ) : (
        <Faixa tipo="espera">Aguardando sua resposta</Faixa>
      )}

      <article className="px-5 pb-6 pt-6 sm:px-7">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-heading text-ink">Orçamento</h1>
          <span className="num text-body font-bold text-ink">Nº {budget.display_id || "—"}</span>
        </div>
        <p className="mt-1 text-body text-ink-soft">
          Para <strong className="text-ink">{budget.client_name}</strong>
          {budget.client_address && <span className="block">{budget.client_address}</span>}
        </p>
        <p className="mt-1 text-body text-ink-soft">
          Emitido em <span className="num">{shortDate(issueDate)}</span> · vale até{" "}
          <span className="num">{shortDate(expiryDate)}</span>
        </p>

        <ul className="mt-5 border-t-[1.5px] border-ink" aria-label="Itens do orçamento">
          {items.map((item, idx) => {
            const qty = Number(item.quantity || item.qty || 1);
            const price = Number(item.price || item.unitPrice || 0);
            const lineTotal = qty * price;
            return (
              <li key={idx} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 border-b border-dashed border-line-strong py-3">
                <span className="break-words text-body font-semibold text-ink">{item.description || item.name}</span>
                <span className="num row-span-2 self-center text-body font-bold text-ink">{money(lineTotal)}</span>
                <span className="num text-caption text-ink-soft">
                  {qty} × {money(price)}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-2 flex items-baseline justify-between gap-3 border-t-[1.5px] border-ink pt-3">
          <span className="text-title text-ink">Total</span>
          <span className="num text-amount-lg font-bold text-ink">{money(total)}</span>
        </div>

        {accepted && (
          <p className="mt-6 rounded-control bg-accent-soft px-4 py-3 text-body text-ink">
            <strong>Pronto!</strong> {empresa} já foi avisado da sua aprovação. Agora é só combinar o dia do serviço.
          </p>
        )}
        {rejected && (
          <p className="mt-6 rounded-control bg-canvas px-4 py-3 text-body text-ink">
            Tudo certo. {empresa} foi avisado de que você recusou.
            {contato && " Se mudar de ideia, é só falar com ele."}
          </p>
        )}
        {(accepted || rejected) && contato && (
          <Button href={contato} target="_blank" rel="noopener noreferrer" variant="secondary" block icon={WhatsAppIcon} className="mt-4">
            Falar com {empresa}
          </Button>
        )}
      </article>

      {/* Ações presas embaixo, no alcance do polegar */}
      {podeResponder && (
        <div className="sticky bottom-0 z-sticky border-t border-line bg-surface px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:px-7">
          {actionError && (
            <p role="alert" className="mb-3 text-label text-danger">
              {actionError}
            </p>
          )}
          <Button size="lg" block icon={Check} loading={accepting} disabled={rejecting} onClick={handleAccept}>
            {accepting ? "Registrando…" : "Aceitar orçamento"}
          </Button>
          <div className={cx("mt-2 grid gap-2", contato && "grid-cols-2")}>
            <Button variant="secondary" loading={rejecting} disabled={accepting} onClick={() => setConfirmReject(true)}>
              {rejecting ? "Recusando…" : "Recusar"}
            </Button>
            {contato && (
              <Button variant="secondary" href={contato} target="_blank" rel="noopener noreferrer" icon={WhatsAppIcon}>
                Tirar dúvida
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Rodapé: selo só no plano grátis */}
      {!budget.is_pro && (
        <footer className="border-t border-line bg-canvas px-5 py-6 text-center sm:px-7">
          <p className="text-caption text-ink-soft">
            Orçamento gerado com{" "}
            <Link to="/?utm_source=link_orcamento" className="font-semibold text-ink underline underline-offset-4">
              UltraOrça
            </Link>
          </p>
          <div className="mx-auto mt-5 max-w-sm rounded-control border border-line bg-surface px-5 py-5">
            <p className="text-body font-bold text-ink">Crie orçamentos profissionais como este</p>
            <p className="mt-1 text-caption text-ink-soft">Comece grátis: 5 orçamentos por mês, sem cartão.</p>
            <Button to="/register?utm_source=link_orcamento" variant="secondary" size="sm" block className="mt-4">
              Criar minha conta grátis
            </Button>
          </div>
          <p className="mt-5 text-caption text-ink-soft">
            <DevStarterCredit source="orcamento" />
          </p>
        </footer>
      )}
    </Folha>
  );
}
