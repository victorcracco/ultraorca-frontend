import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { hexToRgb, formatCurrency, formatDate, addFreeSeal, deliverPDF } from "./pdfHelpers";

// Relatório do mês: recebido, a receber e lista de recebimentos.
export async function generateMonthlyReportPDF({ monthLabel, summary, payments, pending, companyData = {}, isPro = false }) {
  const company = companyData || {};
  const primary = hexToRgb(company.primary_color);
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const marginX = 16;

  doc.setFillColor(...primary);
  doc.rect(0, 0, pageWidth, 6, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(30, 30, 30);
  doc.text(`Relatório financeiro · ${monthLabel}`, marginX, 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.text(company.company_name || "", marginX, 29);

  // Resumo em quatro caixas
  const cards = [
    ["Recebido no mês", formatCurrency(summary.received)],
    ["A receber", formatCurrency(summary.toReceive)],
    ["Orçamentos enviados", String(summary.created)],
    ["Taxa de aceite", `${summary.acceptRate}%`],
  ];
  const cardW = (pageWidth - marginX * 2 - 9) / 4;
  cards.forEach(([label, value], i) => {
    const x = marginX + i * (cardW + 3);
    doc.setDrawColor(220, 220, 220);
    doc.roundedRect(x, 36, cardW, 20, 2, 2, "S");
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 110);
    doc.text(label, x + 3, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(value, x + 3, 51);
    doc.setFont("helvetica", "normal");
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(30, 30, 30);
  doc.text("Recebimentos do mês", marginX, 68);
  autoTable(doc, {
    startY: 72,
    head: [["Data", "Cliente", "Orçamento", "Forma", "Valor"]],
    body: payments.length
      ? payments.map((b) => [formatDate(b.paid_at), b.client_name || "-", b.display_id ? `#${b.display_id}` : "-", b.payment_method || "-", formatCurrency(b.paid_amount)])
      : [["-", "Nenhum recebimento registrado neste mês", "", "", ""]],
    foot: [["", "", "", "Total", formatCurrency(summary.received)]],
    headStyles: { fillColor: primary },
    footStyles: { fillColor: [245, 245, 245], textColor: [30, 30, 30], fontStyle: "bold" },
    styles: { fontSize: 9 },
    columnStyles: { 4: { halign: "right" } },
    margin: { left: marginX, right: marginX },
  });

  let y = doc.lastAutoTable.finalY + 12;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Aceitos e ainda não pagos", marginX, y);
  autoTable(doc, {
    startY: y + 4,
    head: [["Criado em", "Cliente", "Orçamento", "Valor"]],
    body: pending.length
      ? pending.map((b) => [formatDate(b.created_at), b.client_name || "-", b.display_id ? `#${b.display_id}` : "-", formatCurrency(b.total)])
      : [["-", "Nada a receber", "", ""]],
    headStyles: { fillColor: [100, 116, 139] },
    styles: { fontSize: 9 },
    columnStyles: { 3: { halign: "right" } },
    margin: { left: marginX, right: marginX },
  });

  doc.setFontSize(8);
  doc.setTextColor(140, 140, 140);
  doc.setFont("helvetica", "normal");
  doc.text(`Gerado em ${formatDate(new Date())}`, marginX, doc.internal.pageSize.height - 16);

  if (!isPro) addFreeSeal(doc);
  await deliverPDF(doc, `Relatorio_${monthLabel.replace(/\s+/g, "_")}.pdf`);
}
