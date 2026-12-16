import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { TriangleAlert, CircleHelp } from "lucide-react";
import Button from "./Button";

/**
 * Modal de confirmação para substituir window.confirm() nativo.
 * Uso: <ConfirmModal open={open} message="..." onConfirm={fn} onCancel={fn} />
 * No celular sobe como folha de baixo; no desktop fica centralizado.
 * Esc cancela. Em ação perigosa, o foco começa em "Cancelar".
 */
export default function ConfirmModal({ open, message, onConfirm, onCancel, confirmLabel = "Confirmar", danger = false }) {
  const titleId = useId();
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  // onCancel muda a cada render do pai; o ref evita refazer o foco à toa
  const onCancelRef = useRef(onCancel);
  useEffect(() => {
    onCancelRef.current = onCancel;
  });

  useEffect(() => {
    if (!open) return;
    const anterior = document.activeElement;
    (danger ? cancelRef : confirmRef).current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onCancelRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (anterior && typeof anterior.focus === "function") anterior.focus();
    };
  }, [open, danger]);

  if (!open) return null;

  const Icon = danger ? TriangleAlert : CircleHelp;

  return createPortal(
    <div className="fixed inset-0 z-confirm flex items-end justify-center bg-ink/50 animate-fade-in md:items-center md:p-4" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-sheet bg-surface px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-6 shadow-overlay animate-sheet-up md:rounded-sheet md:pb-5 md:animate-scale-in"
      >
        <div className="mb-6 flex items-start gap-3">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-field ${danger ? "bg-danger-soft text-danger" : "bg-canvas-deep text-ink"}`}
          >
            <Icon size={22} strokeWidth={2.25} aria-hidden="true" />
          </span>
          <p id={titleId} className="self-center text-title text-ink">
            {message}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button ref={cancelRef} variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
          <Button ref={confirmRef} variant={danger ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
