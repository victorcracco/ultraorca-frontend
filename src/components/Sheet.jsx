import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { IconButton } from "./Button";
import { cx } from "../utils/cx";

/**
 * Modal do app. No celular sobe como folha de baixo; no desktop fica centralizado.
 * Esc e o fundo escuro fecham. O foco entra na folha e volta para onde estava.
 * Uso: <Sheet open onClose={fn} title="..." footer={<Button/>}>conteúdo</Sheet>
 */
export default function Sheet({ open, onClose, title, description, children, footer, size = "md", className }) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const anterior = document.activeElement;
    panelRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      // Se houver uma confirmação aberta por cima, ela cuida do Esc.
      if (e.key === "Escape" && !document.querySelector('[role="alertdialog"]')) onCloseRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (anterior && typeof anterior.focus === "function") anterior.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-modal flex items-end justify-center bg-ink/50 animate-fade-in md:items-center md:p-6" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={cx(
          "flex max-h-[92dvh] w-full flex-col rounded-t-sheet bg-surface shadow-overlay outline-none animate-sheet-up md:max-h-[88vh] md:rounded-sheet md:animate-scale-in",
          size === "lg" ? "md:max-w-2xl" : size === "sm" ? "md:max-w-md" : "md:max-w-xl",
          className
        )}
      >
        <div className="flex items-start gap-3 border-b border-line py-3 pl-5 pr-2">
          <div className="min-w-0 flex-1 pt-2">
            <h2 id={titleId} className="text-title text-ink">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-0.5 text-caption text-ink-soft">
                {description}
              </p>
            )}
          </div>
          <IconButton icon={X} label="Fechar" onClick={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
        {footer && (
          <div className="border-t border-line px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 md:pb-4">{footer}</div>
        )}
      </div>
    </div>,
    document.body
  );
}
