import React, { useState } from "react";
import { supabase } from "../services/supabase";
import { markBudgetPaid, unmarkBudgetPaid, getMyPlan, PAYMENT_METHODS } from "../services/budgetService";
import { useToast } from "./Toast";

const money = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

// Recebimento de um orçamento: registrar pagamento, gerar recibo, desfazer.
export default function PaymentSection({ budget, onUpdated }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState({ amount: Number(budget.total || 0).toFixed(2), method: "Pix", date: today() });

  if (budget.status === "rejected") return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await markBudgetPaid(budget.id, form);
      toast.success("Pagamento registrado!");
      setOpen(false);
      onUpdated?.(updated);
    } catch {
      toast.error("Não foi possível registrar o pagamento.");
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = async () => {
    try {
      const updated = await unmarkBudgetPaid(budget.id);
      toast.info("Pagamento desfeito.");
      onUpdated?.(updated);
    } catch {
      toast.error("Não foi possível desfazer.");
    }
  };

  const handleReceipt = async () => {
    setGenerating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const [{ data: profile }, plan, { generateReceiptPDF }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        getMyPlan(),
        import("../utils/generateReceiptPDF"),
      ]);
      await generateReceiptPDF({ budget, companyData: profile, isPro: plan.is_pro });
    } catch (error) {
      console.error(error);
      toast.error("Erro ao gerar o recibo.");
    } finally {
      setGenerating(false);
    }
  };

  if (budget.paid_at) {
    return (
      <div className="border border-green-200 bg-green-50 rounded-xl p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-green-800 font-bold">💰 Pago: {money(budget.paid_amount)}</p>
            <p className="text-sm text-green-700">
              {new Date(budget.paid_at).toLocaleDateString("pt-BR")}
              {budget.payment_method ? ` · ${budget.payment_method}` : ""}
            </p>
          </div>
          <button onClick={handleUndo} className="text-xs text-gray-500 underline">Desfazer</button>
        </div>
        <button
          onClick={handleReceipt}
          disabled={generating}
          className="mt-3 w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition disabled:opacity-60"
        >
          {generating ? "Gerando recibo..." : "🧾 Gerar recibo em PDF"}
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full py-3 border-2 border-dashed border-green-300 text-green-700 font-bold rounded-xl hover:bg-green-50 transition"
      >
        💰 O cliente pagou? Registrar pagamento
      </button>
    );
  }

  return (
    <div className="border border-green-200 rounded-xl p-4 space-y-3">
      <p className="font-bold text-gray-800">Registrar pagamento</p>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm text-gray-600">
          Valor recebido (R$)
          <input type="number" min="0" step="0.01" inputMode="decimal" value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="mt-1 w-full p-2.5 border border-gray-300 rounded-lg" />
        </label>
        <label className="text-sm text-gray-600">
          Data
          <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="mt-1 w-full p-2.5 border border-gray-300 rounded-lg" />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {PAYMENT_METHODS.map((m) => (
          <button key={m} type="button" onClick={() => setForm({ ...form, method: m })}
            className={`px-3 py-1.5 rounded-full text-sm font-semibold border ${form.method === m ? "bg-green-600 text-white border-green-600" : "border-gray-300 text-gray-600"}`}>
            {m}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <button onClick={handleSave} disabled={saving}
          className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl disabled:opacity-60">
          {saving ? "Salvando..." : "Confirmar pagamento"}
        </button>
        <button onClick={() => setOpen(false)} className="px-4 py-3 border border-gray-200 rounded-xl text-gray-600">Cancelar</button>
      </div>
    </div>
  );
}
