import React, { forwardRef, useId } from "react";
import { CircleAlert } from "lucide-react";
import { cx } from "../utils/cx";

// Campos do app: rótulo real acima, campo branco de 52 px, dica ou erro abaixo.
export const fieldClass =
  "w-full min-h-control rounded-field border-[1.5px] border-line-strong bg-surface px-3.5 text-body text-ink " +
  "placeholder:text-ink-soft transition-[border-color] duration-fast ease-out " +
  "focus:border-ink focus:outline focus:outline-[3px] focus:outline-offset-1 focus:outline-ink " +
  "disabled:bg-canvas disabled:text-ink-soft disabled:cursor-not-allowed " +
  "aria-[invalid=true]:border-danger";

export const labelClass = "block text-label text-ink mb-1.5";

function useFieldIds(id) {
  const auto = useId();
  const fieldId = id || `campo-${auto}`;
  return { fieldId, hintId: `${fieldId}-dica`, errorId: `${fieldId}-erro` };
}

// Moldura comum: rótulo + controle + dica/erro.
export function Field({ label, labelClassName, optional, hint, error, htmlFor, hintId, errorId, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className={cx(labelClass, labelClassName)}>
          {label}
          {optional && <span className="font-normal text-ink-soft"> (opcional)</span>}
        </label>
      )}
      {children}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-caption text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-caption font-semibold text-danger">
          <CircleAlert size={16} strokeWidth={2.25} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(hint, error, hintId, errorId, extra) {
  return [error ? errorId : hint ? hintId : null, extra].filter(Boolean).join(" ") || undefined;
}

const Input = forwardRef(function Input(
  { label, labelClassName, optional, hint, error, prefix, suffix, id, className, inputClassName, "aria-describedby": ariaDesc, ...rest },
  ref
) {
  const { fieldId, hintId, errorId } = useFieldIds(id);
  return (
    <Field label={label} labelClassName={labelClassName} optional={optional} hint={hint} error={error} htmlFor={fieldId} hintId={hintId} errorId={errorId} className={className}>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-body text-ink-soft num" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(hint, error, hintId, errorId, ariaDesc)}
          className={cx(fieldClass, prefix && "pl-11", suffix && "pr-12", inputClassName)}
          {...rest}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-body text-ink-soft" aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
    </Field>
  );
});

export default Input;

export const Textarea = forwardRef(function Textarea(
  { label, labelClassName, optional, hint, error, id, className, inputClassName, rows = 3, ...rest },
  ref
) {
  const { fieldId, hintId, errorId } = useFieldIds(id);
  return (
    <Field label={label} labelClassName={labelClassName} optional={optional} hint={hint} error={error} htmlFor={fieldId} hintId={hintId} errorId={errorId} className={className}>
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint, error, hintId, errorId)}
        className={cx(fieldClass, "py-3 leading-normal resize-y", inputClassName)}
        {...rest}
      />
    </Field>
  );
});

export const Select = forwardRef(function Select(
  { label, labelClassName, optional, hint, error, id, className, inputClassName, children, ...rest },
  ref
) {
  const { fieldId, hintId, errorId } = useFieldIds(id);
  return (
    <Field label={label} labelClassName={labelClassName} optional={optional} hint={hint} error={error} htmlFor={fieldId} hintId={hintId} errorId={errorId} className={className}>
      <select
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint, error, hintId, errorId)}
        className={cx(fieldClass, "pr-10 appearance-none bg-no-repeat bg-[right_0.875rem_center] bg-[length:20px]", inputClassName)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230f1b17' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        }}
        {...rest}
      >
        {children}
      </select>
    </Field>
  );
});
