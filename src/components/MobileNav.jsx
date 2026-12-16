import { NavLink, useLocation } from "react-router-dom";
import { House, ReceiptText, Plus, Users, Wallet } from "lucide-react";
import { cx } from "../utils/cx";

// Barra de baixo do celular: os cinco destinos do dia a dia, todos com nome.
const ITENS = [
  { nome: "Início", path: "/app", icon: House, exact: true },
  { nome: "Orçamentos", path: "/app/budgets", icon: ReceiptText },
  { nome: "Novo", path: "/app/new-budget", icon: Plus, principal: true, rotuloLongo: "Novo orçamento" },
  { nome: "Clientes", path: "/app/clients", icon: Users },
  { nome: "Caixa", path: "/app/finance", icon: Wallet, rotuloLongo: "Meu Caixa" },
];

export default function MobileNav() {
  const location = useLocation();
  const path = location.pathname;

  // Só aparece dentro da área "/app" (não no Login, Cadastro ou Landing Page).
  if (!path.startsWith("/app")) return null;
  // No novo orçamento a barra do polegar (total + enviar) ocupa este lugar.
  if (path === "/app/new-budget") return null;

  return (
    <nav
      aria-label="Atalhos"
      className="fixed inset-x-0 bottom-0 z-nav border-t border-line bg-surface pb-safe md:hidden"
    >
      <ul className="mx-auto flex h-nav max-w-lg items-stretch">
        {ITENS.map(({ nome, path: to, icon, exact, principal, rotuloLongo }) => {
          const Icon = icon;
          return (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={exact}
              aria-label={rotuloLongo}
              className={({ isActive }) =>
                cx(
                  "flex h-full flex-col items-center justify-center gap-0.5 text-caption leading-none transition-colors duration-fast",
                  isActive ? "font-bold text-ink" : "font-semibold text-ink-soft"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cx(
                      "grid h-8 w-14 place-items-center rounded-full transition-colors duration-fast",
                      principal ? "bg-accent text-surface" : isActive ? "bg-canvas-deep" : ""
                    )}
                  >
                    <Icon size={principal ? 24 : 22} strokeWidth={principal ? 2.5 : 2} aria-hidden="true" />
                  </span>
                  {nome}
                </>
              )}
            </NavLink>
          </li>
          );
        })}
      </ul>
    </nav>
  );
}
