import React from "react";

// Símbolo do UltraOrça: uma folha de comprovante com serrilha embaixo.
// "paper" é a cor da folha; "ink" a das linhas impressas.
export default function BrandMark({ size = 28, paper = "currentColor", ink = "rgb(var(--c-ink))", className }) {
  return (
    <svg viewBox="0 0 24 28" width={(size * 24) / 28} height={size} aria-hidden="true" className={className}>
      <path d="M3 1.5h18a1.5 1.5 0 0 1 1.5 1.5v22.5l-2.5-2-2.4 2-2.4-2-2.2 2-2.2-2-2.4 2-2.4-2-2.5 2V3A1.5 1.5 0 0 1 3 1.5Z" fill={paper} />
      <path d="M6.5 8h11M6.5 12.5h11M6.5 17h6.5" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
