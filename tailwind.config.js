/** @type {import('tailwindcss').Config} */

// Tokens da direção "Comprovante" (ver DESIGN.md). Os valores moram em
// src/styles/global.css como variáveis CSS; aqui só ganham nomes semânticos.
const cor = (nome) => `rgb(var(--c-${nome}) / <alpha-value>)`;

export default {
  // hover só em aparelho com mouse: no celular o toque não deixa estado "preso"
  future: { hoverOnlyWhenSupported: true },
  content: ["./index.html", "./app.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        surface: cor("surface"), // Papel: folhas, campos, documento
        canvas: { DEFAULT: cor("canvas"), deep: cor("canvas-deep") }, // Balcão: fundo do app
        ink: { DEFAULT: cor("ink"), soft: cor("ink-soft") }, // Tinta: texto principal e secundário
        line: { DEFAULT: cor("line"), strong: cor("line-strong") }, // fios e bordas de campo
        accent: { DEFAULT: cor("accent"), strong: cor("accent-strong"), soft: cor("accent-soft") }, // Verde-nota
        success: { DEFAULT: cor("accent"), soft: cor("accent-soft") },
        warning: { DEFAULT: cor("warning"), ink: cor("warning-ink"), soft: cor("warning-soft") }, // Âmbar-espera
        danger: { DEFAULT: cor("danger"), strong: cor("danger-strong"), soft: cor("danger-soft") }, // Vermelho-estorno
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible Next Variable"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ['"Atkinson Hyperlegible Mono Variable"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      // Escala fixa (razão ~1,2). Nada abaixo de 14 px.
      fontSize: {
        caption: ["0.875rem", { lineHeight: "1.4" }], // 14
        label: ["0.9375rem", { lineHeight: "1.35", fontWeight: "600" }], // 15
        body: ["1.0625rem", { lineHeight: "1.5" }], // 17
        title: ["1.25rem", { lineHeight: "1.3", fontWeight: "700" }], // 20
        heading: ["1.5rem", { lineHeight: "1.2", fontWeight: "800" }], // 24
        display: ["1.875rem", { lineHeight: "1.15", fontWeight: "800" }], // 30
        amount: ["1.75rem", { lineHeight: "1.1", fontWeight: "700" }], // 28, valores
        "amount-lg": ["2.125rem", { lineHeight: "1.05", fontWeight: "700" }], // 34, total do documento
        // Só no site (landing): crescem com a tela, de 390 a 1440 px
        lead: ["clamp(1.125rem, 1rem + 0.4vw, 1.3125rem)", { lineHeight: "1.5" }], // 18 a 21
        section: ["clamp(2rem, 1.4rem + 2vw, 3rem)", { lineHeight: "1.08", fontWeight: "800", letterSpacing: "-0.02em" }], // 32 a 48
        hero: ["clamp(2.5rem, 1.6rem + 3.4vw, 4.5rem)", { lineHeight: "1.02", fontWeight: "800", letterSpacing: "-0.025em" }], // 40 a 72
        statement: ["clamp(3rem, 1rem + 9.5vw, 10rem)", { lineHeight: "0.98", fontWeight: "800", letterSpacing: "-0.04em" }], // 48 a 160
      },
      // Hierarquia de raio: quanto maior e mais "papel", menor o raio.
      borderRadius: {
        slip: "4px", // folha de comprovante
        field: "10px", // campos
        control: "12px", // botões
        sheet: "18px", // modais e folhas de baixo
      },
      // Sombra só onde há camada de verdade (modal, menu, toast).
      boxShadow: {
        overlay: "0 24px 48px -12px rgb(15 27 23 / 0.35)",
        raise: "0 10px 28px -10px rgb(15 27 23 / 0.32)",
        none: "none",
      },
      // Escala nomeada de camadas.
      zIndex: {
        sticky: "20", // barras presas dentro da página
        header: "30", // cabeçalho do app
        nav: "40", // MobileNav
        fab: "45", // botão de suporte
        drawer: "50", // menu lateral do celular
        modal: "60", // modais (acima da MobileNav)
        confirm: "70", // confirmação por cima de modal
        toast: "80", // avisos
      },
      height: { control: "3.25rem", "control-lg": "3.5rem", nav: "4rem" }, // 52, 56, 64
      minHeight: { control: "3.25rem", "control-lg": "3.5rem", touch: "2.75rem" }, // 52, 56, 44
      minWidth: { touch: "2.75rem" },
      transitionTimingFunction: { out: "cubic-bezier(0.23, 1, 0.32, 1)" },
      transitionDuration: { fast: "150ms", base: "200ms", slow: "250ms" },
    },
  },
  plugins: [],
};
