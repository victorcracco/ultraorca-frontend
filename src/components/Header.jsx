import React from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { cx } from "../utils/cx";

// Cabeçalho de página: título, descrição curta e ações à direita.
export default function Header({ title, description, back, actions, className, id }) {
  return (
    <header id={id} className={cx("mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="min-w-0">
        {back && (
          <Link
            to={back.to}
            className="mb-2 -ml-2 inline-flex min-h-touch items-center gap-1 rounded-field px-2 text-label text-ink-soft hover:text-ink"
          >
            <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
            {back.label || "Voltar"}
          </Link>
        )}
        <h1 className="text-heading md:text-display text-ink text-balance">{title}</h1>
        {description && <p className="mt-1.5 max-w-prose text-body text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}
