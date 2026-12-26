import { Order, SystemSettings } from '../types';
import { STORE_CONTACT } from '../data/catalog';
import { formatKSh } from './formatters';

/**
 * Escapes characters for safe inclusion in PDF literal strings (...)
 * Converts non-ASCII characters to safe ASCII equivalents.
 */
function escapePdfText(input: string): string {
  const ascii = String(input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x20-\x7E]/g, ' ');
  return ascii
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Splits a string into lines that do not exceed `maxChars`.
 */
function wrapText(text: string, maxChars: number): string[] {
  const clean = String(text || '').trim();
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * Generates a standalone, standards-compliant A4 PDF 1.4 invoice document
 * with zero external dependencies and triggers a browser file download.
 */
export function generateOrderInvoicePdfBlob(
  order: Order,
  systemSettings?: SystemSettings,
  staffName?: string
): Blob {
  const storeName = (systemSettings?.storeName || STORE_CONTACT.name || 'ROHAL TECHNOLOGIES LTD').toUpperCase();
  const tagline = systemSettings?.tagline || 'Official Laptops, POS Hardware & Electronics';
  const phone1 = systemSettings?.phone1 || STORE_CONTACT.phone1 || '+254 735 576 324';
  const phone2 = systemSettings?.phone2 || STORE_CONTACT.phone2 || '+254 791 972 139';
  const phone3 = systemSettings?.phone3 || STORE_CONTACT.phone3 || '+256 744 067 141';
  const email = systemSettings?.email || STORE_CONTACT.email || 'info@rohal.co.ke';
  const address = systemSettings?.address || STORE_CONTACT.address || 'Tarita Centre, 4th Floor Rm 33, Oginga Odinga St, Eldoret, Kenya';
  const vatRate = systemSettings?.taxRatePercent || 16;

  const grandTotal = order.total || 0;
  const deliveryFee = order.deliveryFee || 0;
  const discountAmount = order.discount || 0;
  const itemsSubtotal = order.subtotal || Math.max(0, grandTotal - deliveryFee + discountAmount);
  const taxableAmount = Math.round((grandTotal / (1 + vatRate / 100)) * 100) / 100;
  const vatAmount = Math.round((grandTotal - taxableAmount) * 100) / 100;

  const invoiceNo = `INV-ROH-${(order.orderNumber || '').replace(/[^0-9]/g, '') || '2026'}`;
  const fiscalCU = 'CU-KRA-092849102-K';
  const kraPin = systemSettings?.kraEtiMSNumber || 'P051849204Z';

  // Page dimensions: A4 Portrait (595.28 x 841.89 pt)
  const ops: string[] = [];

  // Helper drawing primitives
  const drawRect = (
    x: number,
    yTop: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number],
    lineWidth = 0.75
  ) => {
    const yPdf = 841.89 - yTop - h;
    ops.push('q');
    ops.push(`${lineWidth} w`);
    if (fillRgb) {
      ops.push(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg`);
    }
    if (strokeRgb) {
      ops.push(`${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`);
    }
    const mode = fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S';
    ops.push(`${x.toFixed(2)} ${yPdf.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${mode}`);
    ops.push('Q');
  };

  const drawLine = (
    x1: number,
    yTop1: number,
    x2: number,
    yTop2: number,
    strokeRgb: [number, number, number] = [0.82, 0.84, 0.87],
    lineWidth = 0.75
  ) => {
    const y1 = 841.89 - yTop1;
    const y2 = 841.89 - yTop2;
    ops.push('q');
    ops.push(`${lineWidth} w`);
    ops.push(`${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`);
    ops.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
    ops.push('Q');
  };

  // Fonts: F1 = Helvetica, F2 = Helvetica-Bold, F3 = Courier-Bold
  const drawText = (
    text: string,
    x: number,
    yTop: number,
    options?: {
      font?: 'F1' | 'F2' | 'F3';
      size?: number;
      color?: [number, number, number];
      align?: 'left' | 'right' | 'center';
    }
  ) => {
    const font = options?.font || 'F1';
    const size = options?.size || 9.5;
    const color = options?.color || [0.06, 0.09, 0.16];
    const align = options?.align || 'left';
    const clean = escapePdfText(text);

    // Approximate width for right/center alignment
    const charWidthFactor = font === 'F3' ? 0.6 : font === 'F2' ? 0.54 : 0.5;
    const approxWidth = String(text || '').length * size * charWidthFactor;
    let drawX = x;
    if (align === 'right') drawX = x - approxWidth;
    if (align === 'center') drawX = x - approxWidth / 2;

    const yPdf = 841.89 - yTop - size * 0.8;
    ops.push('BT');
    ops.push(`/${font} ${size.toFixed(1)} Tf`);
    ops.push(`${color[0].toFixed(3)} ${color[1].toFixed(3)} ${color[2].toFixed(3)} rg`);
    ops.push(`${drawX.toFixed(2)} ${yPdf.toFixed(2)} Td`);
    ops.push(`(${clean}) Tj`);
    ops.push('ET');
  };

  // Top Accent Bar
  drawRect(0, 0, 595.28, 8, [0.0, 0.322, 0.8]); // #0052cc Royal Blue

  // Header Section
  let y = 26;
  drawRect(36, y, 30, 30, [0.06, 0.09, 0.16]);
  drawText('RT', 51, y + 8, { font: 'F2', size: 13, color: [1, 1, 1], align: 'center' });

  drawText(storeName, 74, y + 1, { font: 'F2', size: 15, color: [0.06, 0.09, 0.16] });
  drawText(tagline.toUpperCase(), 74, y + 19, { font: 'F2', size: 8, color: [0.0, 0.322, 0.8] });

  drawText(address, 36, y + 38, { font: 'F1', size: 8.5, color: [0.3, 0.35, 0.42] });
  drawText(`Tel: ${phone1} / ${phone2} / ${phone3}  |  Email: ${email}`, 36, y + 50, {
    font: 'F1',
    size: 8.5,
    color: [0.3, 0.35, 0.42],
  });

  // Fiscal Invoice Box on Top Right
  drawRect(370, y - 2, 189, 68, [0.97, 0.98, 0.99], [0.78, 0.82, 0.87], 0.8);
  drawRect(378, y + 4, 173, 15, [0.06, 0.09, 0.16]);
  drawText('OFFICIAL TAX INVOICE & RECEIPT', 464.5, y + 7.5, {
    font: 'F2',
    size: 7.5,
    color: [1, 1, 1],
    align: 'center',
  });

  drawText(`Invoice No: ${invoiceNo}`, 380, y + 24, { font: 'F3', size: 8.5, color: [0.06, 0.09, 0.16] });
  drawText(`Order Ref:  ${order.orderNumber}`, 380, y + 35, { font: 'F3', size: 8.5, color: [0.06, 0.09, 0.16] });
  drawText(`Date:       ${order.date}`, 380, y + 46, { font: 'F1', size: 8, color: [0.25, 0.3, 0.38] });
  drawText(`KRA PIN:    ${kraPin} (${fiscalCU})`, 380, y + 56, {
    font: 'F2',
    size: 7.5,
    color: [0.1, 0.45, 0.28],
  });

  y += 74;
  drawLine(36, y, 559, y, [0.06, 0.09, 0.16], 1.5);
  y += 12;

  // Customer & Delivery Logistics Boxes
  const boxHeight = 76;
  drawRect(36, y, 254, boxHeight, [0.975, 0.98, 0.99], [0.84, 0.87, 0.9], 0.7);
  drawRect(305, y, 254, boxHeight, [0.975, 0.98, 0.99], [0.84, 0.87, 0.9], 0.7);

  drawText('BILLED & DISPATCHED TO', 46, y + 8, { font: 'F2', size: 7.5, color: [0.4, 0.45, 0.52] });
  drawText(order.customer?.fullName || 'Walk-in / Online Customer', 46, y + 21, {
    font: 'F2',
    size: 10.5,
    color: [0.06, 0.09, 0.16],
  });
  drawText(`Phone: ${order.customer?.phoneNumber || 'N/A'}`, 46, y + 35, {
    font: 'F2',
    size: 8.5,
    color: [0.2, 0.25, 0.32],
  });
  const regionLine = [
    order.customer?.county || 'Kenya',
    order.customer?.subcounty,
    order.customer?.ward,
  ]
    .filter(Boolean)
    .join(', ');
  drawText(`Region: ${regionLine}`, 46, y + 48, { font: 'F1', size: 8.5, color: [0.25, 0.3, 0.38] });
  drawText(`Order Status: ${(order.status || 'confirmed').replace(/_/g, ' ').toUpperCase()}`, 46, y + 61, {
    font: 'F2',
    size: 8,
    color: [0.0, 0.322, 0.8],
  });

  // Right Box: Logistics & Payment
  drawText('DELIVERY & PAYMENT VERIFICATION', 315, y + 8, {
    font: 'F2',
    size: 7.5,
    color: [0.4, 0.45, 0.52],
  });
  const methodText = order.customer?.selectedPickupStation
    ? `Pickup Station (${order.customer.selectedPickupStation.agency})`
    : 'Doorstep Courier Delivery';
  drawText(`Method: ${methodText}`, 315, y + 21, { font: 'F2', size: 8.5, color: [0.06, 0.09, 0.16] });

  const destRaw = order.customer?.selectedPickupStation
    ? `${order.customer.selectedPickupStation.name} - ${order.customer.selectedPickupStation.address}`
    : order.customer?.deliveryAddress || 'Standard Dispatch Destination';
  const destLines = wrapText(`Destination: ${destRaw}`, 42).slice(0, 2);
  destLines.forEach((dl, idx) => {
    drawText(dl, 315, y + 34 + idx * 11, { font: 'F1', size: 8, color: [0.25, 0.3, 0.38] });
  });

  const isPaid = order.payment?.status === 'completed';
  const paymentLine = `Payment: ${(order.payment?.method || 'MPESA').toUpperCase()} - ${
    isPaid ? 'PAID & VERIFIED' : 'PENDING'
  }${order.payment?.mpesaReceipt ? ` (Ref: ${order.payment.mpesaReceipt})` : ''}`;
  drawText(paymentLine, 315, y + 61, {
    font: 'F2',
    size: 8,
    color: isPaid ? [0.05, 0.52, 0.32] : [0.8, 0.45, 0.05],
  });

  y += boxHeight + 10;

  // Special delivery instructions if present
  const specialNotes =
    order.deliveryInstructions ||
    order.specialInstructions ||
    order.customer?.deliveryInstructions ||
    order.customer?.notes;
  if (specialNotes) {
    drawRect(36, y, 523, 24, [1, 0.98, 0.92], [0.95, 0.8, 0.45], 0.7);
    const noteLine = wrapText(`Special Instructions: "${specialNotes}"`, 92)[0];
    drawText(noteLine, 44, y + 7, { font: 'F2', size: 8, color: [0.55, 0.32, 0.04] });
    y += 32;
  }

  // Itemized Table Header
  drawRect(36, y, 523, 20, [0.06, 0.09, 0.16]);
  drawText('#', 44, y + 6, { font: 'F2', size: 8.5, color: [1, 1, 1] });
  drawText('SKU', 66, y + 6, { font: 'F2', size: 8.5, color: [1, 1, 1] });
  drawText('ITEM DESCRIPTION & SPECIFICATIONS', 142, y + 6, { font: 'F2', size: 8.5, color: [1, 1, 1] });
  drawText('QTY', 392, y + 6, { font: 'F2', size: 8.5, color: [1, 1, 1], align: 'center' });
  drawText('UNIT PRICE', 472, y + 6, { font: 'F2', size: 8.5, color: [1, 1, 1], align: 'right' });
  drawText('TOTAL (KSH)', 551, y + 6, { font: 'F2', size: 8.5, color: [1, 1, 1], align: 'right' });
  y += 20;

  // Table Rows (up to 12 items fit comfortably on single A4 sheet)
  const items = Array.isArray(order.items) ? order.items : [];
  const visibleItems = items.slice(0, 12);

  visibleItems.forEach((item, index) => {
    const prod = item.product;
    const qty = item.quantity || 1;
    const unitPrice = prod?.price || 0;
    const lineTotal = unitPrice * qty;
    const nameLines = wrapText(prod?.name || 'Hardware Item', 42).slice(0, 1);
    const vendorNote = `Vendor: ${prod?.vendorName || 'Rohal Flagship Store'}`;
    const rowHeight = 28;

    if (index % 2 === 1) {
      drawRect(36, y, 523, rowHeight, [0.98, 0.985, 0.995]);
    }
    drawLine(36, y + rowHeight, 559, y + rowHeight, [0.88, 0.9, 0.93], 0.5);

    drawText(String(index + 1), 44, y + 6, { font: 'F3', size: 8, color: [0.4, 0.45, 0.52] });
    drawText((prod?.sku || 'ROH-ITEM').slice(0, 13), 66, y + 6, {
      font: 'F3',
      size: 7.5,
      color: [0.25, 0.3, 0.38],
    });

    drawText(nameLines[0] || 'Hardware Item', 142, y + 5, {
      font: 'F2',
      size: 8.5,
      color: [0.06, 0.09, 0.16],
    });
    drawText(vendorNote, 142, y + 16, {
      font: 'F1',
      size: 7,
      color: [0.8, 0.45, 0.1],
    });

    drawText(String(qty), 392, y + 6, { font: 'F2', size: 8.5, color: [0.06, 0.09, 0.16], align: 'center' });
    drawText(formatKSh(unitPrice), 472, y + 6, { font: 'F1', size: 8.5, color: [0.2, 0.25, 0.32], align: 'right' });
    drawText(formatKSh(lineTotal), 551, y + 6, { font: 'F2', size: 8.5, color: [0.06, 0.09, 0.16], align: 'right' });

    y += rowHeight;
  });

  // Outer border around table body
  drawLine(36, y, 559, y, [0.2, 0.25, 0.32], 1);
  y += 12;

  // Financial Summary & Tax Analysis Section
  // Left: KRA eTIMS VAT Breakdown
  drawRect(36, y, 250, 74, [0.975, 0.98, 0.99], [0.84, 0.87, 0.9], 0.7);
  drawText('KRA e-TIMS VAT BREAKDOWN (16% STANDARD)', 46, y + 8, {
    font: 'F2',
    size: 7.5,
    color: [0.35, 0.4, 0.48],
  });
  drawText(`Taxable Net Amount:`, 46, y + 23, { font: 'F1', size: 8.5, color: [0.25, 0.3, 0.38] });
  drawText(formatKSh(taxableAmount), 276, y + 23, { font: 'F3', size: 8.5, color: [0.06, 0.09, 0.16], align: 'right' });

  drawText(`VAT Amount (${vatRate}%):`, 46, y + 37, { font: 'F1', size: 8.5, color: [0.25, 0.3, 0.38] });
  drawText(formatKSh(vatAmount), 276, y + 37, { font: 'F3', size: 8.5, color: [0.06, 0.09, 0.16], align: 'right' });

  drawText('*Prices are VAT inclusive per KRA e-TIMS regulations.', 46, y + 55, {
    font: 'F1',
    size: 7.5,
    color: [0.45, 0.5, 0.58],
  });

  // Right: Totals Calculation Box
  const totalsHeight = discountAmount > 0 ? 88 : 74;
  drawRect(325, y, 234, totalsHeight, [0.975, 0.98, 0.99], [0.75, 0.8, 0.86], 0.8);

  let ty = y + 9;
  drawText('Items Subtotal:', 335, ty, { font: 'F1', size: 8.5, color: [0.25, 0.3, 0.38] });
  drawText(formatKSh(itemsSubtotal), 549, ty, { font: 'F2', size: 8.5, color: [0.06, 0.09, 0.16], align: 'right' });
  ty += 14;

  if (discountAmount > 0) {
    drawText('Promotional Discount:', 335, ty, { font: 'F1', size: 8.5, color: [0.05, 0.52, 0.32] });
    drawText(`-${formatKSh(discountAmount)}`, 549, ty, {
      font: 'F2',
      size: 8.5,
      color: [0.05, 0.52, 0.32],
      align: 'right',
    });
    ty += 14;
  }

  drawText('Delivery Logistics Fee:', 335, ty, { font: 'F1', size: 8.5, color: [0.25, 0.3, 0.38] });
  drawText(deliveryFee > 0 ? formatKSh(deliveryFee) : 'FREE', 549, ty, {
    font: 'F2',
    size: 8.5,
    color: [0.06, 0.09, 0.16],
    align: 'right',
  });
  ty += 15;

  drawLine(333, ty, 551, ty, [0.06, 0.09, 0.16], 1.2);
  ty += 7;

  drawRect(333, ty - 2, 218, 22, [0.06, 0.09, 0.16]);
  drawText('GRAND TOTAL:', 341, ty + 4, { font: 'F2', size: 10, color: [1, 1, 1] });
  drawText(formatKSh(grandTotal), 543, ty + 4, {
    font: 'F2',
    size: 10.5,
    color: [0.35, 0.65, 1.0],
    align: 'right',
  });

  y += totalsHeight + 16;

  // Store Record-Keeping & Courier Handover Verification Box
  if (y < 710) {
    drawRect(36, y, 523, 76, [1, 1, 1], [0.78, 0.82, 0.87], 0.8);
    drawText('STORE RECORD-KEEPING & COURIER HANDOVER VERIFICATION', 46, y + 8, {
      font: 'F2',
      size: 7.5,
      color: [0.35, 0.4, 0.48],
    });
    drawLine(46, y + 20, 549, y + 20, [0.88, 0.9, 0.93], 0.6);

    // Left column: Dispatched By
    drawText('Dispatched By (Rohal Personnel):', 46, y + 26, { font: 'F2', size: 8, color: [0.06, 0.09, 0.16] });
    drawText(`Officer: ${staffName || 'Authorized Dispatch Admin'}`, 46, y + 40, {
      font: 'F1',
      size: 8,
      color: [0.25, 0.3, 0.38],
    });
    drawText('Signature: ________________________', 46, y + 54, { font: 'F1', size: 8, color: [0.25, 0.3, 0.38] });

    // Center column: Official Stamp
    drawRect(226, y + 25, 142, 42, [0.97, 0.98, 0.99], [0.55, 0.6, 0.68], 0.9);
    drawText('OFFICIAL DISPATCH STAMP', 297, y + 31, {
      font: 'F2',
      size: 7,
      color: [0.4, 0.45, 0.52],
      align: 'center',
    });
    drawText(storeName, 297, y + 43, {
      font: 'F2',
      size: 7.5,
      color: [0.06, 0.09, 0.16],
      align: 'center',
    });
    drawText(`KRA PIN: ${kraPin}`, 297, y + 54, {
      font: 'F3',
      size: 7,
      color: [0.05, 0.52, 0.32],
      align: 'center',
    });

    // Right column: Received By
    drawText('Received By (Courier / Customer):', 385, y + 26, { font: 'F2', size: 8, color: [0.06, 0.09, 0.16] });
    drawText('Name: ____________________________', 385, y + 40, { font: 'F1', size: 8, color: [0.25, 0.3, 0.38] });
    drawText('Signature & Date: _________________', 385, y + 54, { font: 'F1', size: 8, color: [0.25, 0.3, 0.38] });

    y += 88;
  }

  // Footer Warranty & Terms
  const footerY = Math.max(y, 782);
  drawLine(36, footerY - 6, 559, footerY - 6, [0.82, 0.84, 0.87], 0.6);
  drawText(
    '1. Official fiscalized tax invoice & receipt for customer delivery verification, courier transit pass & warranty servicing.',
    36,
    footerY,
    { font: 'F1', size: 7.5, color: [0.4, 0.45, 0.52] }
  );
  drawText(
    '2. Goods inspected and tested prior to dispatch. Retain this invoice for 1 Year Official Rohal Warranty support.',
    36,
    footerY + 11,
    { font: 'F1', size: 7.5, color: [0.4, 0.45, 0.52] }
  );
  drawText(
    `${storeName}  •  ${address}  •  Support: ${phone1}`,
    297.64,
    footerY + 24,
    { font: 'F2', size: 7.5, color: [0.2, 0.25, 0.32], align: 'center' }
  );

  const contentStream = ops.join('\n');

  // Assemble PDF 1.4 objects with exact byte offsets
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `7 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

/**
 * Triggers a direct client-side download of the printer-friendly PDF receipt/invoice.
 */
export function downloadOrderInvoicePdf(
  order: Order,
  systemSettings?: SystemSettings,
  staffName?: string
): void {
  const blob = generateOrderInvoicePdfBlob(order, systemSettings, staffName);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeOrderNum = (order.orderNumber || 'ORDER').replace(/[^a-zA-Z0-9_-]/g, '_');
  link.href = url;
  link.download = `Rohal_Invoice_${safeOrderNum}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
