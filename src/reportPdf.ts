import { jsPDF } from "jspdf";

export function createReportPdf(report: string) {
  const doc = new jsPDF();
  const margin = 16;
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const lineHeight = 4.8;
  const bodyTop = 42;
  const rows = Math.floor((height - bodyTop - 24) / lineHeight);
  doc.setFontSize(9);
  const lines: string[] = doc.splitTextToSize(report, width - margin * 2);
  const pages = Math.max(1, Math.ceil(lines.length / rows));
  for (let page = 0; page < pages; page++) {
    if (page) doc.addPage();
    doc.setFillColor(16, 34, 57);
    doc.rect(0, 0, width, 31, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text("Credit Card Utilisation Management Simulator", margin, 15);
    doc.setFontSize(9);
    doc.text("SIMULATION ONLY | ASSIGNMENT REPORT", margin, 24);
    doc.setTextColor(23, 32, 51);
    lines.slice(page * rows, (page + 1) * rows).forEach((line, index) => doc.text(line, margin, bodyTop + index * lineHeight));
    doc.text(`Page ${page + 1} of ${pages}`, width - margin, height - 12, { align: "right" });
  }
  return doc;
}
