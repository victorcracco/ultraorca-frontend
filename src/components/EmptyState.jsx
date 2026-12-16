import React from "react";
import { cx } from "../utils/cx";

// Estado vazio: diz o que vai aparecer aqui e qual o próximo passo.
export default function EmptyState({ icon, title, children, action, className }) {
  const Icon = icon;
  return (
    <div className={cx("panel flex flex-col items-center px-6 py-10 text-center", className)}>
      {Icon && (
        <span className="mb-4 grid h-14 w-14 place-items-center rounded-control bg-canvas text-ink">
          <Icon size={28} strokeWidth={1.75} aria-hidden="true" />
        </span>
      )}
      <p className="text-title text-ink">{title}</p>
      {children && <p className="mt-1.5 max-w-sm text-body text-ink-soft">{children}</p>}
      {action && <div className="mt-6 w-full max-w-xs">{action}</div>}
    </div>
  );
}
