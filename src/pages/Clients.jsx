import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, SearchX, Users, ChevronRight, Plus, Trash2 } from "lucide-react";
import { listClients, updateClient, deleteClient, whatsappLink } from "../services/clientService";
import { useToast } from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import Header from "../components/Header";
import Button from "../components/Button";
import Input, { Textarea } from "../components/Input";
import Sheet from "../components/Sheet";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import WhatsAppIcon from "../components/icons/WhatsAppIcon";
import { money, shortDate } from "../utils/format";

const iniciais = (nome = "") =>
  nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || "").join("") || "?";

function summarize(client) {
  const budgets = client.budgets || [];
  const received = budgets.reduce((acc, b) => acc + (b.paid_at ? Number(b.paid_amount || 0) : 0), 0);
  const last = budgets.reduce((d, b) => (!d || b.created_at > d ? b.created_at : d), null);
  return { count: budgets.length, received, last };
}

export default function Clients() {
  const toast = useToast();
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    listClients()
      .then(setClients)
      .catch(() => toast.error("Não deu para carregar os clientes. Confira a internet e recarregue a página."))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter((c) => c.name.toLowerCase().includes(term) || (c.phone || "").includes(term));
  }, [clients, search]);

  const handleSave = async (fields) => {
    try {
      await updateClient(selected.id, fields);
      setClients((prev) => prev.map((c) => (c.id === selected.id ? { ...c, ...fields } : c)));
      setSelected((s) => ({ ...s, ...fields }));
      toast.success("Cliente atualizado.");
    } catch {
      toast.error("Não deu para salvar. Tente de novo.");
    }
  };

  const handleDelete = async () => {
    const id = confirmDelete;
    setConfirmDelete(null);
    try {
      await deleteClient(id);
      setClients((prev) => prev.filter((c) => c.id !== id));
      setSelected(null);
      toast.success("Cliente excluído. Os orçamentos dele continuam salvos.");
    } catch {
      toast.error("Não deu para excluir. Tente de novo.");
    }
  };

  return (
    <div className="space-y-5">
      <ConfirmModal
        open={!!confirmDelete}
        message="Excluir este cliente? Os orçamentos dele continuam salvos."
        confirmLabel="Excluir"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      <Header title="Clientes" description="Todo cliente de um orçamento entra aqui sozinho." />

      {(loading || clients.length > 0) && (
        <Input
          label="Buscar por nome ou telefone"
          labelClassName="sr-only"
          type="search"
          enterKeyHint="search"
          placeholder="Buscar por nome ou telefone"
          prefix={<Search size={20} strokeWidth={2} />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Carregando clientes">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-[4.5rem] rounded-sheet" />
          ))}
        </div>
      ) : clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum cliente ainda"
          action={<Button to="/app/new-budget" icon={Plus} block>Criar orçamento</Button>}
        >
          Quando você cria um orçamento, o cliente é salvo aqui com o WhatsApp e o histórico.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={`Nenhum cliente com “${search}”`}
          action={<Button variant="secondary" block onClick={() => setSearch("")}>Limpar busca</Button>}
        >
          Confira o nome ou busque pelo telefone.
        </EmptyState>
      ) : (
        <>
          <ul className="panel divide-y divide-line overflow-hidden" aria-label="Clientes">
            {filtered.map((c) => {
              const s = summarize(c);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(c)}
                    className="flex w-full items-center gap-3 py-3 pl-4 pr-3 text-left hover:bg-canvas/60"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-canvas text-label text-ink" aria-hidden="true">
                      {iniciais(c.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-bold text-ink">{c.name}</span>
                      <span className="block text-caption text-ink-soft">
                        <span className="num">{s.count}</span> {s.count === 1 ? "orçamento" : "orçamentos"}
                        {s.last ? (
                          <>
                            {" · último "}
                            <span className="num">{shortDate(s.last)}</span>
                          </>
                        ) : null}
                      </span>
                      {s.received > 0 && (
                        <span className="block text-caption text-ink sm:hidden">
                          <span className="num font-bold">{money(s.received)}</span> recebido
                        </span>
                      )}
                    </span>
                    {s.received > 0 && (
                      <span className="hidden shrink-0 text-right sm:block">
                        <span className="num block text-body font-bold text-ink">{money(s.received)}</span>
                        <span className="block text-caption text-ink-soft">recebido</span>
                      </span>
                    )}
                    <ChevronRight size={22} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ink-soft" />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-center text-caption text-ink-soft">
            <span className="num">{filtered.length}</span> de <span className="num">{clients.length}</span> clientes
          </p>
        </>
      )}

      {selected && (
        <ClientModal
          client={selected}
          onClose={() => setSelected(null)}
          onSave={handleSave}
          onDelete={() => setConfirmDelete(selected.id)}
          onNewBudget={() => navigate("/app/new-budget")}
        />
      )}
    </div>
  );
}

function ClientModal({ client, onClose, onSave, onDelete, onNewBudget }) {
  const [form, setForm] = useState({ phone: client.phone || "", address: client.address || "", notes: client.notes || "" });
  const [saving, setSaving] = useState(false);
  const budgets = [...(client.budgets || [])].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const s = summarize(client);
  const mudou =
    form.phone !== (client.phone || "") || form.address !== (client.address || "") || form.notes !== (client.notes || "");

  const salvar = async () => {
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={client.name}
      description={`${s.count} ${s.count === 1 ? "orçamento" : "orçamentos"} · ${money(s.received)} recebido`}
      footer={
        <div className={form.phone ? "grid grid-cols-[auto_minmax(0,1fr)] gap-3" : "grid grid-cols-1"}>
          <Button variant={form.phone ? "secondary" : "primary"} icon={form.phone ? undefined : Plus} className="whitespace-nowrap" onClick={onNewBudget}>
            Criar orçamento
          </Button>
          {form.phone && (
            <Button
              icon={WhatsAppIcon}
              href={whatsappLink(form.phone, `Olá, ${client.name.split(" ")[0]}!`)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Chamar ${client.name.split(" ")[0]} no WhatsApp`}
            >
              Chamar
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <section aria-labelledby="titulo-dados-cliente" className="space-y-4">
          <h3 id="titulo-dados-cliente" className="text-title text-ink">Dados do cliente</h3>
          <Input
            label="WhatsApp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="(14) 99999-9999"
            hint="Com o número salvo, você chama o cliente num toque."
          />
          <Input label="Endereço" optional value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <Textarea
            label="Anotações"
            optional
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Ex: prefere atendimento à tarde"
          />
          {mudou && (
            <Button variant="dark" block loading={saving} onClick={salvar}>
              Salvar alterações
            </Button>
          )}
        </section>

        <section aria-labelledby="titulo-historico">
          <h3 id="titulo-historico" className="mb-2 text-title text-ink">Histórico</h3>
          {budgets.length === 0 ? (
            <p className="text-body text-ink-soft">Nenhum orçamento ainda.</p>
          ) : (
            <ul className="border-t-[1.5px] border-ink">
              {budgets.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 border-b border-dashed border-line-strong py-2.5">
                  <span className="min-w-0">
                    <span className="num block text-caption text-ink-soft">
                      Nº {b.display_id || "—"} · {shortDate(b.created_at)}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {b.paid_at ? <StatusBadge paid /> : <StatusBadge status={b.status} />}
                    </span>
                  </span>
                  <span className="num shrink-0 text-body font-bold text-ink">{money(b.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="border-t border-line pt-4">
          <Button variant="ghost-danger" size="sm" icon={Trash2} onClick={onDelete}>
            Excluir cliente
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
