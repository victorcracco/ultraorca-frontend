import React, { useMemo, useState } from "react";

const HOUR_KEY = "ultraorca_valor_hora";
const MARGIN_KEY = "ultraorca_margem";
const money = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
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

  const field = "mt-1 w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-blue-500";

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-end md:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">🧮 Calcular preço</h2>
          <button onClick={onClose} className="text-gray-400 text-2xl leading-none">×</button>
        </div>
        <p className="text-sm text-gray-500">Some seus custos e diga quanto quer ganhar em cima. O app sugere o preço.</p>

        <label className="block text-sm text-gray-700">O que é o serviço?
          <input className={field} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Instalação de chuveiro" />
        </label>
        <label className="block text-sm text-gray-700">Material (R$)
          <input className={field} inputMode="decimal" value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="0,00" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-gray-700">Horas de trabalho
            <input className={field} inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="Ex: 3" />
          </label>
          <label className="block text-sm text-gray-700">Valor da sua hora (R$)
            <input className={field} inputMode="decimal" value={hourRate} onChange={(e) => setHourRate(e.target.value)} placeholder="Ex: 50" />
          </label>
        </div>
        <label className="block text-sm text-gray-700">Outros custos: transporte, ajudante (R$)
          <input className={field} inputMode="decimal" value={other} onChange={(e) => setOther(e.target.value)} placeholder="0,00" />
        </label>
        <label className="block text-sm text-gray-700">Lucro em cima do custo (%)
          <input className={field} inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} />
        </label>

        <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-1">
          <div className="flex justify-between text-gray-600"><span>Seu custo</span><span>{money(cost)}</span></div>
          <div className="flex justify-between text-gray-600"><span>Seu lucro</span><span>{money(profit)}</span></div>
          <div className="flex justify-between text-lg font-bold text-gray-900 pt-1 border-t border-gray-200 mt-1"><span>Preço sugerido</span><span>{money(price)}</span></div>
        </div>

        <button onClick={handleAdd} disabled={price <= 0}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl disabled:opacity-50">
          Adicionar ao orçamento
        </button>
      </div>
    </div>
  );
}
