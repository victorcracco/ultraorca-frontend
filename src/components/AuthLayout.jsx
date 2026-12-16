import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import BrandMark from "./icons/BrandMark";

// Moldura das telas de conta (entrar, criar conta, senha).
// À esquerda o formulário; no desktop, à direita, um orçamento de exemplo.
export default function AuthLayout({ title, description, children, footer, back = { to: "/", label: "Voltar para o site" }, aside }) {
  return (
    <div className="min-h-dvh bg-canvas font-sans text-ink lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-h-dvh flex-col px-5 pb-10 pt-5 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex min-h-touch items-center gap-2 rounded-field text-title font-extrabold text-ink">
            <BrandMark size={26} paper="rgb(var(--c-ink))" ink="rgb(var(--c-surface))" />
            UltraOrça
          </Link>
          {back && (
            <Link
              to={back.to}
              className="inline-flex min-h-touch items-center gap-1.5 rounded-field px-2 text-label text-ink-soft hover:text-ink"
            >
              <ArrowLeft size={18} strokeWidth={2.25} aria-hidden="true" />
              {back.label}
            </Link>
          )}
        </div>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-start py-8 sm:justify-center">
          <h1 className="text-heading text-ink md:text-display">{title}</h1>
          {description && <p className="mt-2 text-body text-ink-soft">{description}</p>}
          <div className="mt-7">{children}</div>
          {/* o link do rodapé (Entrar / Criar conta) ganha altura de toque sem sair da frase */}
          {footer && (
            <div className="mt-7 border-t border-line pt-5 text-center text-body text-ink-soft [&_a]:inline-flex [&_a]:min-h-touch [&_a]:items-center">
              {footer}
            </div>
          )}
        </main>
      </div>

      <aside className="on-dark sticky top-0 hidden h-dvh flex-col justify-center overflow-hidden bg-ink px-12 text-surface lg:flex" aria-hidden="true">
        <div className="mx-auto w-full max-w-sm">
          <p className="text-heading text-surface">{aside?.titulo || "Orçamento pronto, enviado e aceito pelo WhatsApp."}</p>
          {aside?.texto && <p className="mt-3 text-body text-surface/75">{aside.texto}</p>}
          <ExemploOrcamento />
        </div>
      </aside>
    </div>
  );
}

// Ilustração: um comprovante de exemplo (não é dado real).
function ExemploOrcamento() {
  const itens = [
    ["Instalação de chuveiro", "180,00"],
    ["Troca de disjuntor", "95,00"],
    ["Visita técnica", "80,00"],
  ];
  return (
    <div className="mt-10 rotate-[-1.5deg]">
      <div className="slip bg-surface px-6 py-6 text-ink shadow-overlay">
        <div className="flex items-baseline justify-between">
          <p className="text-label text-ink">Orçamento</p>
          <p className="num text-caption text-ink-soft">Nº 128</p>
        </div>
        <p className="text-caption text-ink-soft">Exemplo</p>
        <ul className="mt-4 border-t-[1.5px] border-ink">
          {itens.map(([d, v]) => (
            <li key={d} className="flex justify-between gap-4 border-b border-dashed border-line-strong py-2 text-caption">
              <span>{d}</span>
              <span className="num font-bold">R$ {v}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-label">Total</span>
          <span className="num text-title font-bold">R$ 355,00</span>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 rounded-field bg-accent py-2 text-label text-surface">
          <Check size={18} strokeWidth={3} />
          Aceito pelo cliente
        </p>
      </div>
    </div>
  );
}
