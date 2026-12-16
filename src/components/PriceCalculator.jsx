import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import Sheet from "./Sheet";
import Button from "./Button";
import Input from "./Input";
import { money } from "../utils/format";

const HOUR_KEY = "ultraorca_valor_hora";
const MARGIN_KEY = "ultraorca_margem";
const num = (v) => Number(String(v).replace(",", ".")) || 0;

function readNumber(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

// Calcula o preço de um serviço a partir do custo e do lucro desejado.
export default function PriceCalculator({ onAdd, onClose }) {
  const [description, setDescription] = useState("");
  const [material, setMaterial] = useState("");
  const [hours, setHours] = useState("");
  const [hourRate, setHourRate] = useState(() => readNumber(HOUR_KEY, ""));
  const [other, setOther] = useState("");
  const [margin, setMargin] = useState(() => readNumber(MARGIN_KEY, "30"));

  const { cost, price, profit } = useMemo(() => {
    const c = num(material) + num(hours) * num(hourRate) + num(other);
    const p = c * (1 + num(margin) / 100);
    return { cost: c, price: Math.round(p * 100) / 100, profit: p - c };
  }, [material, hours, hourRate, other, margin]);

  const handleAdd = () => {
    try {
      localStorage.setItem(HOUR_KEY, String(hourRate));
      localStorage.setItem(MARGIN_KEY, String(margin));
    } catch { /* sem armazenamento local */ }
    onAdd({ description: description.trim() || "Serviço", price });
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title="Calcular preço"
      description="Some seus custos e diga quanto quer ganhar em cima. O app sugere o preço."
      size="sm"
      footer={
        <>
          <dl className="mb-4 space-y-1.5 text-body">
            <div className="flex justify-between text-ink-soft">
              <dt>Seu custo</dt>
              <dd className="num">{money(cost)}</dd>
            </div>
            <div className="flex justify-between text-ink-soft">
              <dt>Seu lucro</dt>
              <dd className="num">{money(profit)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-2">
              <dt className="text-title">Preço sugerido</dt>
              <dd className="num text-amount font-bold text-ink">{money(price)}</dd>
            </div>
          </dl>
          <Button block size="lg" icon={Plus} onClick={handleAdd} disabled={price <= 0}>
            Adicionar ao orçamento
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input label="O que é o serviço?" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Instalação de chuveiro" />
        <Input label="Material" prefix="R$" inputMode="decimal" value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="0,00" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Horas de trabalho" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="Ex: 3" />
          <Input label="Valor da sua hora" prefix="R$" inputMode="decimal" value={hourRate} onChange={(e) => setHourRate(e.target.value)} placeholder="50" />
        </div>
        <Input
          label="Outros custos"
          hint="Transporte, ajudante, aluguel de ferramenta."
          prefix="R$"
          inputMode="decimal"
          value={other}
          onChange={(e) => setOther(e.target.value)}
          placeholder="0,00"
        />
        <Input label="Lucro em cima do custo" suffix="%" inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} />
      </div>
    </Sheet>
  );
}
