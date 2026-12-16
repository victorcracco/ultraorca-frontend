import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listClients, updateClient, deleteClient, whatsappLink } from "../services/clientService";
import { useToast } from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";

const money = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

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
      .catch(() => toast.error("Erro ao carregar clientes."))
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
      toast.error("Erro ao salvar.");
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
      toast.error("Erro ao excluir.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 pb-24">
      <ConfirmModal
        open={!!confirmDelete}
        message="Excluir este cliente? Os orçamentos dele continuam salvos."
        confirmLabel="Excluir"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      <h1 className="text-3xl font-bold text-gray-800 mb-1">Clientes</h1>
      <p className="text-gray-500 mb-6">Todo cliente de um orçamento entra aqui sozinho.</p>

      <input
        className="w-full p-3 border border-gray-300 rounded-xl mb-6 outline-none focus:border-blue-500"
        placeholder="🔎 Buscar por nome ou telefone"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <p className="text-gray-400 text-center py-12">Carregando...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          {clients.length === 0 ? "Seus clientes aparecem aqui depois do primeiro orçamento." : "Nenhum cliente encontrado."}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((c) => {
            const s = summarize(c);
            return (
              <li key={c.id}>
                <button onClick={() => setSelected(c)} className="w-full text-left bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 transition flex justify-between items-center gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-gray-800 truncate">{c.name}</p>
                    <p className="text-sm text-gray-500">
                      {s.count} {s.count === 1 ? "orçamento" : "orçamentos"}
                      {s.last ? ` · último em ${new Date(s.last).toLocaleDateString("pt-BR")}` : ""}
                    </p>
                  </div>
                  {s.received > 0 && <span className="text-sm font-bold text-green-700 whitespace-nowrap">{money(s.received)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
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
  const budgets = [...(client.budgets || [])].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const s = summarize(client);
  const field = "mt-1 w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-blue-500";
  const statusLabel = { accepted: "Aceito", rejected: "Recusado", in_negotiation: "Em negociação", pending: "Pendente" };

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-end md:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full md:max-w-lg md:rounded-2xl rounded-t-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold text-gray-800">{client.name}</h2>
            <p className="text-sm text-gray-500">{s.count} orçamentos · {money(s.received)} recebidos</p>
          </div>
          <button onClick={onClose} className="text-gray-400 text-2xl leading-none">×</button>
        </div>

        {form.phone && (
          <a href={whatsappLink(form.phone, `Olá, ${client.name.split(" ")[0]}!`)} target="_blank" rel="noopener noreferrer"
            className="block w-full py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl text-center">
            Chamar no WhatsApp
          </a>
        )}

        <label className="block text-sm text-gray-700">WhatsApp
          <input className={field} inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(14) 99999-9999" />
        </label>
        <label className="block text-sm text-gray-700">Endereço
          <input className={field} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </label>
        <label className="block text-sm text-gray-700">Anotações
          <textarea className={field} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Ex: prefere atendimento à tarde" />
        </label>
        <div className="flex gap-2">
          <button onClick={() => onSave(form)} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl">Salvar</button>
          <button onClick={onNewBudget} className="flex-1 py-3 border border-blue-200 text-blue-700 font-bold rounded-xl">Novo orçamento</button>
        </div>

        <div>
          <p className="text-xs font-bold text-gray-400 uppercase mb-2">Histórico</p>
          {budgets.length === 0 ? (
            <p className="text-sm text-gray-400">Nenhum orçamento ainda.</p>
          ) : (
            <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl">
              {budgets.map((b) => (
                <li key={b.id} className="flex justify-between items-center p-3 text-sm">
                  <span className="text-gray-600">
                    #{b.display_id || "—"} · {new Date(b.created_at).toLocaleDateString("pt-BR")} · {b.paid_at ? "💰 Pago" : statusLabel[b.status] || "Pendente"}
                  </span>
                  <span className="font-semibold text-gray-800">{money(b.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button onClick={onDelete} className="text-sm text-red-500 underline">Excluir cliente</button>
      </div>
    </div>
  );
}
