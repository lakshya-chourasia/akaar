import { jsPDF } from 'jspdf';
import type { OrderReceipt, UserOrderRecord } from '../types/store';

export function sanitizePdfText(value: string): string {
  return value
    .replace(/₹/g, 'Rs. ')
    .replace(/[—–]/g, '-')
    .replace(/·/g, '|')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/×/g, 'x')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatPdfINR(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `-Rs. ${absFormatted}` : `Rs. ${absFormatted}`;
}

export function formatPdfDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return sanitizePdfText(iso);
  return sanitizePdfText(
    date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );
}

interface PdfLineSummary {
  name: string;
  variantLabel: string;
  meta?: string;
  quantity: number;
  linePrice: number;
}

interface PdfTotalsSummary {
  totalMrp?: number;
  productDiscount?: number;
  couponDiscount?: number;
  deliveryFee?: number;
  amountPayable: number;
  itemCount: number;
}

interface PdfReceiptPayload {
  orderId: string;
  placedAtIso: string;
  estimatedDelivery: string;
  deliverySlotLabel: string;
  paymentMethodLabel: string;
  isCod?: boolean;
  appliedCouponCode?: string | null;
  addressLines: string[];
  items: PdfLineSummary[];
  totals: PdfTotalsSummary;
}

function renderReceiptPdf(payload: PdfReceiptPayload): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  // Warm cream background sheet border accent
  doc.setFillColor(248, 246, 239); // #F8F6EF
  doc.rect(0, 0, pageWidth, 42, 'F');

  // Obsidian header strip
  doc.setFillColor(25, 25, 20); // #191914
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Brand title
  doc.setTextColor(248, 246, 239);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Aakaar.', margin, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 201, 190);
  doc.text('Bengaluru & Jaipur Atelier | Small-Run Studio Objects', margin, 22);

  // Lime badge on top-right
  doc.setFillColor(225, 250, 90); // #E1FA5A
  doc.roundedRect(pageWidth - margin - 42, 8.5, 42, 8, 4, 4, 'F');
  doc.setTextColor(25, 25, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ORDER RECEIPT', pageWidth - margin - 21, 13.8, { align: 'center' });

  doc.setTextColor(248, 246, 239);
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.text(sanitizePdfText(payload.orderId), pageWidth - margin, 24, { align: 'right' });

  let y = 46;

  // Order metadata & delivery cards (2 columns)
  const colGap = 6;
  const colWidth = (contentWidth - colGap) / 2;

  doc.setDrawColor(203, 201, 190);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, y, colWidth, 36, 3, 3, 'FD');
  doc.roundedRect(margin + colWidth + colGap, y, colWidth, 36, 3, 3, 'FD');

  // Left card: Order Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(89, 89, 81);
  doc.text('ORDER DETAILS', margin + 5, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(25, 25, 20);
  const leftMeta = [
    `Date: ${formatPdfDateTime(payload.placedAtIso)}`,
    `Payment: ${sanitizePdfText(payload.paymentMethodLabel)}`,
    `Est. Delivery: ${sanitizePdfText(payload.estimatedDelivery)}`,
    `Slot: ${sanitizePdfText(payload.deliverySlotLabel)}`,
  ];
  leftMeta.forEach((line, idx) => {
    const trimmed = doc.splitTextToSize(line, colWidth - 10)[0] ?? line;
    doc.text(trimmed, margin + 5, y + 14 + idx * 5.2);
  });

  // Right card: Delivery Address
  const rightX = margin + colWidth + colGap;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(89, 89, 81);
  doc.text('DELIVERING TO', rightX + 5, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(25, 25, 20);
  let addrY = y + 14;
  payload.addressLines.forEach((rawLine, idx) => {
    const wrapped = doc.splitTextToSize(sanitizePdfText(rawLine), colWidth - 10) as string[];
    wrapped.forEach((segment) => {
      if (addrY <= y + 33) {
        doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
        doc.text(segment, rightX + 5, addrY);
        addrY += 5;
      }
    });
  });

  y += 46;

  // Section header: Items Ordered
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(25, 25, 20);
  doc.text(`Items Ordered (${payload.totals.itemCount})`, margin, y);
  y += 4;

  const drawTableHeader = (startY: number): number => {
    doc.setFillColor(248, 246, 239);
    doc.setDrawColor(203, 201, 190);
    doc.rect(margin, startY, contentWidth, 8, 'FD');
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(89, 89, 81);
    doc.text('OBJECT & FINISH', margin + 3, startY + 5.3);
    doc.text('QTY', margin + contentWidth - 42, startY + 5.3, { align: 'right' });
    doc.text('AMOUNT', margin + contentWidth - 3, startY + 5.3, { align: 'right' });
    return startY + 8;
  };

  y = drawTableHeader(y);

  for (const item of payload.items) {
    const titleLines = doc.splitTextToSize(sanitizePdfText(item.name), contentWidth - 55) as string[];
    const subtitleParts = [sanitizePdfText(item.variantLabel)];
    if (item.meta) subtitleParts.push(sanitizePdfText(item.meta));
    const subLines = doc.splitTextToSize(subtitleParts.join(' | '), contentWidth - 55) as string[];

    const rowHeight = Math.max(13, 6 + titleLines.length * 4.5 + subLines.length * 4);

    if (y + rowHeight > pageHeight - 48) {
      doc.addPage();
      y = drawTableHeader(20);
    }

    doc.setDrawColor(236, 233, 222);
    doc.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);

    let lineY = y + 5.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(25, 25, 20);
    titleLines.forEach((line) => {
      doc.text(line, margin + 3, lineY);
      lineY += 4.5;
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(89, 89, 81);
    subLines.forEach((line) => {
      doc.text(line, margin + 3, lineY);
      lineY += 4;
    });

    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(25, 25, 20);
    doc.text(String(item.quantity), margin + contentWidth - 42, y + 7, { align: 'right' });
    doc.text(formatPdfINR(item.linePrice), margin + contentWidth - 3, y + 7, { align: 'right' });

    y += rowHeight;
  }

  y += 8;

  // Totals block
  const summaryRows: Array<{ label: string; value: string; accent?: boolean }> = [];
  if (typeof payload.totals.totalMrp === 'number') {
    summaryRows.push({ label: 'Total MRP', value: formatPdfINR(payload.totals.totalMrp) });
  }
  if (typeof payload.totals.productDiscount === 'number' && payload.totals.productDiscount > 0) {
    summaryRows.push({
      label: 'Catalog Savings',
      value: formatPdfINR(-payload.totals.productDiscount),
      accent: true,
    });
  }
  if (
    payload.appliedCouponCode &&
    typeof payload.totals.couponDiscount === 'number' &&
    payload.totals.couponDiscount > 0
  ) {
    summaryRows.push({
      label: `Coupon (${sanitizePdfText(payload.appliedCouponCode)})`,
      value: formatPdfINR(-payload.totals.couponDiscount),
      accent: true,
    });
  } else if (payload.appliedCouponCode) {
    summaryRows.push({
      label: 'Applied Coupon',
      value: sanitizePdfText(payload.appliedCouponCode),
      accent: true,
    });
  }
  if (typeof payload.totals.deliveryFee === 'number') {
    summaryRows.push({
      label: 'Delivery Fee',
      value: payload.totals.deliveryFee === 0 ? 'FREE' : formatPdfINR(payload.totals.deliveryFee),
    });
  }

  const boxHeight = summaryRows.length * 6 + 18;
  if (y + boxHeight > pageHeight - 24) {
    doc.addPage();
    y = 20;
  }

  const summaryWidth = 92;
  const summaryX = pageWidth - margin - summaryWidth;

  doc.setFillColor(248, 246, 239);
  doc.setDrawColor(203, 201, 190);
  doc.roundedRect(summaryX, y, summaryWidth, boxHeight, 3, 3, 'FD');

  let rowY = y + 7;
  summaryRows.forEach((row) => {
    doc.setFont('helvetica', row.accent ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(row.accent ? 23 : 89, row.accent ? 99 : 89, row.accent ? 66 : 81);
    doc.text(row.label, summaryX + 5, rowY);

    doc.setFont('courier', 'bold');
    doc.text(row.value, summaryX + summaryWidth - 5, rowY, { align: 'right' });
    rowY += 6;
  });

  // Final total row
  doc.setFillColor(225, 250, 90);
  doc.roundedRect(summaryX + 3, rowY - 1, summaryWidth - 6, 10, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(25, 25, 20);
  doc.text(payload.isCod ? 'Amount Due on Delivery' : 'Amount Paid', summaryX + 6, rowY + 5.6);
  doc.setFont('courier', 'bold');
  doc.text(formatPdfINR(payload.totals.amountPayable), summaryX + summaryWidth - 6, rowY + 5.6, {
    align: 'right',
  });

  // Footer
  doc.setDrawColor(203, 201, 190);
  doc.line(margin, pageHeight - 18, pageWidth - margin, pageHeight - 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(89, 89, 81);
  doc.text(
    'Aakaar Studio | Precision Objects & Studio Hardware | Simulated Order Receipt',
    margin,
    pageHeight - 11
  );
  doc.text('aakaar.studio', pageWidth - margin, pageHeight - 11, { align: 'right' });

  return doc;
}

export function buildOrderReceiptPdfDoc(receipt: OrderReceipt): jsPDF {
  const addressLines = [
    `${receipt.address.fullName} (+91 ${receipt.address.phone})`,
    receipt.address.line1,
    ...(receipt.address.line2 ? [receipt.address.line2] : []),
    `${receipt.address.city}, ${receipt.address.state} - ${receipt.address.pincode}`,
  ];

  return renderReceiptPdf({
    orderId: receipt.orderId,
    placedAtIso: receipt.placedAtIso,
    estimatedDelivery: receipt.estimatedDelivery,
    deliverySlotLabel: receipt.deliverySlotLabel,
    paymentMethodLabel: receipt.paymentMethodLabel,
    isCod: receipt.paymentMethodType === 'cod',
    appliedCouponCode: receipt.appliedCouponCode,
    addressLines,
    items: receipt.items.map((line) => ({
      name: line.product.name,
      variantLabel: line.variant.label,
      meta: `${line.product.brand} | ${line.product.dimensions}`,
      quantity: line.quantity,
      linePrice: line.linePrice,
    })),
    totals: {
      totalMrp: receipt.totals.totalMrp,
      productDiscount: receipt.totals.productDiscount,
      couponDiscount: receipt.totals.couponDiscount,
      deliveryFee: receipt.totals.deliveryFee,
      amountPayable: receipt.totals.amountPayable,
      itemCount: receipt.totals.itemCount,
    },
  });
}

export function buildOrderRecordPdfDoc(
  record: UserOrderRecord,
  customerName?: string
): jsPDF {
  const addressLines = [
    customerName || 'Studio Member',
    `Order Record (${record.status.toUpperCase()})`,
    'Synced via Aakaar Cloud Account',
  ];

  return renderReceiptPdf({
    orderId: record.orderId,
    placedAtIso: record.placedAtIso,
    estimatedDelivery: record.estimatedDelivery,
    deliverySlotLabel: record.deliverySlotLabel,
    paymentMethodLabel: record.paymentMethodLabel,
    isCod: record.paymentMethodLabel.toLowerCase().includes('cash on delivery'),
    appliedCouponCode: record.appliedCouponCode || null,
    addressLines,
    items: record.items.map((item) => ({
      name: item.name,
      variantLabel: item.variantLabel,
      quantity: item.quantity,
      linePrice: item.linePrice,
    })),
    totals: {
      amountPayable: record.amountPayable,
      itemCount: record.itemCount,
    },
  });
}

export function getPdfBytes(doc: jsPDF): Uint8Array {
  return new Uint8Array(doc.output('arraybuffer'));
}

export function downloadOrderReceiptPdf(receipt: OrderReceipt): void {
  const doc = buildOrderReceiptPdfDoc(receipt);
  doc.save(`${receipt.orderId}-receipt.pdf`);
}

export function downloadOrderRecordPdf(
  record: UserOrderRecord,
  customerName?: string
): void {
  const doc = buildOrderRecordPdfDoc(record, customerName);
  doc.save(`${record.orderId}-receipt.pdf`);
}
