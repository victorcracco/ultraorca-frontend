# Auditoria do UltraOrça antes do redesign

Data: 15/12/2026 · Branch: `redesign/identidade-visual` (a partir de `feat/freemium-clientes-caixa`, commit `94c08d8`)

Capturas "antes" em `docs/redesign/capturas/antes/` (24 cenários × 390, 768 e 1280 px). O Supabase foi simulado no Playwright, com dados fictícios só no teste (`tests/e2e/support/supabase-mock.mjs`). O resultado do axe está em `docs/redesign/axe-antes.json`.

---

## 0. Resumo

O app funciona e tem bons fluxos (salvar antes do PDF, rascunho automático, link para o cliente aceitar, caixa do mês). O visual, porém, é o de um template de painel SaaS genérico:

- **Sem sistema de design.** `tailwind.config.js` tem tema vazio. `Button.jsx`, `Input.jsx` e `Header.jsx` existem, mas estão **vazios (0 linhas)**. Cada tela repete as classes à mão: 143 classes de cor diferentes, 9 raios, 7 sombras e 13 gradientes.
- **Emojis no lugar de ícones** em 20 arquivos (menu, dashboard, toasts e botões). O "logo" é o emoji 🚀.
- **Cada ação tem uma cor e um nome diferentes:** "Gerar Link" roxo, "Gerar PDF" azul, "Enviar Texto no Zap" verde, "Salvar no Histórico" contornado. Não há hierarquia: no celular são quatro botões gigantes, todos com o mesmo peso.
- **Acessibilidade:** 38 violações do axe em 15 páginas, incluindo botões sem nome (29 nós), contraste insuficiente (124 nós) e campos sem label (15). Não há foco visível consistente: 33 `outline-none` e quase nenhum `focus-visible`.
- **Celular:**
  - a barra inferior esconde o botão de suporte;
  - o texto de 10 px aparece em 12 lugares;
  - há alvos de toque de 28 px (cores do PDF, X dos itens e sino).

---

## 1. Rotas, páginas e objetivos

| Rota | Página | Objetivo de quem usa | Componentes usados |
|---|---|---|---|
| `/` | LandingPage (SSR/prerender) | Entender o produto e criar a conta | Helmet, DevStarterCredit, StepCard (local) |
| `/comecar` | LandingPageAds | Converter tráfego pago em cadastro | Helmet, DevStarterCredit |
| `/login` | Login | Entrar rápido | ReCAPTCHA, Toast |
| `/register` (`/cadastro` redireciona) | Register | Criar conta já com os dados da empresa | ReCAPTCHA, Toast |
| `/forgot-password` | ForgotPassword | Receber o link de troca de senha | ReCAPTCHA, Toast |
| `/update-password` | UpdatePassword | Definir uma nova senha | Toast |
| `/terms`, `/privacy` | Terms, Privacy | Ler as regras | Helmet |
| `/orcamento/:id` | **PublicBudget** | **Cliente final:** conferir e aceitar ou recusar | DevStarterCredit |
| `*` | NotFound | Voltar a um lugar útil | — |
| `/app` | Dashboard | Ver como está o mês e começar um orçamento | Layout, ConfirmModal, driver.js, StatCard (local) |
| `/app/new-budget` (`?id=` edita) | **NewBudget** | **Fazer o orçamento e mandar ao cliente** | ProductSelector, PriceCalculator, ConfirmModal, Toast |
| `/app/budgets` | Budgets | Achar um orçamento, mudar o status, reenviar, registrar o pagamento | ConfirmModal, PaymentSection, BudgetDetailModal (local) |
| `/app/products` | Products | Deixar preços salvos para usar rápido | — (usa `confirm()` nativo) |
| `/app/clients` | Clients | Achar um cliente, chamar no WhatsApp, ver o histórico | ConfirmModal, ClientModal (local) |
| `/app/finance` | Finance (Meu Caixa) | Saber quanto entrou e quanto falta receber | Card, Section e Row (locais) |
| `/app/my-data` | MyData | Logo, contato e endereço que saem no PDF | Toast |
| `/app/subscription` | Subscription | Ver o uso do plano grátis, assinar ou cancelar o Pro | ConfirmModal, Toast |
| `/app/tutorials` | Tutorials | Aprender a usar | Helmet |
| `/app/admin` | AdminDashboard (AdminRoute) | Métricas gerais (só admin) | Helmet |

