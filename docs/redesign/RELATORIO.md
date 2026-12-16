# Relatório do redesign do UltraOrça

Data: 16/12/2026 · Branch: `redesign/identidade-visual` · 22 commits sobre `94c08d8`

## Resumo

Todas as telas do app, as duas landings, as páginas de conta, as páginas legais, a 404 e o painel administrativo seguem agora a mesma linguagem visual, a **direção A · Comprovante**. O orçamento parece um comprovante de verdade: papel e tinta, valores em fonte mono tabular, e o verde reservado para a ação principal e para "aceito/pago". Tudo foi feito como apresentação: serviços, Supabase, rotas, autenticação, PDFs, `api/`, `vercel.json` e `carousels/` ficaram como estavam.

**Nada foi enviado ao GitHub.** A branch existe só nesta máquina.

### Antes de abrir o PR, saiba disto

- A branch parte do commit `94c08d8` ("feat: freemium, clientes, caixa e recibo"), da branch `feat/freemium-clientes-caixa`. Esse commit **não está na main** e também nunca foi enviado. Um PR desta branch leva o freemium junto.
- A main não andou desde a base. O merge na main é um avanço direto (fast-forward), sem conflito.
- O push da branch gera só um Preview na Vercel. Merge na main publica em produção, e a VPS do Instagram faz `git pull` da main às 07:00 e às 18:30. `carousels/` não foi tocado.

## Como conferir

- **Capturas:** `docs/redesign/capturas/antes/` e `docs/redesign/capturas/depois/` trazem as mesmas 24 telas, cada uma em 390, 768 e 1280 px, com dados fictícios.
- **Rodar localmente:** `npx vite --mode localsb --port 5173 --strictPort`. Os testes simulam o Supabase no Playwright; nenhum usuário foi criado no banco de produção.
- **Testes** (com o servidor acima rodando):
  - `node tests/e2e/smoke.mjs`: 20 fluxos, criados durante o redesign.
  - `node tests/e2e/a11y.mjs`: axe em 15 páginas.
  - `node tests/e2e/responsivo.mjs`: rolagem lateral e alvos de toque em 5 larguras, 16 páginas.
  - `node tests/e2e/screenshots.mjs depois`: refaz as capturas.

## Números, antes e depois

| Medida | Antes (`94c08d8`) | Depois |
|---|---|---|
| axe (regras violadas, 15 páginas) | 38 | **0** |
| Fluxos no teste de fumaça | não havia | **20 de 20 passando** |
| Rolagem lateral ou alvo < 44 px (360 a 1440 px) | não medido | **nenhum** |
| Salto de layout no Início, 390 px (CLS) | não medido | **0** (era 0,41 no meio do trabalho) |
| Texto secundário sobre o fundo | cinzas variados, 124 nós reprovados | `#3f4a46`: 7,7:1 (AAA) |
| JS principal | 506,99 kB (147,3 gzip) | **480,29 kB** (143,2 gzip) |
| CSS principal | 51,5 kB (8,6 gzip) | 48,9 kB (9,9 gzip) |
| JS somando todos os pedaços | 1.490 kB | 1.500 kB, em mais pedaços sob demanda |
| Fontes | nenhuma (fonte do sistema) | Atkinson Hyperlegible Next e Mono, servidas pelo app: cerca de 50 kB na primeira visita (subconjunto latino) |
| ESLint | — | 0 erros; 9 avisos, todos de código que já existia |

O JS principal caiu porque Entrar, Criar conta, Esqueci a senha e Nova senha passaram a carregar sob demanda, como as outras páginas. O reCAPTCHA e as regras de senha saíram da primeira carga.

## O que mudou

**Fundação**
- Tokens de cor, tipo, raio, sombra e camadas (z-index com nome) no Tailwind.
- Componentes Button, IconButton, Input, Header, Sheet, StatusBadge e EmptyState. Toast e ConfirmModal seguem com a mesma API.
- Regras do sistema em `DESIGN.md`. O documento antigo foi para `docs/redesign/DESIGN-antes.md`.

**Novo orçamento**
- No celular, uma coluna só, com o total e "Enviar no WhatsApp" presos embaixo.
- "Enviar no WhatsApp" salva o orçamento, gera o link e abre a conversa do cliente.
- As outras formas de envio e "Como o documento sai" começam fechadas.

