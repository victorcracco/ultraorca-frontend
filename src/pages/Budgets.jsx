import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus, Search, Pencil, Link2, Copy, Trash2, ChevronDown, ReceiptText, SearchX, Check, ChevronRight,
} from "lucide-react";
import { getBudgets, deleteBudget, toggleBudgetPublic, updateBudgetStatus, duplicateBudget } from "../services/budgetService";
import { useToast } from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import PaymentSection from "../components/PaymentSection";
import Header from "../components/Header";
import Button, { IconButton } from "../components/Button";
import Input, { Select } from "../components/Input";
import Sheet from "../components/Sheet";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import WhatsAppIcon from "../components/icons/WhatsAppIcon";
import { STATUS, STATUS_ESCOLHA } from "../components/status";
import { money, shortDate } from "../utils/format";
import { cx } from "../utils/cx";

// Prazo do orçamento (para o selo "Vencido")
const venceu = (b) => {
  const d = new Date(b.created_at);
  d.setDate(d.getDate() + (b.validity_days || 15));
  return new Date() > d;
};

export default function Budgets() {
  const toast = useToast();
  const navigate = useNavigate();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [sortBy, setSortBy] = useState("date_desc");
  const [viewBudget, setViewBudget] = useState(null); // modal de detalhes
  const [copiedId, setCopiedId] = useState(null); // feedback inline do botão compartilhar
  const [statusDropdown, setStatusDropdown] = useState(null); // id do orçamento com dropdown aberto
  const statusDropdownRef = useRef(null);

  useEffect(() => {
    fetchBudgets();
  }, []);

  // Fecha o menu de status ao clicar fora ou com Esc
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target)) {
        setStatusDropdown(null);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setStatusDropdown(null);
    };
    document.addEventListener("click", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  async function fetchBudgets() {
    setLoading(true);
    const data = await getBudgets();
    setBudgets(data);
    setLoading(false);
  }

  const handleStatusChange = async (budgetId, newStatus) => {
    setStatusDropdown(null);
    try {
      await updateBudgetStatus(budgetId, newStatus);
      setBudgets((prev) => prev.map((b) => b.id === budgetId ? { ...b, status: newStatus } : b));
      return true;
    } catch {
      toast.error("Não deu para mudar o status. Tente de novo.");
      return false;
    }
  };

  const handleDuplicate = async (budget) => {
    try {
      const newBudget = await duplicateBudget(budget.id);
      setBudgets((prev) => [newBudget, ...prev]);
      toast.success("Orçamento duplicado com sucesso!");
    } catch {
      toast.error("Não foi possível duplicar o orçamento.");
    }
  };

  const filteredBudgets = budgets
    .filter((b) => {
      const term = searchTerm.toLowerCase().replace(/^#/, "");
      return (
        b.client_name?.toLowerCase().includes(term) ||
        String(b.display_id || "").includes(term)
      );
    })
    .sort((a, b) => {
      if (sortBy === "date_desc") return new Date(b.created_at) - new Date(a.created_at);
      if (sortBy === "date_asc") return new Date(a.created_at) - new Date(b.created_at);
      if (sortBy === "value_desc") return Number(b.total) - Number(a.total);
      if (sortBy === "value_asc") return Number(a.total) - Number(b.total);
      if (sortBy === "client") return (a.client_name || "").localeCompare(b.client_name || "");
      return 0;
    });

  const handleSelectAll = (e) =>
    setSelectedIds(e.target.checked ? filteredBudgets.map((b) => b.id) : []);

  const handleSelectOne = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const handleDelete = (id) => setConfirmDelete({ id, bulk: false });
  const handleBulkDelete = () => setConfirmDelete({ ids: selectedIds, bulk: true });

  const executeDelete = async () => {
    const { id, ids, bulk } = confirmDelete;
    setConfirmDelete(null);
    setLoading(true);
    try {
      if (bulk) {
        await Promise.all(ids.map((i) => deleteBudget(i)));
        setBudgets((prev) => prev.filter((b) => !ids.includes(b.id)));
        setSelectedIds([]);
        toast.success(`${ids.length} orçamentos excluídos.`);
      } else {
        await deleteBudget(id);
        setBudgets((prev) => prev.filter((b) => b.id !== id));
        setSelectedIds((prev) => prev.filter((x) => x !== id));
        toast.success("Orçamento excluído.");
      }
    } catch {
      toast.error("Não deu para excluir. Tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  const ensurePublicLink = async (budget) => {
    if (!budget.is_public) {
      try {
        await toggleBudgetPublic(budget.id, true);
        setBudgets((prev) =>
          prev.map((b) => (b.id === budget.id ? { ...b, is_public: true } : b))
        );
      } catch {
        toast.error("Não foi possível gerar o link.");
        return null;
      }
    }
    return `${window.location.origin}/orcamento/${budget.id}`;
  };

  const handleShareLink = async (budget) => {
    const link = await ensurePublicLink(budget);
    if (!link) return;
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(link);
    } catch { /* área de transferência indisponível */ }
    toast.success("Link copiado! Compartilhe com seu cliente.");
    setCopiedId(budget.id);
    setTimeout(() => setCopiedId(null), 3000);
  };

  const handleWhatsAppShare = async (budget) => {
    const link = await ensurePublicLink(budget);
    if (!link) return;
    const text = `Olá, ${budget.client_name}! Segue o orçamento *#${budget.display_id}* para sua análise.\n\nSe desejar aceitar esta proposta, clique no link abaixo:\n${link}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  const totalValue = filteredBudgets.reduce((acc, b) => acc + Number(b.total || 0), 0);

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const acceptedLast30 = budgets.filter((b) => b.status === "accepted" && new Date(b.created_at) >= thirtyDaysAgo);
  const acceptedLast30Value = acceptedLast30.reduce((acc, b) => acc + Number(b.total || 0), 0);
  const rejectedLast30 = budgets.filter((b) => b.status === "rejected" && new Date(b.created_at) >= thirtyDaysAgo);
  const rejectedLast30Value = rejectedLast30.reduce((acc, b) => acc + Number(b.total || 0), 0);

  const resumo = [
    { rotulo: "Valor total", valor: money(totalValue), extra: "dos resultados" },
    { rotulo: "Valor médio", valor: money(filteredBudgets.length > 0 ? totalValue / filteredBudgets.length : 0), extra: "por orçamento" },
    { rotulo: "Aceitos em 30 dias", valor: money(acceptedLast30Value), extra: `${acceptedLast30.length} orçamento${acceptedLast30.length !== 1 ? "s" : ""}` },
    { rotulo: "Recusados em 30 dias", valor: money(rejectedLast30Value), extra: `${rejectedLast30.length} orçamento${rejectedLast30.length !== 1 ? "s" : ""}` },
  ];

  const allSelected = filteredBudgets.length > 0 && selectedIds.length === filteredBudgets.length;

  // Menu de status (desktop): o selo vira botão
  const statusMenu = (b) => (
    <div className="relative inline-block" ref={statusDropdown === b.id ? statusDropdownRef : null}>
      <button
        type="button"
        onClick={() => setStatusDropdown(statusDropdown === b.id ? null : b.id)}
        aria-expanded={statusDropdown === b.id}
        aria-label={`Status: ${STATUS[b.status]?.label || "Aguardando"}. Mudar status`}
        className="inline-flex min-h-touch items-center gap-1 rounded-field px-1 hover:bg-canvas"
      >
        <StatusBadge status={b.status} />
        <ChevronDown size={16} strokeWidth={2.25} aria-hidden="true" className="text-ink-soft" />
      </button>
      {statusDropdown === b.id && (
        <ul className="absolute left-0 top-full z-sticky mt-1 min-w-[12rem] rounded-control border border-line bg-surface py-1 shadow-raise animate-scale-in origin-top-left">
          {STATUS_ESCOLHA.map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => handleStatusChange(b.id, s)}
                aria-current={b.status === s || undefined}
                className="flex min-h-touch w-full items-center justify-between gap-3 px-3 hover:bg-canvas"
              >
                <StatusBadge status={s} />
                {b.status === s && <Check size={18} strokeWidth={2.5} aria-hidden="true" className="text-ink" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <ConfirmModal
        open={!!confirmDelete}
        message={
          confirmDelete?.bulk
            ? `Excluir ${confirmDelete?.ids?.length} orçamentos selecionados? Não dá para desfazer.`
            : "Excluir este orçamento? Não dá para desfazer."
        }
        confirmLabel="Excluir"
        danger
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      <Header
        title="Orçamentos"
        description={loading ? "Carregando…" : `${budgets.length} orçamento${budgets.length !== 1 ? "s" : ""} no total`}
        actions={
          <Button to="/app/new-budget" icon={Plus}>
            Criar orçamento
          </Button>
        }
      />

      {/* Busca e ordem */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <Input
          label="Buscar por cliente ou número"
          labelClassName="sr-only"
          type="search"
          enterKeyHint="search"
          placeholder="Buscar por cliente ou Nº"
          prefix={<Search size={20} strokeWidth={2} />}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Select label="Ordenar" labelClassName="sr-only" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="date_desc">Mais recentes</option>
          <option value="date_asc">Mais antigos</option>
          <option value="value_desc">Maior valor</option>
          <option value="value_asc">Menor valor</option>
          <option value="client">Cliente (A-Z)</option>
        </Select>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-control bg-ink py-2 pl-4 pr-2 text-surface on-dark">
          <span className="num flex-1 text-label">
            {selectedIds.length} selecionado{selectedIds.length !== 1 ? "s" : ""}
          </span>
          <button type="button" onClick={() => setSelectedIds([])} className="min-h-touch rounded-field px-3 text-label underline underline-offset-4 hover:bg-surface/10">
            Limpar seleção
          </button>
          <Button variant="danger" size="sm" icon={Trash2} onClick={handleBulkDelete}>
            Excluir
          </Button>
        </div>
      )}

      {/* Resumo */}
      {!loading && filteredBudgets.length > 0 && (
        <dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-line xl:grid-cols-4">
          {resumo.map((r) => (
            <div key={r.rotulo} className="bg-surface px-4 py-3">
              <dt className="text-caption text-ink-soft">{r.rotulo}</dt>
              <dd className="num mt-0.5 text-title font-bold text-ink">{r.valor}</dd>
              <dd className="text-caption text-ink-soft">{r.extra}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* Lista */}
      {loading ? (
        <div className="space-y-3" role="status" aria-label="Carregando orçamentos">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-24 rounded-sheet" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Nenhum orçamento ainda"
          action={<Button to="/app/new-budget" icon={Plus} block>Criar orçamento</Button>}
        >
          Crie o primeiro e ele aparece aqui, com o status de cada um.
        </EmptyState>
      ) : filteredBudgets.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={`Nada encontrado para “${searchTerm}”`}
          action={<Button variant="secondary" block onClick={() => setSearchTerm("")}>Limpar busca</Button>}
        >
          Confira o nome do cliente ou busque pelo número do orçamento.
        </EmptyState>
      ) : (
        <>
          {/* ===== ATÉ 1279 px: lista; o toque abre o detalhe ===== */}
          <ul className="space-y-3 xl:hidden" aria-label="Orçamentos">
            {filteredBudgets.map((b) => {
              const marcado = selectedIds.includes(b.id);
              return (
                <li key={b.id} className={cx("panel flex items-stretch overflow-hidden", marcado && "border-ink")}>
                  <label className="grid w-12 shrink-0 cursor-pointer place-items-center border-r border-line has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-ink">
                    <input
                      type="checkbox"
                      className="h-5 w-5 cursor-pointer accent-ink"
                      checked={marcado}
                      onChange={() => handleSelectOne(b.id)}
                      aria-label={`Selecionar orçamento Nº ${b.display_id || "—"} de ${b.client_name}`}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setViewBudget(b)}
                    className="flex min-w-0 flex-1 items-center gap-2 py-3 pl-4 pr-2 text-left hover:bg-canvas/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-body font-bold text-ink">{b.client_name}</span>
                        <span className="num shrink-0 text-body font-bold text-ink">{money(b.total)}</span>
                      </span>
                      <span className="num mt-0.5 block text-caption text-ink-soft">
                        Nº {b.display_id || "—"} · {shortDate(b.created_at)}
                      </span>
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        <StatusBadge status={b.status} expired={venceu(b)} />
                        {b.paid_at && <StatusBadge paid />}
                      </span>
                    </span>
                    <ChevronRight size={22} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ink-soft" />
                  </button>
                </li>
              );
            })}
          </ul>

          {/* ===== 1280 px OU MAIS: tabela ===== */}
          <div className="panel hidden overflow-x-auto xl:block">
            <table className="w-full text-left">
              <caption className="sr-only">Seus orçamentos</caption>
              <thead className="border-b border-line text-caption text-ink-soft">
                <tr>
                  <th scope="col" className="w-14 py-0 pl-2">
                    <label className="grid h-11 w-11 cursor-pointer place-items-center rounded-field hover:bg-ink/5">
                      <input
                        type="checkbox"
                        className="h-5 w-5 cursor-pointer accent-ink"
                        onChange={handleSelectAll}
                        checked={allSelected}
                        aria-label="Selecionar todos"
                      />
                    </label>
                  </th>
                  <th scope="col" className="w-28 px-3 py-2 font-semibold">Nº e data</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Cliente</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Status</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Valor</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-line-strong">
                {filteredBudgets.map((b) => (
                  <tr key={b.id} className={cx("transition-colors duration-fast hover:bg-canvas/60", selectedIds.includes(b.id) && "bg-canvas")}>
                    <td className="py-1 pl-2">
                      <label className="grid h-11 w-11 cursor-pointer place-items-center rounded-field hover:bg-ink/5">
                        <input
                          type="checkbox"
                          className="h-5 w-5 cursor-pointer accent-ink"
                          checked={selectedIds.includes(b.id)}
                          onChange={() => handleSelectOne(b.id)}
                          aria-label={`Selecionar orçamento Nº ${b.display_id || "—"}`}
                        />
                      </label>
                    </td>
                    <td className="num px-3 py-2">
                      <span className="block text-body font-bold text-ink">{b.display_id || "—"}</span>
                      <span className="block text-caption text-ink-soft">{shortDate(b.created_at)}</span>
                    </td>
                    <td className="max-w-[16rem] px-3 py-1">
                      <button
                        type="button"
                        onClick={() => setViewBudget(b)}
                        className="block min-h-touch max-w-full truncate rounded-field py-2.5 text-left text-body font-bold text-ink underline-offset-4 hover:underline"
                      >
                        {b.client_name}
                      </button>
                      {b.client_address && <p className="truncate text-caption text-ink-soft">{b.client_address}</p>}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {statusMenu(b)}
                        {b.paid_at && <StatusBadge paid />}
                      </div>
                    </td>
                    <td className="num whitespace-nowrap px-3 py-2 text-right text-body font-bold text-ink">{money(b.total)}</td>
                    <td className="py-2 pr-2">
                      <div className="flex items-center justify-end">
                        <IconButton icon={Pencil} label="Editar" size={20} onClick={() => navigate(`/app/new-budget?id=${b.id}`)} />
                        <IconButton icon={WhatsAppIcon} label="Enviar no WhatsApp" size={20} onClick={() => handleWhatsAppShare(b)} />
                        <IconButton
                          icon={copiedId === b.id ? Check : Link2}
                          label={copiedId === b.id ? "Link copiado" : "Copiar link"}
                          size={20}
                          onClick={() => handleShareLink(b)}
                        />
                        <IconButton icon={Copy} label="Duplicar" size={20} onClick={() => handleDuplicate(b)} />
                        <IconButton icon={Trash2} label="Excluir" size={20} tone="danger" onClick={() => handleDelete(b.id)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-center text-caption text-ink-soft">
            Mostrando <span className="num">{filteredBudgets.length}</span> de <span className="num">{budgets.length}</span> orçamentos
          </p>
        </>
      )}

      {/* Detalhe do orçamento */}
      {viewBudget && (
        <BudgetDetailModal
          budget={viewBudget}
          onClose={() => setViewBudget(null)}
          onEdit={(id) => navigate(`/app/new-budget?id=${id}`)}
          onUpdated={(updated) => {
            setBudgets((prev) => prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)));
            setViewBudget((v) => ({ ...v, ...updated }));
          }}
          onStatusChange={async (s) => {
            if (await handleStatusChange(viewBudget.id, s)) setViewBudget((v) => ({ ...v, status: s }));
          }}
          onWhatsApp={() => handleWhatsAppShare(viewBudget)}
          onCopyLink={() => handleShareLink(viewBudget)}
          copied={copiedId === viewBudget.id}
          onDuplicate={() => {
            handleDuplicate(viewBudget);
            setViewBudget(null);
          }}
          onDelete={() => {
            handleDelete(viewBudget.id);
            setViewBudget(null);
          }}
        />
      )}
    </div>
  );
}

function BudgetDetailModal({ budget, onClose, onEdit, onUpdated, onStatusChange, onWhatsApp, onCopyLink, copied, onDuplicate, onDelete }) {
  const issueDate = new Date(budget.created_at);
  const expiryDate = new Date(issueDate);
  expiryDate.setDate(expiryDate.getDate() + (budget.validity_days || 15));
  const isExpired = new Date() > expiryDate;
  const items = Array.isArray(budget.items) ? budget.items : [];
  const total = Number(budget.total || 0);

  return (
    <Sheet
      open
      onClose={onClose}
      size="lg"
      title={budget.client_name}
      description={`Nº ${budget.display_id || "—"} · emitido em ${shortDate(issueDate)}`}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" icon={Pencil} onClick={() => { onClose(); onEdit(budget.id); }}>
            Editar
          </Button>
          <Button icon={WhatsAppIcon} onClick={onWhatsApp}>
            Enviar
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Situação */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={budget.status} expired={isExpired} />
            {budget.paid_at && <StatusBadge paid />}
          </div>
          <p className={cx("text-caption", isExpired && budget.status !== "accepted" ? "font-semibold text-danger" : "text-ink-soft")}>
            {isExpired ? "Validade terminou em " : "Vale até "}
            <span className="num">{shortDate(expiryDate)}</span> ({budget.validity_days || 15} dias)
          </p>
          {budget.client_address && <p className="text-body text-ink-soft">{budget.client_address}</p>}
        </div>

        {/* Itens */}
        <div>
          <ul className="border-t-[1.5px] border-ink" aria-label="Itens">
            {items.map((item, idx) => {
              const qty = Number(item.quantity || 1);
              const price = Number(item.price || 0);
              return (
                <li key={idx} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-dashed border-line-strong py-2.5">
                  <span className="break-words text-body text-ink">{item.description}</span>
                  <span className="num row-span-2 self-center text-body font-bold text-ink">{money(qty * price)}</span>
                  <span className="num text-caption text-ink-soft">
                    {qty} × {money(price)}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-1 flex items-baseline justify-between border-t-[1.5px] border-ink pt-3">
            <span className="text-title text-ink">Total</span>
            <span className="num text-amount font-bold text-ink">{money(total)}</span>
          </div>
        </div>

        {/* Recebimento e recibo */}
        <PaymentSection budget={budget} onUpdated={onUpdated} />

        {/* Mudar o status à mão */}
        <fieldset>
          <legend className="mb-2 text-label text-ink">Mudar status</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STATUS_ESCOLHA.map((s) => {
              const { label, Icon } = STATUS[s];
              const atual = budget.status === s || (!budget.status && s === "pending");
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={atual}
                  onClick={() => !atual && onStatusChange(s)}
                  className={cx(
                    "flex min-h-touch items-center justify-center gap-1.5 rounded-field border-[1.5px] px-2 text-label transition-colors duration-fast",
                    atual ? "border-ink bg-ink text-surface" : "border-line-strong text-ink hover:border-ink"
                  )}
                >
                  <Icon size={18} strokeWidth={2.25} aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Outras ações */}
        <div className="grid grid-cols-1 gap-2 border-t border-line pt-4 sm:grid-cols-3">
          <Button variant="ghost" size="sm" icon={copied ? Check : Link2} onClick={onCopyLink}>
            {copied ? "Link copiado" : "Copiar link"}
          </Button>
          <Button variant="ghost" size="sm" icon={Copy} onClick={onDuplicate}>
            Duplicar
          </Button>
          <Button variant="ghost-danger" size="sm" icon={Trash2} onClick={onDelete}>
            Excluir
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
