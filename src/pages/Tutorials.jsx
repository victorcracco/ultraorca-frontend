import React from "react";
import { Helmet } from "react-helmet-async";
import { ChevronDown, FilePlus2, Package, Send, Banknote } from "lucide-react";
import Header from "../components/Header";
import Button from "../components/Button";
import WhatsAppIcon from "../components/icons/WhatsAppIcon";
import { linkSuporte } from "../components/navigation";

// Guias curtos, escritos a partir das telas como elas são hoje.
const GUIAS = [
  {
    id: "primeiro-orcamento",
    icon: FilePlus2,
    titulo: "Criar seu primeiro orçamento",
    tempo: "1 min de leitura",
    passos: [
      "Toque em “Novo” na barra de baixo, ou em “Criar orçamento” no Início.",
      "Escreva o nome do cliente. Se já atendeu antes, escolha da lista e o WhatsApp dele vem junto.",
      "Em cada item, preencha a descrição, a quantidade e o preço. Use “Adicionar item” para pôr mais e “Calcular preço” se quiser ajuda com o valor.",
      "Confira o total no comprovante (no celular, ele fica na barra de baixo).",
      "Toque em “Enviar no WhatsApp”. O orçamento é salvo e o link vai pronto para o cliente.",
    ],
  },
  {
    id: "produtos",
    icon: Package,
    titulo: "Deixar seus preços salvos",
    tempo: "1 min de leitura",
    passos: [
      "Abra “Produtos e serviços” no menu.",
      "Escolha Serviço ou Produto, escreva a descrição e o valor, e toque em “Adicionar”.",
      "Na hora do orçamento, use “Escolher dos seus produtos e serviços” para pôr o item com o preço salvo.",
    ],
  },
  {
    id: "enviar",
    icon: Send,
    titulo: "Enviar e saber se o cliente aceitou",
    tempo: "1 min de leitura",
    passos: [
      "“Enviar no WhatsApp” abre a conversa com o cliente com o link do orçamento. Sem o número, abre a sua lista de contatos.",
      "O cliente abre o link, vê o orçamento com a sua marca e toca em “Aceitar orçamento” ou “Recusar”.",
      "Você recebe o aviso no sino de notificações e o status muda sozinho em Orçamentos.",
      "Prefere mandar o arquivo? Em “Outras formas de enviar”, toque em “Gerar PDF”.",
    ],
  },
  {
    id: "pagamento",
    icon: Banknote,
    titulo: "Registrar pagamento e gerar recibo",
    tempo: "1 min de leitura",
    passos: [
      "Em Orçamentos, toque no orçamento para abrir e depois em “Registrar pagamento”.",
      "Confira o valor, a data e a forma de pagamento, e toque em “Confirmar pagamento”.",
      "Toque em “Gerar recibo” para baixar o recibo em PDF. O valor entra no Meu Caixa do mês.",
    ],
  },
];

export default function Tutorials() {
  return (
    <div className="max-w-3xl space-y-6">
      <Helmet>
        <title>Tutoriais | UltraOrça</title>
      </Helmet>

      <Header title="Tutoriais" description="Guias curtos, passo a passo, do jeito que o app funciona hoje." />

      <div className="space-y-3">
        {GUIAS.map((g, i) => {
          const Icone = g.icon;
          return (
            <details key={g.id} open={i === 0} className="panel group overflow-hidden">
              <summary className="flex min-h-[4.5rem] cursor-pointer list-none items-center gap-3 px-5 py-3 hover:bg-canvas/60 [&::-webkit-details-marker]:hidden">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-field bg-canvas text-ink" aria-hidden="true">
                  <Icone size={22} strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-bold text-ink">{g.titulo}</span>
                  <span className="block text-caption text-ink-soft">{g.tempo}</span>
                </span>
                <ChevronDown
                  size={22}
                  strokeWidth={2}
                  aria-hidden="true"
                  className="shrink-0 text-ink-soft transition-transform duration-base ease-out group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <ol className="space-y-3 border-t border-line px-5 py-4">
                {g.passos.map((p, n) => (
                  <li key={n} className="flex gap-3">
                    <span
                      className="num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-caption font-bold text-surface"
                      aria-hidden="true"
                    >
                      {n + 1}
                    </span>
                    <span className="pt-0.5 text-body text-ink">{p}</span>
                  </li>
                ))}
              </ol>
            </details>
          );
        })}
      </div>

      <section aria-labelledby="titulo-duvida" className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h2 id="titulo-duvida" className="text-title text-ink">Ainda com dúvida?</h2>
          <p className="mt-1 text-body text-ink-soft">Fale com uma pessoa do suporte no WhatsApp.</p>
        </div>
        <Button href={linkSuporte()} target="_blank" rel="noopener noreferrer" icon={WhatsAppIcon} className="sm:shrink-0">
          Falar com o suporte
        </Button>
      </section>
    </div>
  );
}
