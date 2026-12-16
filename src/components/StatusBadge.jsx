import React from "react";
import { STATUS } from "./status";
import { cx } from "../utils/cx";

export default function StatusBadge({ status, paid = false, expired = false, className }) {
  const key = paid ? "paid" : expired && status !== "accepted" ? "expired" : STATUS[status] ? status : "pending";
  const { label, Icon, tone } = STATUS[key];
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full py-1 pl-2 pr-2.5 text-caption font-bold leading-none",
        tone,
        className
      )}
    >
      <Icon size={16} strokeWidth={2.25} aria-hidden="true" className="shrink-0" />
      {label}
    </span>
  );
}