Globais em `App.jsx`: SupportButton (fixo em **todas** as rotas, inclusive na `/orcamento/:id` do cliente final) e MobileNav (só em `/app*`).

**Componentes mortos:** não são importados em lugar nenhum.
- `LayoutSelector.jsx`: importa `../services/layoutStorage`, que **não existe**. A missão cita "MyData com o LayoutSelector", mas o MyData não usa esse componente: a escolha do modelo de PDF fica no NewBudget.
- `BudgetItem.jsx` e `BudgetSummary.jsx`.
- `MobileWrapper.jsx`, com gradiente roxo.
- `Button.jsx`, `Input.jsx` e `Header.jsx` (vazios).
- `src/mocks/*`.

## 2. Padrões que se repetem (candidatos a componente)

| Padrão | Onde aparece | Variações hoje |
|---|---|---|
| Botão primário | 25+ lugares | `bg-blue-600`, `bg-green-600`, `bg-purple-600`, `bg-gray-900`; `py-2.5` a `py-4`; `rounded-lg`, `rounded-xl` |
| Campo com label | NewBudget, MyData, Register, Login, Subscription, PriceCalculator, Clients, PaymentSection | `p-2.5`, `p-3` ou `px-4 py-3`; com ou sem `bg-gray-50`; label `text-sm`, `text-xs uppercase` ou `text-[10px] uppercase`; label quase nunca ligado ao campo |
| Modal/bottom-sheet | Budgets (detalhe), Clients, PriceCalculator, ConfirmModal | três implementações; ConfirmModal usa z-[9998] e os outros z-[60]; sem foco preso, sem Esc e sem `role="dialog"` |
| Cartão de métrica | Dashboard (StatCard), Budgets (5 cartões), Finance (Card), Admin (StatCard) | quatro implementações, cada uma com cores próprias |
| Selo de status | Budgets (lista, tabela e modal), Dashboard, Clients, PublicBudget | `✓ Aceito`, `✗ Recusado` e `↔ Em Negociação` como texto; cores soltas |
| Lista com ação | Dashboard (recentes), Finance (Row), Clients | três estilos |
| Spinner | 15+ lugares | `border-b-2`, `border-4` e `border-2` em vários tamanhos |
| Ícones SVG inline | MobileNav, Budgets e outros | o mesmo ícone colado várias vezes; o do WhatsApp aparece 4 vezes |
| Link "← Voltar" | NewBudget, Products, MyData, Terms, Login | ora `&larr;`, ora SVG |

## 3. Estados por página

| Página | Carregando | Vazio | Erro | Sucesso | O que falta |
|---|---|---|---|---|---|
| Dashboard | spinner na lista; métricas somem | banner "🎉 Conta criada" + "Nenhum orçamento ainda" | **nenhum** (falha vira lista vazia) | — | esqueleto; métricas pulam (layout shift); o tour aponta para `#stats-cards`, que **não existe** quando há 0 orçamentos |
| NewBudget | tela cheia "Verificando Conta..." | sem itens: só o seletor | toasts de validação (um por vez) | toast + "Salvo com sucesso!" | erro no campo certo; total sempre visível no celular (hoje fica no fim da página); link do WhatsApp sem o telefone do cliente |
| PublicBudget | spinner | "🔍 Orçamento não encontrado" | **aceitar ou recusar com falha não avisa nada** (só `console.error`) | caixa verde ou vermelha | mensagem de erro com nova tentativa; confirmação antes de recusar |
| Budgets | spinner; os cartões de resumo pulam | "Nenhum orçamento ainda" + CTA | toasts | toasts | esqueleto; feedback ao mudar o status |
| Clients | texto "Carregando..." | uma frase sem CTA | toast | toast | estado vazio com ação |
| Finance | texto "Carregando..." (tela inteira) | por seção ("Nada pendente. 🎉") | toast só no PDF; o load ignora erros | — | esqueleto; erro de carregamento |
| Subscription | spinner + texto | — | toasts com a mensagem da API | toast e polling | — |
| Products | spinner | "Nenhum item cadastrado." sem CTA | faixa de feedback própria (não usa Toast) | faixa própria | consistência com o Toast; `confirm()` nativo na exclusão em massa; exclusão individual sem confirmação |
| MyData | nada (o botão vira spinner) | — | toast | botão verde "Dados Salvos!" + toast | o carregamento inicial mostra o formulário vazio |
| Tutorials | — | 3 vídeos "Em breve" | — | — | conteúdo real ou honestidade (hoje promete vídeos que não existem) |
| Login, Register, Forgot e Update | botão com spinner | — | caixa vermelha + toast (Login); só toast nos outros | navega | erros por campo |
| Admin | spinner | — | só console | — | — |

