import React from "react";

// Crédito discreto para a agência que mantém o UltraOrça.
// "source" diferencia, nas visitas da DevStarter, de onde veio o clique.
export default function DevStarterCredit({ source = "rodape", className = "" }) {
  const href = `https://devstarter.com.br/?utm_source=ultraorca&utm_medium=referral&utm_campaign=${source}`;
  return (
    <span className={className}>
      Feito pela{" "}
      <a href={href} target="_blank" rel="noopener" className="font-semibold hover:underline">
        DevStarter
      </a>
    </span>
  );
}
