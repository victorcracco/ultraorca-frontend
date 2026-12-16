---
name: UltraOrça
description: Orçamento que parece comprovante. Feito para o prestador de serviço que trabalha pelo celular.
colors:
  papel: "#ffffff"
  balcao: "#e8ecea"
  balcao-fundo: "#dde3e0"
  tinta: "#0f1b17"
  tinta-suave: "#3f4a46"
  fio: "#c4cdc9"
  fio-forte: "#738079"
  verde-nota: "#0a6b47"
  verde-nota-forte: "#08573a"
  verde-nota-claro: "#e1efe8"
  ambar-espera: "#a15c00"
  ambar-texto: "#8a4f00"
  ambar-claro: "#f6ead6"
  vermelho-estorno: "#b3261e"
  vermelho-forte: "#911d17"
  vermelho-claro: "#f8e3e1"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.15
  heading:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.2
  title:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.35
  caption:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
  amount:
    fontFamily: "Atkinson Hyperlegible Mono Variable, ui-monospace, monospace"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: "tnum"
  amount-lg:
    fontFamily: "Atkinson Hyperlegible Mono Variable, ui-monospace, monospace"
    fontSize: "2.125rem"
    fontWeight: 700
    lineHeight: 1.05
    fontFeature: "tnum"
  lead:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1rem + 0.4vw, 1.3125rem)"
    fontWeight: 400
    lineHeight: 1.5
  section:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.4rem + 2vw, 3rem)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  hero:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 1.6rem + 3.4vw, 4.5rem)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  statement:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "clamp(3rem, 1rem + 9.5vw, 10rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.04em"
rounded:
  slip: "4px"
  field: "10px"
  control: "12px"
  sheet: "18px"
spacing:
  base: "4px"
  field-gap: "14px"
  section-gap: "24px"
  page-x-mobile: "16px"
components:
  button-primary:
    backgroundColor: "{colors.verde-nota}"
    textColor: "{colors.papel}"
    rounded: "{rounded.control}"
    height: "52px"
    padding: "0 20px"
  button-primary-pressed:
    backgroundColor: "{colors.verde-nota-forte}"
  button-secondary:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    height: "52px"
  button-danger:
    backgroundColor: "{colors.vermelho-estorno}"
    textColor: "{colors.papel}"
    rounded: "{rounded.control}"
    height: "52px"
  field:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.field}"
    height: "52px"
    padding: "0 14px"
  slip:
    backgroundColor: "{colors.papel}"
    rounded: "{rounded.slip}"
  status-band-waiting:
    backgroundColor: "{colors.ambar-espera}"
    textColor: "{colors.papel}"
  status-band-done:
    backgroundColor: "{colors.verde-nota}"
    textColor: "{colors.papel}"
  app-bar:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    height: "60px"
---

# Design System: UltraOrça

## Overview

**Creative North Star: "O Comprovante"**

Todo brasileiro confia num comprovante de Pix: a faixa de status no topo, o valor grande, as linhas rótulo/valor e a serrilha de papel dizem "isso é dinheiro de verdade". O UltraOrça usa essa gramática para o orçamento:
- os itens ficam numa folha serrilhada;
- o total é o número que manda;
- o status mora sempre na mesma faixa colorida no topo.

Funciona para o prestador no sol, na obra, e para o cliente dele, que abre o link no sofá e precisa confiar no documento.

O app é uma ferramenta, não um cartaz. O mundo do comprovante entra só em quatro coisas: a letra, a paleta, a densidade e a folha serrilhada. Navegação, botões e campos são os de sempre, grandes e com nome escrito.

**Rejeitado** (registro do antes em `docs/redesign/DESIGN-antes.md`):
- app SaaS azul com sidebar de emoji, cartões brancos idênticos e gradiente;
- creme com serifa, preto com verde ácido;
- caixa alta espaçada acima de títulos;
- "→" nos botões.

**Key Characteristics:**
- Fundo Balcão cinza-esverdeado; folhas Papel brancas **sem sombra**.
- Uma cor por estado: verde é ação e "deu certo", âmbar é espera, vermelho é estorno e erro.
- Números em fonte de recibo (mono tabular); texto em fonte desenhada para leitura difícil.
- Ação principal sempre embaixo, no alcance do polegar, com o total visível.
- Opções avançadas recolhidas, a um toque.

## Colors

Paleta contida: tinta e papel sobre o balcão; as cores fortes aparecem só para dizer estado ou pedir ação.