## 4. Acessibilidade

**axe (WCAG 2.1 A/AA, 390 px):** 38 regras violadas em 15 páginas.

| Regra | Nós | Páginas | Onde |
|---|---|---|---|
| `color-contrast` | 124 | 12 | `text-gray-400` em fundo branco (2,5:1), `text-blue-200` no hero, texto branco em `green-500` e `bg-blue-500`, rótulos `text-[10px]` |
| `button-name` | 29 | 10 | hambúrguer, X do drawer, sino sem `aria-label`, X dos itens, lixeira, bolinhas de cor do PDF e menu da landing |
| `label` | 15 | 4 | checkboxes da lista, campos do Subscription, Products e MyData |
| `link-name` | 9 | 9 | botão "+" da MobileNav (só ícone) |
| `select-name` | 3 | 2 | seletor de item rápido, ordenação e validade |
| `link-in-text-block` | 1 | 1 | "UltraOrça" no rodapé do PublicBudget (só a cor diferencia) |

**Achados manuais:**
- **Foco visível:** 33 `outline-none`; o foco depende de `focus:border-blue-500` (borda de 1 px que só muda de cor). Botões e links não têm `focus-visible`.
- **Labels:** só o MyData usa `htmlFor` (2 vezes). O resto é `<label>` solto ao lado do `<input>`. O axe passa em alguns casos por causa do placeholder.
- **Alvos de toque abaixo de 44 px:**
  - bolinhas de cor (28 px);
  - X dos itens (24 px);
  - sino (36 px);
  - "+" do topo (32 px);
  - botões de status (24 px);
  - setas do mês (40 px);
  - checkboxes (16 px).
- **Texto pequeno:** `text-[10px]` (12×), `text-xs` (128×). Os rótulos dos campos de item no celular têm 10 px, e o corpo de texto fica em 14 px (`text-sm`) em quase tudo.
- **Modais:** não prendem o foco, não fecham com Esc, não têm `role="dialog"`/`aria-modal` e não devolvem o foco ao fechar.
- **Toasts:** não usam `role="status"`/`aria-live`, então leitores de tela não anunciam.
- **Dropdown de status (Budgets):** é um `div` sem teclado; as setas não funcionam.
- **Movimento:** não há `prefers-reduced-motion` em nenhum lugar; `animate-pulse` e `animate-spin` rodam sempre.
- **Ordem de tab no NewBudget (desktop):** o resumo fica à direita, mas chega depois de todos os itens; o total não é anunciado.
- **Idioma:** `lang="pt-BR"` correto nos dois HTML.

## 5. Inconsistências visuais (números)

| Item | Hoje |
|---|---|
| Famílias de cor | gray (582 usos), blue (291), green (94), red (84), purple (27), yellow (17), orange (13), indigo (7), slate, amber, emerald, pink, cyan |
| Classes de cor distintas | 143 |
| Hex soltos no JSX | 10 (cores do PDF, `#16a34a` no botão aceitar, `#9ca3af`) |
| Raios | `rounded-lg` 86, `rounded-xl` 86, `rounded-full` 83, `rounded-2xl` 43, `rounded-3xl` 5, `rounded`, `rounded-md` e `rounded-t` (o mesmo cartão tem raios diferentes em telas diferentes) |
| Sombras | `shadow-sm` 29, `shadow-lg` 22, `shadow` 10, `shadow-xl` 9, `shadow-2xl` 6, `shadow-md` 4 + uma arbitrária; usadas como enfeite, não para dar profundidade |
| Gradientes | 13, em 8 arquivos: hero, card de boas-vindas, botão "+", login, cadastro, tutoriais, CTA final e texto em degradê no título |
| Tamanhos de texto | 12 tamanhos (de 10 px a 8xl), sem escala |
| Caixa alta espaçada | 32 `uppercase`: rótulos acima de títulos na landing ("COMO FUNCIONA", "PREÇO", "DÚVIDAS") e cabeçalhos de tabela |
| Emoji como ícone | 20 arquivos: menu lateral (🏠📝📋📦👥💰🏢💎📚🚪), logo 🚀, dashboard (💰💎👥📄📅📈), 🔒 no limite, 🧮 na calculadora, 💰 no selo Pago, 🧾 no recibo e ✓✕⚠ℹ nos toasts |
| Fonte | nenhuma definida; o driver.js pede `'Inter'`, que não é carregada (cai na fonte do sistema) |
| "→" no fim do botão | "Acessar Painel →", "Finalizar Cadastro →", "Criar Conta Gratuita →", "Próximo →", "Criar meu primeiro orçamento →" |
| z-index | `z-10`, `z-20`, `z-30`, `z-40`, `z-50` (MobileNav, drawer, SupportButton, landing nav, Products bulk bar), `z-[60]` (modais), `z-[9998]` (ConfirmModal), `z-[9999]` (Toast) — sem escala nomeada |

