import React, { forwardRef } from "react";
import { Link } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { cx } from "../utils/cx";

// Botão do app. Sempre com texto; o ícone (lucide) vai à esquerda.
// Estados: hover só com mouse, active encolhe, foco por teclado visível,
// disabled a 45% e loading troca o ícone por um indicador sem mudar a largura.
const BASE =
  "inline-flex items-center justify-center gap-2.5 rounded-control font-bold text-body leading-tight text-center " +
  "select-none transition-[background-color,border-color,color,transform] duration-fast ease-out " +
  "active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none " +
  "aria-disabled:opacity-45 aria-disabled:pointer-events-none";

const VARIANTS = {
  primary: "bg-accent text-surface hover:bg-accent-strong active:bg-accent-strong",
  secondary: "bg-surface text-ink border-[1.5px] border-ink hover:bg-canvas active:bg-canvas",
  danger: "bg-danger text-surface hover:bg-danger-strong active:bg-danger-strong",
  "danger-outline": "bg-surface text-danger border-[1.5px] border-danger hover:bg-danger-soft active:bg-danger-soft",
  dark: "bg-ink text-surface hover:bg-ink/90 active:bg-ink/90",
  ghost: "bg-transparent text-ink hover:bg-ink/5 active:bg-ink/10",
  "ghost-danger": "bg-transparent text-danger hover:bg-danger-soft active:bg-danger-soft",
  text: "bg-transparent text-ink underline underline-offset-4 decoration-1 hover:decoration-2",
};

const SIZES = {
  sm: "min-h-touch px-4 text-label",
  md: "min-h-control px-5",
  lg: "min-h-control-lg px-6",
};

const Button = forwardRef(function Button(
  { variant = "primary", size = "md", block = false, loading = false, icon, iconRight,
    to, href, className, children, disabled, type, ...rest },
  ref
) {
  const Icon = icon;
  const IconRight = iconRight;
  const classes = cx(BASE, VARIANTS[variant], SIZES[size], block && "w-full", variant === "text" && "px-2", className);
  const iconSize = size === "sm" ? 20 : 22;
  const content = (
    <>
      {loading ? (
        <LoaderCircle size={iconSize} strokeWidth={2} className="animate-spin shrink-0" aria-hidden="true" />
      ) : (
        Icon && <Icon size={iconSize} strokeWidth={2} className="shrink-0" aria-hidden="true" />
      )}
      {children}
      {IconRight && !loading && <IconRight size={iconSize} strokeWidth={2} className="shrink-0" aria-hidden="true" />}
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} aria-disabled={disabled || undefined} {...rest}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a ref={ref} href={href} className={classes} aria-disabled={disabled || undefined} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button
      ref={ref}
      type={type || "button"}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {content}
    </button>
  );
});

export default Button;

// Botão só de ícone: exige rótulo para leitor de tela. Alvo mínimo 44 px.
export const IconButton = forwardRef(function IconButton(
  { icon, label, tone = "light", size = 22, className, ...rest },
  ref
) {
  const Icon = icon;
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-grid place-items-center min-w-touch min-h-touch rounded-field transition-colors duration-fast ease-out active:scale-[0.96]",
        tone === "dark"
          ? "text-surface hover:bg-surface/10 active:bg-surface/15"
          : tone === "danger"
            ? "text-ink-soft hover:bg-danger-soft hover:text-danger active:bg-danger-soft"
            : tone === "soft"
              ? "text-ink-soft hover:bg-ink/5 hover:text-ink active:bg-ink/10"
              : "text-ink hover:bg-ink/5 active:bg-ink/10",
        className
      )}
      {...rest}
    >
      <Icon size={size} strokeWidth={2} aria-hidden="true" />
    </button>
  );
});
