// Valor por extenso em reais, para recibos. Ex.: 1250.5 → "mil duzentos e cinquenta reais e cinquenta centavos"
const UNITS = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
const TEENS = ["dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const TENS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const HUNDREDS = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

function below1000(n) {
  if (n === 100) return "cem";
  const parts = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (r) {
    if (r < 10) parts.push(UNITS[r]);
    else if (r < 20) parts.push(TEENS[r - 10]);
    else {
      const t = Math.floor(r / 10);
      const u = r % 10;
      parts.push(u ? `${TENS[t]} e ${UNITS[u]}` : TENS[t]);
    }
  }
  return parts.join(" e ");
}

export function integerToWords(n) {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "zero";
  const groups = [];
  const millions = Math.floor(n / 1e6);
  const thousands = Math.floor((n % 1e6) / 1000);
  const rest = n % 1000;
  if (millions) groups.push({ value: millions, text: millions === 1 ? "um milhão" : `${below1000(millions)} milhões` });
  if (thousands) groups.push({ value: thousands, text: thousands === 1 ? "mil" : `${below1000(thousands)} mil` });
  if (rest) groups.push({ value: rest, text: below1000(rest) });
  return groups.reduce((acc, g, i) => {
    if (i === 0) return g.text;
    const joiner = g.value < 100 || g.value % 100 === 0 ? " e " : " ";
    return acc + joiner + g.text;
  }, "");
}

export function currencyToWords(value) {
  const total = Math.round(Math.abs(Number(value) || 0) * 100);
  const reais = Math.floor(total / 100);
  const cents = total % 100;
  let reaisText = "";
  if (reais) {
    if (reais === 1) reaisText = "um real";
    else if (reais % 1e6 === 0) reaisText = `${integerToWords(reais)} de reais`;
    else reaisText = `${integerToWords(reais)} reais`;
  }
  const centsText = cents ? (cents === 1 ? "um centavo" : `${integerToWords(cents)} centavos`) : "";
  if (reaisText && centsText) return `${reaisText} e ${centsText}`;
  return reaisText || centsText || "zero real";
}