**Padrões de "cara de IA" presentes hoje:**
- sidebar e dashboard de template;
- grade de cartões idênticos com ícone em círculo colorido;
- gradiente azul-índigo decorativo;
- uma palavra do título em gradiente ("em menos de 1 minuto.");
- etiqueta em caixa alta acima de cada título;
- emoji como ícone;
- "→" nos botões;
- blobs com blur no fundo;
- textura `transparenttextures.com` (que, aliás, a CSP bloqueia).

## 6. Problemas de UX nos fluxos principais

**Criar e enviar orçamento (NewBudget):**
1. No celular, o total e as ações ficam **no fim da página**, depois de todos os itens. Para ver quanto deu, é preciso rolar.
2. Quatro botões grandes e coloridos com o mesmo peso:
   - "Gerar Link do Orçamento" (roxo);
   - "Gerar PDF" (azul);
   - "Enviar Texto no Zap" (verde);
   - "Salvar no Histórico".

   Não fica claro qual é o caminho principal. Os nomes também mudam pelo app: "Enviar Texto no Zap", "Enviar link no WhatsApp" e "WhatsApp".
3. Opções que quase ninguém muda ficam sempre abertas: modelo de PDF (4 opções), 9 cores e validade, acima dos botões de envio.
4. Os rótulos dos campos de item têm 10 px e estão em caixa alta. Os campos numéricos usam `type="number"` com setinhas e aceitam vírgula de formas diferentes conforme o navegador.
5. "Enviar link no WhatsApp" (após gerar o link) abre `api.whatsapp.com/send` **sem o telefone do cliente**, embora o campo exista. Já "Enviar Texto no Zap" usa o telefone.
6. "Limpar / Novo" fica no topo, ao lado do título, perto demais de onde se trabalha (o modal confirma, mas o botão é chamativo).
7. O limite do plano grátis usa cadeado 🔒 e fundo laranja: dá a sensação de bloqueio e culpa. O texto, porém, é bom ("Seus orçamentos antigos continuam disponíveis").
8. A validação aparece em toast (um erro por vez, longe do campo).

**Cliente final (PublicBudget):**
1. A cor escolhida pelo prestador vira **um bloco inteiro de fundo** no cabeçalho e no total. Com cores claras ou laranja, o texto branco perde contraste.
2. A empresa aparece antes do número e da validade, em texto cinza pequeno. Não fica claro "de quem é" e "o que estou aprovando".
3. "Aceitar Orçamento" fica depois da tabela. Em orçamentos longos, só aparece depois de rolar, e não há resumo no topo.
4. Recusar não pede confirmação; aceitar com falha de rede não avisa nada.
5. O botão flutuante do WhatsApp do **suporte do UltraOrça** aparece para o cliente final, por cima do botão aceitar. O cliente pode achar que está falando com o prestador.
6. O expirado mostra só um aviso com emoji e "Voltar ao início" (que leva à landing do UltraOrça, não ao prestador).

**Lista de orçamentos (Budgets):**
1. São 5 cartões de resumo coloridos (azul, verde, roxo, esmeralda e vermelho) antes da lista; no celular, a lista começa depois de duas telas.
2. Cada cartão do celular tem 4 botões (Ver, Editar, WhatsApp e excluir). O "Duplicar" e o "Copiar link" existem só no desktop.
3. Mudar o status abre chips que empurram o layout.
4. O selo "💰 Pago" é verde cheio e compete com o status.