**Link do cliente (`/orcamento/:id`)**
- Aparece a marca do prestador, não a do UltraOrça.
- Uma faixa de status sempre visível.
- "Recusar" agora pede confirmação, e "Tirar dúvida" abre o WhatsApp do prestador.

**Orçamentos**
- Até 1279 px, uma lista em que um toque abre o detalhe. A partir de 1280 px, uma tabela.
- Pagamento e recibo ficam no detalhe.

**Início**
- Mostra o que espera resposta e quanto isso soma.
- Mostra os números do mês e os últimos 5 orçamentos com o status.
- O tour foi corrigido: a gravação no perfil nunca rodava.

**Clientes:** cada cliente tem uma ficha com o histórico, "Chamar" no WhatsApp e exclusão com confirmação.

**Meu Caixa:** o valor recebido em destaque, mais a receber, esperando resposta, o gráfico de 6 meses e o relatório em PDF.

**Meu plano:** o uso do mês e a assinatura ficam lado a lado. Contador, limite e checkout funcionam como antes.

**Produtos:** a exclusão agora pede confirmação. Antes, excluir um item não perguntava nada.

**Dados da empresa:** uma prévia do topo do orçamento.

**Tutoriais:** os cartões de vídeo falsos ("Em breve") viraram 4 guias curtos em texto.

**Contas**
- Entrar, Criar conta, Esqueci a senha e Nova senha usam a mesma moldura.
- A senha nova exige 8 caracteres e 1 número (antes, 6 dígitos).
- O aviso repetido ao entrar foi removido.

**Termos, Privacidade, 404 e Admin:** o texto legal não mudou, só a leitura. A 404 tem dois caminhos.

**Landings `/` e `/comecar`**
- Reconstruídas: o título nomeia a categoria e mostra a janela do próprio app.
- Seções de uma tela cada.
- A frase do fim, "Aceito pelo cliente.", se monta letra a letra.
- Pré-renderizadas como antes, com o mesmo título, descrição e JSON-LD.

**Movimento e acessibilidade**
- Com "reduzir movimento" ligado, as entradas viram um fade curto e nada some.
- "Pular para o conteúdo" na landing e no app.
- Esqueletos do tamanho do conteúdo, para nada pular quando os dados chegam.

## Decisões que tomei e que você pode querer rever

1. **Botão flutuante de suporte**
   - Dentro do app, ele foi para o menu (trilho no desktop, gaveta no celular).
   - Sumiu do link do cliente (isso você aprovou).
   - **Sumiu também das landings:** no celular ele cobria o texto. Lá o suporte fica nas Dúvidas e no rodapé.
2. **Tinta suave escurecida** de `#46524d` para `#3f4a46`, em todo o app. Assim o texto secundário passa de 7:1, mais fácil de ler no sol.
3. **Landing sem fotos:** não há fotos reais de clientes, e inventar seria prova falsa. Se você tiver fotos de prestadores usando o app (com autorização), elas melhorariam a página.
4. **Landing sem efeito 3D/shader:** a direção é plana, os celulares do público são simples e o bundle não podia crescer.
5. **Botões da landing sem seta no fim:** a Taste Skill sorteou botões com seta, mas o `DESIGN.md` proíbe. O sistema ganhou.
6. **Plano Pro na landing sem botão próprio:** a assinatura acontece dentro do app, então o cartão diz isso em vez de oferecer um botão que levaria ao cadastro de novo.

## O que ficou de fora (próximos passos)

- **A busca de CEP não funciona em produção.** A CSP do `vercel.json` (`connect-src`) bloqueia `viacep.com.br`. `vercel.json` estava fora do escopo.
- **Favicon e ícones do PWA** ainda são o lápis azul antigo. O símbolo novo (`BrandMark`) existe no app, mas gerar os PNGs do PWA é uma tarefa à parte.
- **`react-confetti`** está no `package.json` e não é usado em `src/`. Dá para remover.
- **JS principal de 480 kB:** a landing ainda carrega o cliente do Supabase, o router e o helmet. Separar o Supabase da landing baixaria a primeira carga no celular.
- **`npx prettier`:** rodei uma vez em `LandingParts.jsx`. O npx baixou o prettier, que não está no projeto. Só mudou a formatação.

## Taste Skill (só nas landings)

