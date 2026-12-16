// Formatos de exibição usados em todo o app (só apresentação).
export const money = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const shortDate = (d) => (d ? new Date(d).toLocaleDateString("pt-BR") : "—");