**Dashboard:**
1. O card de boas-vindas é o maior elemento da tela e não informa nada.
2. A grade de 7 atalhos repete o menu lateral e a barra inferior; 3 deles usam emoji e 4 usam SVG, misturados.
3. "Valor Total" soma orçamentos de todos os status (inclusive recusados), o que engana.
4. O tour fala em "Painel Principal" e "Suas Métricas" (linguagem de software, não do prestador).

**Navegação:**
1. A MobileNav tem "Histórico", mas o menu diz "Meus Orçamentos" (nomes diferentes para a mesma tela). Clientes e Meu Caixa (novos) não estão na barra; "Empresa" e "Produtos" estão.
2. Há três jeitos de criar orçamento visíveis ao mesmo tempo no celular: o "+" do topo, o "+" da barra e o cartão do dashboard.
3. No celular, o botão de suporte (z-50) fica **atrás** da MobileNav (também z-50, renderizada depois).

**Cadastro:**
1. O cadastro pede 7 campos + logo antes de mostrar o app.
2. A senha mínima é 6 no cadastro, mas 8 com número na troca de senha.

## 7. Invariantes da seção 3, confirmados no código

| Invariante | Onde está | Situação |
|---|---|---|
| `getMyPlan()` / `isFreeLimitError()` | `src/services/budgetService.js:180-195`; usados em `NewBudget.jsx:55,136,324,361,413`, `Subscription.jsx:58`, `PaymentSection.jsx:49`, `Finance.jsx:74` | ✅ existe; o redesign não toca nos services |
| Contador "Plano grátis: X de 5" | `NewBudget.jsx:691-696` (só grátis, só orçamento novo, só antes do limite) | ✅ preservar as condições |
| Cartão de limite + "Assinar o Pro" | `NewBudget.jsx:698-709` (`limitReached && !editId && !budgetId`) | ✅ |
| Checkout: nome, CPF, e-mail, Pix/Cartão → `/api/checkout-asaas` | `Subscription.jsx:89-115` (valida o CPF e confere se o host termina em `asaas.com`) | ✅ |
| Polling do status | `Subscription.jsx:75-82` (10 s enquanto `status === "pending"`) | ✅ |
| Cancelamento | `Subscription.jsx:117-131` → `/api/cancel-subscription` | ✅ |
| Selo só para quem não é Pro | PDF: `generateBudgetPDF.js:400`, `generateReceiptPDF.js:105`, `generateMonthlyReportPDF.js:86`. PublicBudget: `PublicBudget.jsx:272,280` (`!budget.is_pro`) | ✅ os PDFs não mudam |
| Autocomplete de clientes + WhatsApp do cliente | `NewBudget.jsx:61-85` (ensureClient, searchClients, pickClient) e `:519-526` | ✅ |
| Calculadora de preço | `PriceCalculator.jsx` (chaves `ultraorca_valor_hora` e `ultraorca_margem`) | ✅ |
| Salvar antes de gerar o PDF | `NewBudget.jsx:348-374` | ✅ |
| Link público + WhatsApp (`whatsappLink`) | `NewBudget.jsx:301` (texto), `:304-329` (link), `:807-816` (envio do link, **sem** whatsappLink, ver §6) | ✅ / ⚠ |
| Aceitar/recusar via RPC | `PublicBudget.jsx:41-67` → `acceptBudget` e `rejectBudget` (RPC `accept_budget` e `reject_budget`) | ✅ |
| Rodapé e CTA só se `!is_pro` | `PublicBudget.jsx:272-277` e `:280-297` | ✅ |
| Modal de detalhe com PaymentSection | `Budgets.jsx:600-720`; PaymentSection: registrar, desfazer e gerar recibo | ✅ |
| Selo "Pago" na lista | `Budgets.jsx:377` (celular) e `:495` (desktop) | ✅ a informação fica; o visual muda |
| Finance: cartões, mês, gráfico de 6 meses e PDF | `Finance.jsx:34` (shiftMonth), `:54` (history), `:68-91` (relatório) | ✅ |
| Clients: busca, modal com WhatsApp, histórico, novo orçamento e excluir | `Clients.jsx` (toda a página) | ✅ |
| Tour driver.js | `Dashboard.jsx:19-40`; ids em `:124`, `:153`, `:197` e `:228` | ✅ manter os ids; ⚠ `#stats-cards` não existe com 0 orçamentos |
| localStorage | `orcasimples_dados` (NewBudget:123,280; MyData:238), `orcasimples_dados_granulares` (MyData:71,235), `ultraorca_valor_hora` e `ultraorca_margem` (PriceCalculator:3-4) | ✅; também existem `budget_draft` e `tutorial_v1_completed` (preservar) |
| NotificationBell: canal único por instância | `NotificationBell.jsx:29` (sufixo aleatório) | ✅ |
| Toast | `components/Toast.jsx` (API `toast.success/error/info/warning`) | ✅ a API fica; o visual muda |
| reCAPTCHA no login e no cadastro | `Login.jsx:125-132`, `Register.jsx:278-285` (e ForgotPassword) | ✅ |
| Modais acima da MobileNav | modais `z-[60]` contra MobileNav `z-50` | ✅ vira escala nomeada |
| Landing SSR: sem window, document ou localStorage no render | `LandingPage.jsx` só usa `useState` (menu e FAQ); `entry-server.jsx` renderiza só a LandingPage | ✅ |
| Conteúdo visível no HTML pré-renderizado | `dist/index.html` recebe 20.417 caracteres no build | ✅ (o FAQ fechado esconde as respostas do HTML; avaliar `<details>`) |
| Helmet + JSON-LD | `index.html` (JSON-LD) e Helmet na LandingPage | ✅ |
| PDFs não mudam | `src/utils/generate*PDF.js` e `pdfHelpers.js` ficam fora do escopo | ✅ |

