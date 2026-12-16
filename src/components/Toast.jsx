import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { CircleCheck, CircleX, TriangleAlert, Info, X } from "lucide-react";

const ToastContext = createContext(null);

// Cada tipo: ícone + cor do estado. O texto fica sempre em Tinta, legível.
const TIPOS = {
  success: { Icon: CircleCheck, chip: "bg-accent-soft text-accent", role: "status" },
  error: { Icon: CircleX, chip: "bg-danger-soft text-danger", role: "alert" },
  warning: { Icon: TriangleAlert, chip: "bg-warning-soft text-warning-ink", role: "alert" },
  info: { Icon: Info, chip: "bg-canvas-deep text-ink", role: "status" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const show = useCallback((message, type = "info", duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration);
  }, []);

  const toast = useMemo(
    () => ({
      success: (msg) => show(msg, "success"),
      error: (msg) => show(msg, "error", 5000),
      info: (msg) => show(msg, "info"),
      warning: (msg) => show(msg, "warning"),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-3 z-toast flex flex-col items-center gap-2 px-3 md:inset-x-auto md:right-5 md:top-5 md:items-end"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const { Icon, chip, role } = TIPOS[t.type] || TIPOS.info;
          return (
            <div
              key={t.id}
              role={role}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-control border border-line bg-surface py-3 pl-3 pr-1 text-body text-ink shadow-raise animate-slide-in"
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-field ${chip}`}>
                <Icon size={22} strokeWidth={2.25} aria-hidden="true" />
              </span>
              <p className="min-w-0 flex-1 self-center py-0.5 font-semibold leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Fechar aviso"
                className="grid min-h-touch min-w-touch shrink-0 place-items-center rounded-field text-ink-soft hover:bg-ink/5 hover:text-ink"
              >
                <X size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de ToastProvider");
  return ctx;
}
