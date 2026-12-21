import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { BUSINESS } from "./constants";
import { formatCurrency, formatDate } from "./utils";
import type { Quotation } from "@/types";

/**
 * Generates a clean, minimalist A4 quotation PDF in slate/monochrome tones
 * and triggers an immediate browser download (`QT-YYYY-XXXX.pdf`).
 */
export function downloadQuotationPdf(quote: Quotation) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const rightX = pageWidth - margin;

  // Slate palette (RGB)
  const slate900: [number, number, number] = [15, 23, 42];
  const slate700: [number, number, number] = [51, 65, 85];
  const slate500: [number, number, number] = [100, 116, 139];
  const slate200: [number, number, number] = [226, 232, 240];
  const slate50: [number, number, number] = [248, 250, 252];

  // Top Header — Business info (left) + QUOTATION label (right)
  let y = 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...slate900);
  doc.text(BUSINESS.name, margin, y);

  doc.setFontSize(18);
  doc.text("QUOTATION", rightX, y, { align: "right" });

  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...slate500);
  doc.text(BUSINESS.tagline, margin, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...slate700);
  doc.text(quote.quoteNumber, rightX, y, { align: "right" });

  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...slate500);
  const businessLines = [
    BUSINESS.address,
    `${BUSINESS.phone}  ·  ${BUSINESS.email}`,
    BUSINESS.website,
  ].filter(Boolean);
  for (const line of businessLines) {
    doc.text(line, margin, y);
    y += 4.2;
  }

  // Quote Metadata (right column)
  let metaY = 30;
  const metaRows: Array<[string, string]> = [
    ["Date Issued:", formatDate(quote.createdAt)],
    ["Valid Until:", formatDate(quote.validUntil)],
    ["Status:", quote.status.toUpperCase()],
  ];
  for (const [label, val] of metaRows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slate500);
    doc.text(label, rightX - 48, metaY);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...slate900);
    doc.text(val, rightX, metaY, { align: "right" });
    metaY += 4.8;
  }

  y = Math.max(y, metaY) + 4;
  doc.setDrawColor(...slate200);
  doc.setLineWidth(0.3);
  doc.line(margin, y, rightX, y);

  // Prepared For (Customer block)
  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...slate500);
  doc.text("PREPARED FOR", margin, y);

  y += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...slate900);
  doc.text(quote.customerName, margin, y);

  y += 4.8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...slate700);
  const customerDetails = [
    quote.customerAddress,
    [quote.customerEmail, quote.customerPhone].filter(Boolean).join("  ·  "),
  ].filter(Boolean) as string[];
  for (const detail of customerDetails) {
    const wrapped = doc.splitTextToSize(detail, pageWidth - margin * 2);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 4.4;
  }

  // Itemized Table
  y += 4;
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["#", "SKU", "Item Description", "Qty", "Unit Price", "Line Total"]],
    body: quote.items.map((line, index) => [
      String(index + 1),
      line.sku,
      line.name,
      String(line.quantity),
      formatCurrency(line.unitPrice),
      formatCurrency(line.total),
    ]),
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 9,
      textColor: slate700,
      cellPadding: { top: 3, right: 2.5, bottom: 3, left: 2.5 },
      lineColor: slate200,
      lineWidth: { bottom: 0.2 },
    },
    headStyles: {
      fillColor: slate900,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
      lineWidth: 0,
    },
    alternateRowStyles: {
      fillColor: slate50,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "left" },
      1: { cellWidth: 28, font: "courier", fontSize: 8.5 },
      2: { cellWidth: "auto" },
      3: { cellWidth: 16, halign: "right" },
      4: { cellWidth: 28, halign: "right" },
      5: { cellWidth: 30, halign: "right", fontStyle: "bold", textColor: slate900 },
    },
  });

  const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  let afterTableY = (lastTable?.finalY ?? y + 20) + 8;

  // Ensure totals block fits on page
  if (afterTableY + 48 > pageHeight - 20) {
    doc.addPage();
    afterTableY = 20;
  }

  // Totals Summary Box (right aligned)
  const summaryLeft = rightX - 72;
  const taxable = Math.max(quote.subtotal - quote.discount, 0);
  const taxAmount = (taxable * (quote.taxRate || 0)) / 100;

  const summaryRows: Array<{ label: string; value: string }> = [
    { label: "Subtotal", value: formatCurrency(quote.subtotal) },
  ];
  if (quote.discount > 0) {
    summaryRows.push({ label: "Discount", value: `- ${formatCurrency(quote.discount)}` });
  }
  if (quote.taxRate > 0) {
    summaryRows.push({ label: `Tax (${quote.taxRate}%)`, value: formatCurrency(taxAmount) });
  }

  let sumY = afterTableY;
  doc.setFontSize(9);
  for (const row of summaryRows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slate500);
    doc.text(row.label, summaryLeft, sumY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slate900);
    doc.text(row.value, rightX, sumY, { align: "right" });
    sumY += 5.5;
  }

  doc.setDrawColor(...slate900);
  doc.setLineWidth(0.4);
  doc.line(summaryLeft, sumY - 1.5, rightX, sumY - 1.5);
  sumY += 4.5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...slate900);
  doc.text("Grand Total", summaryLeft, sumY);
  doc.text(formatCurrency(quote.totalAmount), rightX, sumY, { align: "right" });

  // Optional Notes block (left column or below totals)
  let notesY = Math.max(afterTableY, sumY + 10);
  if (quote.notes) {
    if (notesY + 25 > pageHeight - 20) {
      doc.addPage();
      notesY = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...slate500);
    doc.text("NOTES & TERMS", margin, notesY);
    notesY += 4.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...slate700);
    const wrappedNotes = doc.splitTextToSize(quote.notes, pageWidth - margin * 2);
    doc.text(wrappedNotes, margin, notesY);
  }

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...slate200);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 15, rightX, pageHeight - 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...slate500);
    doc.text(
      `Thank you for your business · ${BUSINESS.name}`,
      margin,
      pageHeight - 10,
    );
    doc.text(`Page ${p} of ${totalPages}`, rightX, pageHeight - 10, { align: "right" });
  }

  doc.save(`${quote.quoteNumber}.pdf`);
}
