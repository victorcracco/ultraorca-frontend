---
name: UltraOrça (estado atual, antes do redesign)
description: Registro do sistema visual que existe hoje, para servir de evidência e anti-referência no redesign.
colors:
  blue-action: "#2563eb"
  blue-action-hover: "#1d4ed8"
  navy-theme: "#1e3a8a"
  indigo-gradient-end: "#4f46e5"
  green-whatsapp: "#16a34a"
  purple-link: "#9333ea"
  red-danger: "#dc2626"
  gray-ink: "#1f2937"
  gray-muted: "#6b7280"
  gray-faint: "#9ca3af"
  gray-line: "#e5e7eb"
  gray-page: "#f9fafb"
  white: "#ffffff"
typography:
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
  label-caps:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 700
    letterSpacing: "0.05em"
rounded:
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  card-padding: "24px"
  page-padding-mobile: "16px"
components:
  button-primary:
    backgroundColor: "{colors.blue-action}"
    textColor: "{colors.white}"
    rounded: "{rounded.xl}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.blue-action-hover}"
  button-whatsapp:
    backgroundColor: "{colors.green-whatsapp}"
    textColor: "{colors.white}"
    rounded: "{rounded.xl}"
  card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.2xl}"
    padding: "{spacing.card-padding}"
---

<!-- Registro do estado ANTES do redesign (gerado a partir do código em 15/12/2026). Não é para seguir: é evidência e anti-referência. Quando a direção nova for escolhida, este arquivo vai para docs/redesign/DESIGN-antes.md e é substituído. -->

# Design System: UltraOrça (antes)

## Overview

**Creative North Star: nenhum.** Hoje não existe uma ideia visual que guie o app. O visual é o padrão do Tailwind sem tema (`theme.extend` vazio): azul `blue-600`, escala `gray`, cartões brancos com sombra e um gradiente azul-índigo para chamar atenção. Cada tela decidiu sozinha raio, sombra e tamanho de texto. O resultado parece montado a partir de modelos prontos e não comunica nada do ofício do público.

A auditoria (`docs/redesign/AUDITORIA.md`, seção 5) mede o problema:
- 143 classes de cor distintas, em 13 famílias;
- 12 tamanhos de texto sem escala;
- 8 variações de raio e 6 de sombra;
- 13 gradientes;
- 32 rótulos em caixa alta;
- emoji como ícone em 20 arquivos.

**Key Characteristics:**
- Nenhuma fonte carregada. Cai na fonte do sistema, e o tour pede uma "Inter" que nunca chega.
- O azul é ação, marca, link, destaque e fundo ao mesmo tempo, sem hierarquia.
- Cada ação tem uma cor de botão diferente (azul, roxo, verde, cinza), todas com o mesmo peso.
- Cartões brancos idênticos, com ícone em círculo colorido.
- Emoji fazendo papel de ícone de navegação e de status.

## Colors

Uma paleta de template: azul de ação com uma família de cor nova para cada botão.

### Primary
- **Azul de ação** (#2563eb): botões principais, links, título do tour, seleção ativa, bolinhas do menu. Usado também como cor de marca, sem diferença.
- **Azul-marinho** (#1e3a8a): `theme-color` do PWA e início dos gradientes.

### Secondary
- **Verde WhatsApp** (#16a34a): enviar no WhatsApp, aceitar orçamento, status aceito e pago.
- **Roxo** (#9333ea): só no "Gerar Link do Orçamento". Não aparece em nenhum outro lugar com esse sentido.
- **Vermelho** (#dc2626): excluir, recusado, erros.

### Neutral
- **Cinza tinta** (#1f2937), **cinza médio** (#6b7280), **cinza claro** (#9ca3af, que **reprova** o contraste AA em texto), **linha** (#e5e7eb), **fundo** (#f9fafb).

## Typography

**Fonte:** a do sistema (Segoe UI no Windows, Roboto no Android, SF no iPhone). Não há escala; os tamanhos vão de 10 px a `8xl` conforme a tela.

### Hierarchy
- **Título** (700, 24 a 30 px): cabeçalho de página e cartões.
- **Corpo** (400, 14 px): a maior parte do app. **Abaixo dos 16 px** recomendados no celular.
- **Rótulo em caixa alta** (700, 10 px, espaçado): rótulos dos campos de item no NewBudget e cabeçalhos de tabela. Ilegível no sol.

## Layout

- **Desktop:** sidebar fixa (256 px) com 9 itens de emoji + conteúdo em `max-w-7xl`.
- **Celular:** cabeçalho sticky + MobileNav fixa no rodapé (5 itens com um "+" em gradiente no centro).
- Espaçamento sem ritmo: `p-4`, `p-5`, `p-6` e `p-8` convivem em cartões do mesmo tipo.
- No NewBudget, o total e as ações ficam no fim da página no celular.

## Elevation & Depth

Sombra como enfeite, não como profundidade: `shadow-sm` (29), `shadow-lg` (22), `shadow` (10), `shadow-xl` (9), `shadow-2xl` (6). Os mesmos cartões ganham sombras diferentes de uma tela para outra.

**z-index** sem escala nomeada:
- 10 a 50 para nav, drawer e suporte;
- `z-[60]` para os modais;
- `z-[9998]` para o ConfirmModal;
- `z-[9999]` para o Toast.

## Shapes

Raios misturados: `rounded-lg` (86), `rounded-xl` (86), `rounded-full` (83), `rounded-2xl` (43), `rounded-3xl` (5). Não há regra de qual raio vale para qual tamanho de elemento.

## Components

- **Botões:** cada tela define o próprio (`Button.jsx` está vazio). Variam cor, raio (`lg`, `xl`, `2xl`), altura e peso. Alguns terminam em "→".
- **Campos:** `Input.jsx` está vazio. Cada formulário usa classes próprias, com borda cinza e foco azul. Muitos sem `label` real (15 falhas de `label` no axe).
- **Cartões:** brancos, `rounded-2xl`, `shadow-sm` ou `shadow-lg`, com ícone em círculo colorido ou emoji.
- **Navegação:** sidebar com emoji (desktop), MobileNav com ícones e um "+" em gradiente (celular). Os links da MobileNav não têm nome acessível.
- **Toast:** canto superior, com ✓ ✕ ⚠ ℹ como ícone.
- **Selo "💰 Pago":** emoji + texto verde na lista de orçamentos.

## Do's and Don'ts

### Don't:
- **Don't** criar uma cor nova para cada ação (azul, roxo, verde e cinza com o mesmo peso).
- **Don't** usar emoji como ícone (menu, cartões, toasts, selo Pago).
- **Don't** usar gradiente azul-índigo decorativo, blobs com blur, texto em degradê ou textura externa.
- **Don't** usar etiqueta em caixa alta espaçada acima de títulos, nem rótulo de campo com 10 px.
- **Don't** pôr "→" no fim dos botões.
- **Don't** usar `#9ca3af` em texto (reprova o contraste).
- **Don't** usar sombra e raio diferentes para o mesmo tipo de cartão.
