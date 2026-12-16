import { Clock, CircleCheck, CircleX, MessagesSquare, Banknote, CalendarX } from "lucide-react";

// Um estado, uma cor (DESIGN.md). Ícone + palavra: nunca só cor.
export const STATUS = {
  pending: { label: "Aguardando", Icon: Clock, tone: "bg-warning-soft text-warning-ink" },
  in_negotiation: { label: "Em negociação", Icon: MessagesSquare, tone: "bg-canvas-deep text-ink" },
  accepted: { label: "Aceito", Icon: CircleCheck, tone: "bg-accent-soft text-accent" },
  rejected: { label: "Recusado", Icon: CircleX, tone: "bg-danger-soft text-danger" },
  expired: { label: "Vencido", Icon: CalendarX, tone: "bg-canvas-deep text-ink-soft" },
  paid: { label: "Pago", Icon: Banknote, tone: "bg-accent text-surface" },
};

// Opções que o prestador pode escolher à mão (a ordem do menu de status).
export const STATUS_ESCOLHA = ["pending", "in_negotiation", "accepted", "rejected"];
