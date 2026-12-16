import jsPDF from "jspdf";
import { currencyToWords } from "./numberToWords";
import { hexToRgb, formatCurrency, formatLongDate, loadLogo, addFreeSeal, deliverPDF, safeFileName } from "./pdfHelpers";

// Recibo de pagamento a partir de um orçamento pago.
export async function generateReceiptPDF({ budget, companyData = {}, isPro = false }) {
  const company = companyData || {};
  const amount = Number(budget.paid_amount ?? budget.total ?? 0);
  const paidAt = budget.paid_at || new Date().toISOString();
  const primary = hexToRgb(budget.primary_color || company.primary_color);

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const marginX = 20;
  const contentWidth = pageWidth - marginX * 2;

  // Faixa de cor
  doc.setFillColor(...primary);
  doc.rect(0, 0, pageWidth, 6, "F");

  // Cabeçalho: logo + empresa
  let y = 22;
  const logo = await loadLogo(company.logo_url);
  if (logo) {
    try { doc.addImage(logo.base64, logo.format, marginX, y - 6, 26, 26); } catch { /* logo inválida */ }
  }
  const infoX = logo ? marginX + 32 : marginX;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(30, 30, 30);
  doc.text(company.company_name || "Sua Empresa", infoX, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  let infoY = y + 6;
  if (company.cnpj) { doc.text(`CPF/CNPJ: ${company.cnpj}`, infoX, infoY); infoY += 5; }
  if (company.phone) { doc.text(`Telefone: ${company.phone}`, infoX, infoY); infoY += 5; }
  if (company.address) {
    const lines = doc.splitTextToSize(company.address, contentWidth - (infoX - marginX) - 60);
    doc.text(lines, infoX, infoY);
  }

  // Título e valor
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(...primary);
  doc.text("RECIBO", pageWidth - marginX, y + 2, { align: "right" });
  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.setFont("helvetica", "normal");
  if (budget.display_id) doc.text(`Nº ${budget.display_id}`, pageWidth - marginX, y + 9, { align: "right" });

  y = 64;
  doc.setDrawColor(...primary);
  doc.setLineWidth(0.6);
  doc.roundedRect(pageWidth - marginX - 70, y - 9, 70, 16, 2, 2, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(30, 30, 30);
  doc.text(formatCurrency(amount), pageWidth - marginX - 35, y + 1.5, { align: "center" });

  // Texto do recibo
  y = 92;
  const items = Array.isArray(budget.items) ? budget.items : [];
  const names = items.map((i) => String(i.description || "").trim()).filter(Boolean);
  let reference = names.slice(0, 4).join(", ");
  if (names.length > 4) reference += " e outros itens";
  if (!reference) reference = "serviços prestados";
  const budgetRef = budget.display_id ? ` (orçamento nº ${budget.display_id})` : "";

  const body =
    `Recebi(emos) de ${budget.client_name || "cliente"} a importância de ${formatCurrency(amount)} ` +
    `(${currencyToWords(amount)}), referente a ${reference}${budgetRef}.`;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(40, 40, 40);
  const bodyLines = doc.splitTextToSize(body, contentWidth);
  doc.text(bodyLines, marginX, y, { lineHeightFactor: 1.6 });
  y += bodyLines.length * 7.5 + 8;

  if (budget.payment_method) {
    doc.text(`Forma de pagamento: ${budget.payment_method}`, marginX, y);
    y += 8;
  }
  doc.text("Para clareza, firmo(amos) o presente recibo.", marginX, y);

  // Data e assinatura
  y += 22;
  const city = company.city ? `${company.city}, ` : "";
  doc.text(`${city}${formatLongDate(paidAt)}.`, pageWidth - marginX, y, { align: "right" });

  y += 34;
  const lineStart = pageWidth / 2 - 50;
  doc.setDrawColor(120, 120, 120);
  doc.setLineWidth(0.3);
  doc.line(lineStart, y, lineStart + 100, y);
  doc.setFontSize(10);
  doc.text(company.company_name || "Assinatura", pageWidth / 2, y + 6, { align: "center" });
  if (company.cnpj) {
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    doc.text(`CPF/CNPJ: ${company.cnpj}`, pageWidth / 2, y + 11, { align: "center" });
  }

  if (!isPro) addFreeSeal(doc);

  const suffix = budget.display_id ? `_${budget.display_id}` : "";
  await deliverPDF(doc, `Recibo_${safeFileName(budget.client_name)}${suffix}.pdf`);
}
