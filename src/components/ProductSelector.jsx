import React from "react";
import { Link } from "react-router-dom";
import { Package } from "lucide-react";
import { Select } from "./Input";
import { money } from "../utils/format";

export default function ProductSelector({ products, onSelect }) {
  const handleChange = (e) => {
    const selectedId = e.target.value;
    if (!selectedId) return;

    const product = products.find((p) => p.id === selectedId);
    if (product) {
      onSelect(product);
      e.target.value = "";
    }
  };

  if (!products || products.length === 0) {
    return (
      <div className="flex items-start gap-3 rounded-field border border-dashed border-line-strong bg-canvas px-4 py-3">
        <Package size={22} strokeWidth={2} className="mt-0.5 shrink-0 text-ink-soft" aria-hidden="true" />
        <p className="text-body text-ink-soft">
          Salve os serviços que você mais faz para montar o orçamento com um toque.{" "}
          <Link to="/app/products" className="font-semibold text-ink underline underline-offset-4">
            Cadastrar produtos e serviços
          </Link>
        </p>
      </div>
    );
  }

  const services = products.filter((p) => p.type !== "product");
  const goods = products.filter((p) => p.type === "product");

  return (
    <Select label="Escolher dos seus produtos e serviços" onChange={handleChange} defaultValue="">
      <option value="" disabled>
        Toque para escolher…
      </option>
      {services.length > 0 && (
        <optgroup label="Serviços">
          {services.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name} — {money(product.price)}
            </option>
          ))}
        </optgroup>
      )}
      {goods.length > 0 && (
        <optgroup label="Produtos e peças">
          {goods.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name} — {money(product.price)}
            </option>
          ))}
        </optgroup>
      )}
    </Select>
  );
}