### Primary
- **Verde-nota** (#0a6b47): ação principal ("Enviar no WhatsApp", "Aceitar orçamento", "Registrar pagamento"), aceito e pago. Pressionado: #08573a. Fundo claro de estado: #e1efe8.

### Secondary
- **Âmbar-espera** (#a15c00): faixa "Aguardando resposta" e pendências. Sobre tinta clara (#f6ead6), o texto âmbar é #8a4f00.
- **Vermelho-estorno** (#b3261e): recusado, erro, excluir. Pressionado #911d17; fundo claro #f8e3e1.

### Neutral
- **Tinta** (#0f1b17): texto principal, ícones, barra do app, botão secundário.
- **Tinta suave** (#3f4a46): texto secundário (9,2:1 no papel; 7,7:1 no balcão; 7,1:1 na faixa funda). Escurecida de #46524d para passar de 7:1 em todo fundo claro.
- **Papel** (#ffffff): folhas, campos, documento.
- **Balcão** (#e8ecea): fundo do app. **Balcão fundo** (#dde3e0): faixas neutras e áreas afundadas.
- **Fio** (#c4cdc9): tracejados e divisórias, só decorativos. **Fio forte** (#738079): borda de campo (4,1:1 no papel).

**The Um Estado, Uma Cor Rule.** Verde, âmbar e vermelho só aparecem quando dizem algo (ação, espera, estorno). Nunca como enfeite, nunca em ícone de menu.

**The Três Valores Rule.** Dentro de um documento (comprovante, link do cliente), só tinta, papel e a cor do status daquele documento.

## Typography

**Fonte de texto:** Atkinson Hyperlegible Next (variável, 200–800, só latin, auto-hospedada via `@fontsource-variable/atkinson-hyperlegible-next`). O Braille Institute a desenhou para quem enxerga com dificuldade: I, l, 1, 0 e O não se confundem.

**Fonte de números:** Atkinson Hyperlegible Mono (`@fontsource-variable/atkinson-hyperlegible-mono`), só para valores, Nº, datas, horas e telefones (classe `.num`).

### Hierarchy
Escala fixa, sem tamanho fluido:

| Papel | Peso | Tamanho | Uso |
|---|---|---|---|
| Display | 800 | 30 px | título de página no desktop e telas de boas-vindas |
| Heading | 800 | 24 px | título de página no celular, títulos de modal |
| Title | 700 | 20 px | títulos de seção e de folha |
| Body | 400 | 17 px | todo texto corrido, campos e botões |
| Label | 600 | 15 px | rótulos de campo, em frase normal, nunca caixa alta |
| Caption | 400 | 14 px | dicas e metadados; o menor tamanho permitido |
| Amount | mono 700 | 28 px | total na barra do polegar |
| Amount-lg | mono 700 | 34 px | total do documento |

**Só nas landings ("/" e "/comecar"), tamanhos fluidos** — o app continua na escala fixa acima:

| Papel | Peso | Tamanho | Uso |
|---|---|---|---|
| Lead | 400 | 18–21 px | frase de apoio abaixo dos títulos |
| Section | 800 | 32–48 px | título de cada seção |
| Hero | 800 | 40–72 px | o h1 da primeira tela |
| Statement | 800 | 48–160 px | a frase do fim ("Aceito pelo cliente.") |

Preços dos planos usam Amount-lg, como os totais do app.

**The Peso Antes de Tamanho Rule.** Para destacar, suba o peso ou inverta (texto claro em faixa escura) antes de criar um tamanho novo. Nenhum texto abaixo de 14 px.

## Layout

- **Base 4 px** (escala padrão do Tailwind). Entre campos, 14 px; entre seções, 24 px; margem lateral no celular, 16 px.
- **Celular** (padrão):
  - barra do app Tinta de 60 px no topo;
  - coluna única;
  - MobileNav de 64 px embaixo (z-nav);
  - telas de tarefa (Novo orçamento) trocam a MobileNav pela barra do polegar.
- **Desktop** (≥ 768 px): trilho lateral Tinta de 256 px com rótulos escritos; conteúdo com largura máxima de 1120 px; formulários com largura máxima de 720 px.
- **Camadas nomeadas** (`z-*`): sticky 20, header 30, nav 40, fab 45, drawer 50, modal 60, confirm 70, toast 80.

## Elevation & Depth

Plano por padrão. A profundidade vem da cor (folha Papel sobre Balcão), não de sombra.

**Shadow Vocabulary:**
- `shadow-overlay` (`0 24px 48px -12px rgb(15 27 23 / .35)`): modais, folhas de baixo e o popover do tour.
- `shadow-raise` (`0 10px 28px -10px rgb(15 27 23 / .32)`): menus suspensos e toasts.

**The Sombra É Camada Rule.** Sombra só em algo que flutua sobre a página (modal, menu, aviso). Cartão, folha e botão não têm sombra.

## Shapes

Hierarquia de raio, do mais "papel" ao mais "objeto":

| Elemento | Raio |
|---|---|
| Folha de comprovante (`rounded-slip`, com serrilha `.slip`) | 4 px |
| Campos (`rounded-field`) | 10 px |
| Botões (`rounded-control`) | 12 px |
| Modais e folhas de baixo (`rounded-sheet`) | 18 px |
| Pílulas de status | `rounded-full` |

Bordas: 1,5 px em campos e botões de contorno; fio tracejado de 1 px entre linhas de comprovante (`.rule-dashed`).

## Components

Os estados dos controles seguem o mesmo padrão em todo o app:
- **hover** só em aparelhos com mouse;
- **active**: o botão encolhe para 0,98 e escurece;
- **focus-visible**: contorno de 3 px em Tinta (em Papel quando o fundo é escuro);
- **disabled**: opacidade 0,45;
- **carregando**: indicador no lugar do ícone, largura mantida, `aria-busy`.

- **Botões** (`Button.jsx`): diretos, grandes, sempre com texto.
  - Primário Verde-nota, 52 px (56 px na ação principal da tela).
  - Secundário com contorno Tinta de 1,5 px.
  - Perigo Vermelho-estorno.
  - Texto sublinhado para ações menores.
  - Ícone lucide à esquerda, nunca "→".
- **Campos** (`Input.jsx`): rótulo real acima (15 px, 600), campo branco de 52 px, borda Fio forte, foco com contorno Tinta. Dica embaixo em 14 px. O erro aparece em vermelho com ícone e texto que diz como resolver.
- **Folha de comprovante** (`.slip`): Papel com serrilha em cima e embaixo. As linhas são separadas por tracejado; a descrição fica à esquerda e o valor mono à direita.
- **Faixa de status:** chapada na cor do estado, texto Papel 16 px 700 com ícone, sempre logo abaixo do cabeçalho do documento.
- **Barra do app:** Tinta, 60 px, título branco e Nº mono em verde-acinzentado claro.
- **Navegação:**
  - trilho Tinta no desktop, item ativo em Papel com texto Tinta;
  - MobileNav Papel com 5 destinos rotulados, o do meio (Novo orçamento) em Verde-nota.
- **Toast:** folha Papel com faixa de cor do estado à esquerda (ícone), `shadow-raise`, topo da tela.
- **Modal / folha de baixo** (`Sheet.jsx`; confirmação em `ConfirmModal.jsx`): `rounded-sheet` no topo, `shadow-overlay`, z-modal (confirmação z-confirm); no celular sobe de baixo. Esc fecha, o foco entra e volta.
- **Bloco** (`.panel`): Papel sobre o Balcão, fio de 1 px, `rounded-sheet`, sem sombra.
- **Selo de status** (`StatusBadge.jsx`, mapa em `status.js`): pílula com ícone + palavra. Aguardando âmbar, Em negociação neutro, Aceito verde claro, Pago verde chapado, Recusado vermelho, Vencido neutro apagado.
- **Cabeçalho de página** (`Header.jsx`): título 24/30 px 800, descrição curta, ações à direita, link de voltar opcional.
- **Estado vazio** (`EmptyState.jsx`): ícone em quadro Balcão, título, uma frase do que vai aparecer ali e a ação seguinte.
- **Dinheiro e datas** (`utils/format.js`): `money()` e `shortDate()`; valor sempre com a classe `.num`.

## Do's and Don'ts

### Do:
- **Do** usar Verde-nota só para a ação principal da tela e para "aceito/pago".
- **Do** pôr valores, Nº, datas e telefones em `.num` (mono tabular).
- **Do** manter total + ação principal presos embaixo no celular.
- **Do** escrever os rótulos dos campos em frase normal, 15 px, acima do campo.
- **Do** usar ícones lucide de traço 2 px, importados um a um, sempre com texto ao lado, ou `aria-label` quando o botão é só ícone.

### Don't:
- **Don't** usar emoji como ícone, gradiente, texto em degradê, blobs ou textura.
- **Don't** pôr etiqueta em caixa alta espaçada acima de título, nem "→" no fim de botão.
- **Don't** dar sombra a cartões e folhas; sombra é só para o que flutua.
- **Don't** criar tamanho de texto fora da escala, nem abaixo de 14 px.
- **Don't** usar cinza claro (#9ca3af) em texto: reprova o contraste.
- **Don't** colocar o selo do UltraOrça em destaque no link do cliente; a marca ali é a do prestador.
