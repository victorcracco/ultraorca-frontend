import React, { useState } from "react";
import { Banknote, ReceiptText, Undo2 } from "lucide-react";
import { supabase } from "../services/supabase";
import { markBudgetPaid, unmarkBudgetPaid, getMyPlan, PAYMENT_METHODS } from "../services/budgetService";
import { useToast } from "./Toast";
import Button from "./Button";
import Input from "./Input";
import { money } from "../utils/format";
import { cx } from "../utils/cx";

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
      toast.error("Não deu para registrar o pagamento. Confira a internet e tente de novo.");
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
      toast.error("Não deu para desfazer. Tente de novo.");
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
      toast.error("Não deu para gerar o recibo. Tente de novo.");
    } finally {
      setGenerating(false);
    }
  };

  if (budget.paid_at) {
    return (
      <section aria-label="Pagamento" className="rounded-control bg-accent-soft p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-field bg-accent text-surface">
              <Banknote size={22} strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <p className="text-body font-bold text-ink">
                Pago: <span className="num">{money(budget.paid_amount)}</span>
              </p>
              <p className="text-caption text-ink-soft">
                <span className="num">{new Date(budget.paid_at).toLocaleDateString("pt-BR")}</span>
                {budget.payment_method ? ` · ${budget.payment_method}` : ""}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" icon={Undo2} onClick={handleUndo} className="-mr-2 -mt-1">
            Desfazer
          </Button>
        </div>
        <Button block icon={ReceiptText} loading={generating} onClick={handleReceipt} className="mt-4">
          {generating ? "Gerando recibo…" : "Gerar recibo"}
        </Button>
      </section>
    );
  }

  if (!open) {
    return (
      <section aria-label="Pagamento" className="rounded-control border-[1.5px] border-dashed border-line-strong p-4">
        <p className="mb-3 text-body text-ink-soft">O cliente pagou? Registre para o valor entrar no Meu Caixa e gerar o recibo.</p>
        <Button variant="secondary" block icon={Banknote} onClick={() => setOpen(true)}>
          Registrar pagamento
        </Button>
      </section>
    );
  }

  return (
    <section aria-labelledby="titulo-pagamento" className="space-y-4 rounded-control border-[1.5px] border-ink p-4">
      <p id="titulo-pagamento" className="text-title text-ink">Registrar pagamento</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          label="Valor recebido"
          prefix="R$"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          inputClassName="num"
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })}
        />
        <Input label="Data" type="date" inputClassName="num" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
      </div>
      <fieldset>
        <legend className="mb-2 text-label text-ink">Forma de pagamento</legend>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHODS.map((m) => (
            <label
              key={m}
              className={cx(
                "inline-flex min-h-touch cursor-pointer items-center rounded-full border-[1.5px] px-4 text-label transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-ink",
                form.method === m ? "border-ink bg-ink text-surface" : "border-line-strong text-ink hover:border-ink"
              )}
            >
              <input type="radio" name={`forma-${budget.id}`} value={m} checked={form.method === m} onChange={() => setForm({ ...form, method: m })} className="sr-only" />
              {m}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <Button icon={Banknote} loading={saving} onClick={handleSave}>
          {saving ? "Salvando…" : "Confirmar pagamento"}
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </div>
    </section>
  );
}