## 8. Linha de base (para comparar depois)

| Medida | Antes |
|---|---|
| `npm run lint` | 0 erros, 8 avisos (`react-hooks/set-state-in-effect` e `exhaustive-deps`) |
| `npm run build` | passa; o prerender grava 20.417 caracteres |
| JS principal (`main-*.js`) | **444,09 KB** (129,65 KB gzip) |
| CSS principal (`main-*.css`) | 51,50 KB (8,58 KB gzip) |
| NewBudget / Budgets / Dashboard / PublicBudget | 33,39 / 30,10 / 33,51 / 9,09 KB |
| Precache do PWA | 36 entradas (1.449,76 KiB) |
| axe | 38 regras violadas (ver §4) |

## 9. Bugs achados fora do escopo (não corrigidos aqui)

| # | Problema | Onde | Por que não corrijo |
|---|---|---|---|
| 1 | **A busca de CEP não funciona em produção:** a CSP do `vercel.json` (`connect-src 'self' https://*.supabase.co`) bloqueia `viacep.com.br` | `vercel.json`, `MyData.jsx:83` | `vercel.json` está fora do escopo; é preciso incluir `https://viacep.com.br` em `connect-src` |
| 2 | A CSP bloqueia a textura `transparenttextures.com` (hero e login) | `LandingPage.jsx`, `Login.jsx` | some com o redesign |
| 3 | O botão "Ajuda / Tutorial" chama `startTutorial(evento)`: o `userId` vira o evento, e o update de `onboarding_completed` vai com o filtro errado. No início automático o `userId` nem é passado, então o banco nunca registra que o tour terminou | `Dashboard.jsx:31-35,177` | é lógica de apresentação do tour; **corrijo ao refazer o Dashboard** (passo o id certo), se você concordar |
| 4 | `LayoutSelector.jsx` importa um arquivo que não existe | `components/LayoutSelector.jsx:2` | componente morto; proponho apagar |
| 5 | A senha mínima é 6 no cadastro e 8 com número na troca de senha | `Register.jsx`, `UpdatePassword.jsx` | é regra de negócio; pergunto antes |
| 6 | O suporte usa um número fixo no código em Tutorials (`wa.me/5514998469800`) e ignora `VITE_SUPPORT_WHATSAPP` | `Tutorials.jsx` | corrijo ao refazer a página (usa a mesma variável do SupportButton) |
| 7 | "Enviar link no WhatsApp" não usa o telefone do cliente | `NewBudget.jsx:808-811` | muda o comportamento; pergunto antes (sugestão: usar `whatsappLink(clientPhone, texto)`) |
| 8 | O SupportButton aparece no orçamento público do cliente final | `App.jsx:41` | apresentação; proponho escondê-lo em `/orcamento/*` |
