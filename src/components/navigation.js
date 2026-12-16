import {
  House,
  FilePlus2,
  ReceiptText,
  Users,
  Wallet,
  Package,
  Building2,
  BadgeCheck,
  GraduationCap,
} from "lucide-react";

// Mapa de navegação do app, agrupado pelo que o prestador faz.
export const NAV_GRUPOS = [
  {
    titulo: "Trabalho",
    itens: [
      { nome: "Início", path: "/app", icon: House, exact: true },
      { nome: "Novo orçamento", path: "/app/new-budget", icon: FilePlus2 },
      { nome: "Orçamentos", path: "/app/budgets", icon: ReceiptText },
      { nome: "Clientes", path: "/app/clients", icon: Users },
      { nome: "Meu Caixa", path: "/app/finance", icon: Wallet },
    ],
  },
  {
    titulo: "Cadastro",
    itens: [
      { nome: "Produtos e serviços", path: "/app/products", icon: Package },
      { nome: "Dados da empresa", path: "/app/my-data", icon: Building2 },
    ],
  },
  {
    titulo: "Conta",
    itens: [
      { nome: "Meu plano", path: "/app/subscription", icon: BadgeCheck },
      { nome: "Tutoriais", path: "/app/tutorials", icon: GraduationCap },
    ],
  },
];

export const SUPORTE_WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP || "5514998469800";
export const linkSuporte = (texto = "Olá! Preciso de ajuda com o UltraOrça.") =>
  `https://wa.me/${SUPORTE_WHATSAPP}?text=${encodeURIComponent(texto)}`;
