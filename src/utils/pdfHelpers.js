// Funções comuns aos PDFs de recibo e de relatório.
export const hexToRgb = (hex) => {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return [37, 99, 235];
  return [1, 3, 5].map((i) => parseInt(hex.substring(i, i + 2), 16));
};

export const formatCurrency = (value) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) || 0);

export const formatDate = (date) => new Intl.DateTimeFormat("pt-BR").format(new Date(date));

export const formatLongDate = (date) =>
  new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(date));

export async function loadLogo(url) {
  if (!url || !url.startsWith("http")) return null;
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return null;
    const blob = await response.blob();
    const format = blob.type.includes("png") ? "PNG" : blob.type.includes("webp") ? "WEBP" : "JPEG";
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return { base64, format };
  } catch {
    return null;
  }
}

// Selo do plano grátis no rodapé de todas as páginas.
export function addFreeSeal(doc) {
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.setFont("helvetica", "normal");
    doc.text("Documento feito com UltraOrça · crie o seu grátis em ultraorca.com.br", pageWidth / 2, pageHeight - 10, { align: "center" });
    doc.link(pageWidth / 2 - 55, pageHeight - 14, 110, 6, { url: "https://ultraorca.com.br/?utm_source=pdf&utm_medium=selo" });
  }
}

// No celular abre o compartilhamento (WhatsApp etc.); no computador baixa o arquivo.
export async function deliverPDF(doc, fileName) {
  const blob = doc.output("blob");
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  if (isMobile && navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], fileName, { type: "application/pdf" });
      const shareData = { files: [file], title: fileName };
      if (navigator.canShare(shareData)) {
        await navigator.share(shareData);
        return;
      }
    } catch { /* segue para o download */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const safeFileName = (text) =>
  String(text || "cliente").trim().replace(/[^a-zA-Z0-9À-ÿ\s]/g, "").replace(/\s+/g, "_") || "cliente";
