import { jsPDF } from 'jspdf';
import { calcItemAmount, calcItemGst } from './invoice.js';
import { t } from '../i18n.js';

const MARGIN = 15;
const PAGE_WIDTH = 210;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

// jsPDF's built-in fonts only support WinAnsiEncoding, which has no glyph
// for ₹ — using it silently drops the text run, so PDFs use "Rs." instead.
function formatCurrencyPdf(value) {
  return `Rs. ${(Math.round(value * 100) / 100).toFixed(2)}`;
}

export function generateInvoicePdf({ lang, business, customer, invoiceMeta, items, totals, qrDataUrl }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const L = (key) => t(lang, key);
  let y = MARGIN;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(L('invoice'), MARGIN, y);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`${L('invoiceNumber')}: ${invoiceMeta.number}`, PAGE_WIDTH - MARGIN, y - 4, { align: 'right' });
  doc.text(`${L('invoiceDate')}: ${invoiceMeta.date}`, PAGE_WIDTH - MARGIN, y + 1, { align: 'right' });

  y += 10;
  doc.setDrawColor(200);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 8;

  const colWidth = CONTENT_WIDTH / 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(L('from'), MARGIN, y);
  doc.text(L('billTo'), MARGIN + colWidth, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const fromLines = [business.name || '-', business.address, business.gstin ? `${L('gstin')}: ${business.gstin}` : null].filter(Boolean);
  const toLines = [customer.name || '-', customer.gstin ? `${L('gstin')}: ${customer.gstin}` : null].filter(Boolean);
  const maxLines = Math.max(fromLines.length, toLines.length);
  for (let i = 0; i < maxLines; i++) {
    if (fromLines[i]) doc.text(String(fromLines[i]), MARGIN, y);
    if (toLines[i]) doc.text(String(toLines[i]), MARGIN + colWidth, y);
    y += 5;
  }

  y += 5;

  const cols = [
    { key: 'sno', label: L('sno'), width: 12 },
    { key: 'name', label: L('itemName'), width: 58 },
    { key: 'qty', label: L('quantity'), width: 18 },
    { key: 'price', label: L('price'), width: 28 },
    { key: 'gst', label: L('gstRate'), width: 20 },
    { key: 'amount', label: L('amount'), width: CONTENT_WIDTH - (12 + 58 + 18 + 28 + 20) },
  ];

  const drawRow = (cells, rowY, bold = false) => {
    let x = MARGIN;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    cols.forEach((col, i) => {
      const align = i === 1 ? 'left' : 'right';
      const textX = align === 'left' ? x + 1 : x + col.width - 1;
      doc.text(String(cells[i]), textX, rowY, { align });
      x += col.width;
    });
  };

  doc.setFillColor(15, 118, 110);
  doc.rect(MARGIN, y - 5, CONTENT_WIDTH, 7, 'F');
  doc.setTextColor(255, 255, 255);
  drawRow(cols.map((c) => c.label), y, true);
  doc.setTextColor(0, 0, 0);
  y += 5;

  items.forEach((item, idx) => {
    const amount = calcItemAmount(item) + calcItemGst(item);
    if (y > 270) {
      doc.addPage();
      y = MARGIN;
    }
    drawRow(
      [idx + 1, item.name, item.qty, formatCurrencyPdf(item.price), `${item.gstRate}%`, formatCurrencyPdf(amount)],
      y
    );
    y += 6;
    doc.setDrawColor(230);
    doc.line(MARGIN, y - 4, PAGE_WIDTH - MARGIN, y - 4);
  });

  y += 4;
  const totalsX = PAGE_WIDTH - MARGIN;
  const totalLine = (label, value, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.text(label, totalsX - 45, y, { align: 'left' });
    doc.text(value, totalsX, y, { align: 'right' });
    y += 6;
  };

  totalLine(L('subtotal'), formatCurrencyPdf(totals.subtotal));
  totalLine(L('cgst'), formatCurrencyPdf(totals.cgst));
  totalLine(L('sgst'), formatCurrencyPdf(totals.sgst));
  doc.setDrawColor(150);
  doc.line(totalsX - 45, y - 4, totalsX, y - 4);
  totalLine(L('grandTotal'), formatCurrencyPdf(totals.grandTotal), true);

  if (qrDataUrl) {
    const qrSize = 35;
    const qrY = Math.min(y + 5, 240);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(L('scanToPay'), MARGIN, qrY + qrSize / 2);
    doc.addImage(qrDataUrl, 'PNG', MARGIN, qrY, qrSize, qrSize);
  }

  doc.save(`${invoiceMeta.number}.pdf`);
}