- **Resultado da verificação final:** `GATE: OPEN`. As três rodadas acabaram com FAILs abertos, listados abaixo.
- **Tipo de página:** software. Registro "o produto como herói".
- **Sorteio:**
  - herói "centred" (título centrado sobre uma janela do app que se desfaz no pé da tela);
  - menu no centro, rodapé "statement", fechamento só com tipo, ritmo com faixa escura.
  - A paleta não foi sorteada: valeu a do Comprovante, já aprovada.
- **Momento:** "letters-assemble", as letras de "Aceito pelo cliente." se montam ao rolar. Foi sorteado de novo, porque o primeiro ("iris-opens") usava `clip-path` e a missão só permite transform e opacity. Foi reescrito em React, sem carregar o kit, e só roda a partir de 640 px e sem "reduzir movimento".
- **Voz:** direta, em "você", frases curtas, com as palavras do prestador (orçamento, cliente, WhatsApp, caixa). copy-lint: 0 FAIL, 0 WARN.
- **Dispensas** (`.taste-skill/waivers.json`, fora do repositório):
  - **phone-number:** é o WhatsApp real do suporte.
  - **effect-kind:** o momento foi reescrito em React.
  - **hero-enter:** a entrada é a classe `.enter` em CSS.
  - **centre-axis:** o ícone desloca o centro do texto.
  - **copy-headings:** o detector lê inglês; os títulos em português nomeiam as coisas.
- **FAILs abertos que deixei de propósito:**
  - **no-visual em Preços e text-only em Dúvidas:** são cartões de plano e perguntas; uma figura ali seria enfeite.
  - **cta no cartão Pro:** ver a decisão 6.
  - **hero-screen e cut-text:** a janela do app é cortada de propósito no pé da tela.
  - **section-height no rodapé e container-edges no `#root`:** limites do app React, que não tem a estrutura de página do kit.

## Auditoria do Impeccable: 18/20

| Acessibilidade | Desempenho | Temas | Responsivo | Integridade |
|---|---|---|---|---|
| 4 | 3 | 3 | 4 | 4 |

- **Corrigido na passada final:**
  - texto de 13 px nos mocks;
  - preços fora da escala;
  - duas "barras de um lado só" (a linha do mock e o aviso dos Termos);
  - raio de 6 px;
  - texto de 16 px no balão do tour.
- **Detector:** sobram 12 avisos, todos falsos positivos (`theme()` do Tailwind e `#000` usado como máscara).
- **Em aberto:**
  - o tamanho do JS principal (P2);
  - a sombra do mock da landing escrita como `rgba` solto (P3).

## Tokens finais para `carousels/lib/templates.cjs`

`carousels/` não foi alterado. Os modelos ainda usam azul e "navy" (`#0f172a`, `#2563eb`, `#1e3a8a`) e não combinam mais com o app. Quando for atualizar:

| Papel | Valor |
|---|---|
| Fundo claro (balcão) | `#e8ecea` · fundo mais fundo `#dde3e0` |
| Papel (cartões) | `#ffffff` |
| Tinta (texto e fundo escuro) | `#0f1b17` |
| Tinta suave (texto secundário) | `#3f4a46` |
| Fio / fio forte | `#c4cdc9` / `#738079` |
| Verde (ação, aceito, pago) | `#0a6b47` · forte `#08573a` · claro `#e1efe8` |
| Âmbar (espera) | `#a15c00` · texto `#8a4f00` · claro `#f6ead6` |
| Vermelho (recusado) | `#b3261e` · forte `#911d17` · claro `#f8e3e1` |
| Fonte de texto | Atkinson Hyperlegible Next (pesos 400 a 800) |
| Fonte de números | Atkinson Hyperlegible Mono, tabular |
| Raios | comprovante 4 px · campo 10 px · botão 12 px · folha 18 px |

Sugestões de troca:
- `navy` passa a tinta `#0f1b17` com texto papel e destaque no verde claro `#e1efe8`;
- `white` passa a papel, com destaque no verde `#0a6b47`;
- `blue` (gradiente) passa a faixa escura lisa, já que o sistema não usa gradiente;
- o quadrado azul da marca passa a tinta, com o símbolo do comprovante.

## O que não foi verificado

- **Leitor de tela real** (TalkBack, VoiceOver): só o axe e o teclado foram testados.
- **Aparelhos físicos:** as larguras foram emuladas no Chromium; Safari não foi testado.
- **Supabase de verdade:** todo teste usou dados simulados. Assinatura, aceite pelo link e notificações em tempo real merecem um teste no Preview antes do merge.
- **PDFs:** os geradores não foram alterados nem revistos visualmente.
