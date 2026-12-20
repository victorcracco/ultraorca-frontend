# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Principal:** prestador de serviço autônomo brasileiro. São eletricistas, pintores, encanadores, pedreiros, marceneiros, serralheiros, técnicos de ar-condicionado e "maridos de aluguel". Muitos têm pouca intimidade com tecnologia.

**Onde e como usa:** no celular, na obra ou na casa do cliente, às vezes no sol, com a mão suja ou com pressa. Usa o WhatsApp o dia inteiro. O desktop é secundário, mas precisa funcionar bem.

**Trabalho que contrata o app:**
- fazer um orçamento com cara profissional em poucos minutos;
- mandar pelo WhatsApp ou por link;
- saber se o cliente aceitou;
- registrar o pagamento e emitir recibo;
- ver quanto entrou no mês.

**Secundário (e decisivo para a marca):** o cliente final do prestador, que abre `/orcamento/:id` no celular. Ele não conhece o UltraOrça, só o prestador. Precisa confiar no documento e aceitar sem esforço.

## Product Purpose

Trocar o "preço mandado no WhatsApp sem formatação" por um orçamento que passa seriedade: com nome, logo, itens e total. O orçamento vira link para o cliente aceitar e, depois, recibo e controle do caixa. Sucesso é o prestador fechar mais serviços e perder menos tempo com papelada, sem precisar aprender um sistema.

## Positioning

- Feito para o prestador brasileiro que trabalha pelo celular e pelo WhatsApp, não para escritório.
- Faz o ciclo inteiro de um serviço pequeno: orçamento → link com aceite → pagamento → recibo → caixa do mês. Tudo no mesmo lugar e em português simples.
- O plano grátis já tem todas as funções (5 orçamentos novos por mês). O Pro custa R$ 19,90/mês, sem fidelidade.

## Operating Context

- O orçamento sai pelo WhatsApp (texto formatado ou link) ou como PDF compartilhado pelo menu do celular.
- O cliente final abre o link no celular, muitas vezes logo depois de o prestador ir embora, e aceita ou recusa ali mesmo.
- O prestador volta ao app para conferir o que foi aceito, marcar como pago e mandar o recibo. Faz isso no fim do dia ou no fim do mês.
- **Documentos que o público conhece:** talão de orçamento, nota de serviço, recibo de papel, caderno de anotações.

## Capabilities and Constraints

**Funções confirmadas no código:**
- orçamento com cliente (autocomplete e WhatsApp), itens, catálogo de produtos/serviços e calculadora de preço (custo + lucro);
- 4 modelos de PDF e cor do documento;
- validade (7, 15 ou 30 dias), rascunho automático, duplicar;
- link público com aceitar/recusar e notificação em tempo real;
- status (pendente, aceito, recusado, em negociação);
- registro de pagamento e recibo em PDF;
- clientes com histórico;
- Meu Caixa (recebido, a receber, em aberto, taxa de aceite, gráfico de 6 meses e relatório PDF);
- planos Grátis e Pro (Mercado Pago: cartão mensal com cancelamento, Pix de 30 dias ou anual);
- tour de boas-vindas e PWA.

**Restrições técnicas:**
- Stack: React 18, Vite 7, Tailwind 3.4, react-router 7, Supabase, JavaScript sem TypeScript.
- A landing `/` é pré-renderizada (SSR no build): sem `window`, `document` ou `localStorage` no render, e o conteúdo visível sem JavaScript.
- **Os PDFs que o cliente final recebe não mudam no redesign.**
- Services, API, banco, rotas protegidas e o `vercel.json` ficam fora do escopo do redesign.
- A CSP permite fontes só de `'self'` e `fonts.gstatic.com`. Decisão: fontes **auto-hospedadas**, sem CDN.
- Bundle principal de base: 444 KB (130 KB gzip). Não pode crescer.

**Termos do produto** (manter iguais no app inteiro): Orçamento, Cliente, Item, Produto/Serviço, Meu Caixa, Plano grátis, Pro, Recibo, Link do orçamento, Aceitar/Recusar.

**Nomes das ações** (padronizar): "Criar orçamento", "Enviar no WhatsApp", "Registrar pagamento", "Gerar recibo".

## Brand Commitments

- **Fica:** o nome "UltraOrça" e o crédito "Feito pela DevStarter" (agência que mantém o produto) onde ele já aparece.
- **Pode mudar:** o símbolo atual (lápis azul genérico), o azul, as cores e as fontes, que são livres. Os posts do Instagram (`carousels/`) serão adaptados depois aos novos tokens.
- **Selo:** "Feito com UltraOrça" aparece só para quem não é Pro: no PDF, no recibo, no relatório e no link público.
- **Voz:** português do Brasil, simples, voz ativa, frases curtas, sem jargão de software. Fale como o prestador fala ("o cliente aceitou", "quanto entrou").

## Evidence on Hand

- **Não existem** depoimentos, número de usuários, logos de clientes, fotos de serviços nem métricas públicas. **Não inventar nenhum desses.**
- **Prova disponível:** o próprio produto. O orçamento público, o PDF, o link com aceite e o caixa podem ser mostrados com dados de exemplo claramente ilustrativos.
- Instagram: @ultraorcabr.

## Product Principles

1. **O caminho principal é óbvio.** Criar e enviar um orçamento não pode exigir rolar a tela, adivinhar nem escolher entre botões com o mesmo peso.
2. **Simples na frente, completo atrás.** Toda opção avançada continua existindo, a um toque, sem atrapalhar quem não precisa dela.
3. **O documento do prestador é o protagonista.** Para o cliente final, a marca que importa é a do prestador. O UltraOrça aparece discreto.
4. **Funciona na obra.** Toques grandes, texto legível no sol, nada que dependa de precisão ou de hover.
5. **Sem culpa nem susto.** Limites, erros e cobranças dizem o que aconteceu e o que fazer, sem tom de bloqueio.

## Accessibility & Inclusion

- **Mínimo WCAG 2.1 AA.** O texto principal mira AAA, porque o app é usado no sol.
- Alvos de toque de no mínimo 44 px (48 px nos botões principais). Corpo de texto de no mínimo 16 px no celular.
- Labels reais nos campos, foco visível em tudo, e respeito a `prefers-reduced-motion`.
- Público com pouca familiaridade digital: rótulos explícitos em vez de ícones soltos e confirmação em ações destrutivas.
