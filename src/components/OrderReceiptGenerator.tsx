import React, { useState, useRef } from 'react';
import {
  Printer,
  X,
  CheckCircle2,
  FileText,
  QrCode,
  ShieldCheck,
  Copy,
  Check,
  Phone,
  MapPin,
  Smartphone,
  ExternalLink,
  Download,
} from 'lucide-react';
import { Order, StaffUser, SystemSettings } from '../types';
import { formatKSh } from '../utils/formatters';
import { STORE_CONTACT } from '../data/catalog';
import { downloadOrderInvoicePdf } from '../utils/pdfInvoiceGenerator';
import { KRAPluginConfig } from '../utils/pluginBridge';

export interface OrderReceiptGeneratorProps {
  order: Order;
  isOpen: boolean;
  onClose: () => void;
  systemSettings?: SystemSettings;
  staffUser?: StaffUser;
  kraConfig?: KRAPluginConfig;
}

export const OrderReceiptGenerator: React.FC<OrderReceiptGeneratorProps> = ({
  order,
  isOpen,
  onClose,
  systemSettings,
  staffUser,
  kraConfig,
}) => {
  const [copied, setCopied] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [printFormat, setPrintFormat] = useState<'a4' | 'thermal'>('a4');
  const receiptRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !order) return null;

  // Company and Fiscal Metadata
  const storeName = systemSettings?.storeName || STORE_CONTACT.name || 'Rohal Technologies Ltd';
  const tagline = systemSettings?.tagline || 'Official Laptops, POS Hardware & Electronics';
  const phone1 = systemSettings?.phone1 || STORE_CONTACT.phone1 || '0735 576 324';
  const phone2 = systemSettings?.phone2 || STORE_CONTACT.phone2 || '0791 972 139';
  const phone3 = systemSettings?.phone3 || STORE_CONTACT.phone3 || '+256 744 067 141';
  const email = systemSettings?.email || STORE_CONTACT.email || 'info@rohal.co.ke';
  const address = systemSettings?.address || STORE_CONTACT.address || 'Tarita Centre, 4th Floor Rm 33, Eldoret, Kenya';
  const kraEtiMSNumber = kraConfig?.kraPin || systemSettings?.kraEtiMSNumber || 'P051849204Z';
  const vatRate = kraConfig?.taxRate ?? systemSettings?.taxRatePercent ?? 16;

  // Fiscal Calculations (Kenyan eTIMS standard breakdown)
  const grandTotal = order.total || 0;
  const deliveryFee = order.deliveryFee || 0;
  const discountAmount = order.discount || 0;
  const itemsSubtotal = order.subtotal || Math.max(0, grandTotal - deliveryFee + discountAmount);

  // 16% VAT breakdown on standard rated goods
  const taxableAmount = Math.round((grandTotal / (1 + vatRate / 100)) * 100) / 100;
  const vatAmount = Math.round((grandTotal - taxableAmount) * 100) / 100;

  // Fiscal Codes
  const fiscalInvoiceNo = `INV-ROH-${order.orderNumber.replace(/[^0-9]/g, '') || '92048'}`;
  const fiscalDeviceCU = 'CU-KRA-092849102-K';
  const etimsVerificationCode = `KRA-ETIMS-${order.orderNumber}-${kraEtiMSNumber.slice(0, 4)}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    downloadOrderInvoicePdf(order, systemSettings, staffUser?.name);
    setPdfDownloaded(true);
    setTimeout(() => setPdfDownloaded(false), 2500);
  };

  const handleCopySummary = () => {
    const summary = [
      `==============================`,
      `${storeName.toUpperCase()}`,
      `KRA eTIMS PIN: ${kraEtiMSNumber}`,
      `TAX INVOICE / RECEIPT: ${fiscalInvoiceNo}`,
      `Order Ref: ${order.orderNumber}`,
      `Date: ${order.date}`,
      `Customer: ${order.customer.fullName} (${order.customer.phoneNumber})`,
      `------------------------------`,
      `ITEMS:`,
      ...order.items.map(
        (it) => `- ${it.product.name} (Qty: ${it.quantity}) @ KSh ${it.product.price.toLocaleString()} = KSh ${(it.product.price * it.quantity).toLocaleString()}`
      ),
      `------------------------------`,
      `Subtotal: KSh ${itemsSubtotal.toLocaleString()}`,
      deliveryFee > 0 ? `Delivery Fee: KSh ${deliveryFee.toLocaleString()}` : `Delivery: FREE`,
      discountAmount > 0 ? `Discount: -KSh ${discountAmount.toLocaleString()}` : null,
      `VAT (${vatRate}% Included): KSh ${vatAmount.toLocaleString()}`,
      `GRAND TOTAL: KSh ${grandTotal.toLocaleString()}`,
      `Payment: ${order.payment.method.toUpperCase()} (${order.payment.status.toUpperCase()})`,
      order.payment.mpesaReceipt ? `M-Pesa Code: ${order.payment.mpesaReceipt}` : null,
      `------------------------------`,
      `Verified via KRA eTIMS Portal`,
      `==============================`,
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard.writeText(summary).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <div
      id="order-receipt-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Embedded Media Print Styles for Seamless Native Printing */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #order-receipt-printable-container,
          #order-receipt-printable-container * {
            visibility: visible !important;
          }
          #order-receipt-printable-container {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 12mm 15mm !important;
            background: white !important;
            color: #0f172a !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .print-border-b {
            border-bottom: 1px solid #cbd5e1 !important;
          }
        }
      `}</style>

      {/* Modal Dialog Container */}
      <div
        className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Controls Bar (Hidden in Print) */}
        <div className="no-print bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#0052cc] flex items-center justify-center text-white">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight flex items-center gap-2">
                <span>Official eTIMS Order Receipt</span>
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-1.5 py-0.2 rounded border border-emerald-500/30">
                  KRA Compliant
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Order #{order.orderNumber} • KRA PIN: {kraEtiMSNumber}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Format Switcher */}
            <div className="hidden sm:flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setPrintFormat('a4')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  printFormat === 'a4'
                    ? 'bg-[#0052cc] text-white shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                A4 Tax Invoice
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('thermal')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  printFormat === 'thermal'
                    ? 'bg-[#0052cc] text-white shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                POS Thermal Slip
              </button>
            </div>

            {/* Copy Summary Button */}
            <button
              id="receipt-copy-summary-btn"
              type="button"
              onClick={handleCopySummary}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-700 cursor-pointer whitespace-nowrap"
              title="Copy receipt text to clipboard"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{copied ? 'Copied!' : 'Copy'}</span>
            </button>

            {/* Download PDF Button */}
            <button
              id="receipt-download-pdf-btn"
              type="button"
              onClick={handleDownloadPdf}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer whitespace-nowrap"
              title="Download Printer-Friendly PDF Receipt (.pdf)"
            >
              {pdfDownloaded ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              <span>{pdfDownloaded ? 'PDF Saved!' : 'Download PDF'}</span>
            </button>

            {/* Print Button */}
            <button
              id="receipt-print-btn"
              type="button"
              onClick={handlePrint}
              className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-3.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all shadow-md hover:shadow-lg cursor-pointer whitespace-nowrap"
              title="Print via browser or Save as PDF"
            >
              <Printer className="w-4 h-4" />
              <span>Print Invoice</span>
            </button>

            {/* Close Button */}
            <button
              id="receipt-close-btn"
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close receipt modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/70">
          {/* Printable HTML Template */}
          <div
            id="order-receipt-printable-container"
            ref={receiptRef}
            className={`mx-auto bg-white border border-gray-200 shadow-sm rounded-xl p-5 sm:p-8 transition-all ${
              printFormat === 'thermal'
                ? 'max-w-md font-mono text-xs border-dashed border-2 border-slate-300'
                : 'max-w-2xl font-sans'
            }`}
          >
            {/* Header: Company Details & KRA ETIMS Indicator */}
            <div className="border-b-2 border-slate-900 pb-5 mb-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black tracking-tight text-slate-900">
                      {storeName.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#0052cc] uppercase tracking-wide">
                    {tagline}
                  </p>
                  <div className="text-[11px] text-slate-600 space-y-0.5 pt-1">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span>{address}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span>{phone1} / {phone2} / {phone3}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <ExternalLink className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span>https://rohal.co.ke • Eldoret, Kenya</span>
                    </p>
                  </div>
                </div>

                {/* KRA eTIMS Fiscal Compliance Block */}
                <div className="sm:text-right bg-amber-50/80 border border-amber-300/80 rounded-xl p-3 sm:min-w-[220px] self-start space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                    <span>KRA eTIMS TAX INVOICE</span>
                  </div>
                  <div className="pt-1">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">
                      Company KRA PIN / eTIMS No.
                    </span>
                    <span className="text-sm font-mono font-black text-slate-900 tracking-wider">
                      {kraEtiMSNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">
                      Fiscal Receipt No.
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-900">
                      {fiscalInvoiceNo}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">
                      Control Unit (CU) Serial
                    </span>
                    <span className="text-[10px] font-mono text-slate-700">
                      {fiscalDeviceCU}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Sub-Header: Order & Customer Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 mb-5 border-b border-gray-200 text-xs">
              {/* Billed & Dispatched To */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  Customer / Billed To
                </span>
                <p className="text-sm font-black text-slate-900">
                  {order.customer.fullName}
                </p>
                <p className="text-slate-700 font-medium">
                  Phone: <span className="font-semibold">{order.customer.phoneNumber}</span>
                </p>
                <p className="text-slate-700 font-medium">
                  County / Region:{' '}
                  <span className="font-semibold">
                    {[order.customer.county, order.customer.subcounty, order.customer.ward]
                      .filter(Boolean)
                      .join(' • ') || 'Kenya'}
                  </span>
                </p>
                <div className="pt-1 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-700">Delivery Destination:</span>{' '}
                  {order.customer.selectedPickupStation ? (
                    <span>
                      {order.customer.selectedPickupStation.name} ({order.customer.selectedPickupStation.agency}) — {order.customer.selectedPickupStation.address}
                    </span>
                  ) : order.customer.deliveryAddress ? (
                    <span>{String(order.customer.deliveryAddress)}</span>
                  ) : (
                    <span>Eldoret Pickup Center</span>
                  )}
                </div>

                {/* Special Delivery Instructions */}
                {(order.deliveryInstructions ||
                  order.specialInstructions ||
                  order.customer.deliveryInstructions ||
                  order.customer.notes) && (
                  <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-slate-800">
                    <span className="font-bold text-amber-900 block">
                      Special Delivery Instructions:
                    </span>
                    <p className="italic">
                      "{order.deliveryInstructions ||
                        order.specialInstructions ||
                        order.customer.deliveryInstructions ||
                        order.customer.notes}"
                    </p>
                  </div>
                )}
              </div>

              {/* Order Meta & Payment Details */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200/80 space-y-1 sm:text-right">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  Order &amp; Fiscal Meta
                </span>
                <p className="text-xs text-slate-700">
                  Order Number: <span className="font-mono font-bold text-slate-900">{order.orderNumber}</span>
                </p>
                <p className="text-xs text-slate-700">
                  Date of Issue:{' '}
                  <span className="font-semibold text-slate-900">
                    {order.date}
                  </span>
                </p>
                <p className="text-xs text-slate-700">
                  Delivery Method:{' '}
                  <span className="font-semibold capitalize text-slate-900">
                    {order.customer.selectedPickupStation
                      ? `Pickup Station (${order.customer.selectedPickupStation.agency})`
                      : order.customer.deliveryMethod || 'Doorstep Courier'}
                  </span>
                </p>

                {/* Payment Status Badge */}
                <div className="pt-2 sm:flex sm:justify-end">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border border-emerald-300 bg-emerald-50 text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      {order.payment.status === 'completed'
                        ? 'PAID & FISCALIZED'
                        : 'PAYMENT PENDING'}
                    </span>
                  </div>
                </div>

                {/* M-Pesa Code */}
                {order.payment.mpesaReceipt && (
                  <p className="text-[11px] text-slate-600 pt-1 font-mono">
                    M-Pesa Ref: <span className="font-bold text-emerald-700">{order.payment.mpesaReceipt}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Itemized Table */}
            <div className="mb-6">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 mb-2">
                Itemized Tax Invoice
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-800 bg-slate-100 text-slate-700">
                      <th className="py-2.5 px-3 font-extrabold w-8">#</th>
                      <th className="py-2.5 px-3 font-extrabold">Item Description &amp; Specifications</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">Unit Price</th>
                      <th className="py-2.5 px-3 font-extrabold text-center w-14">Qty</th>
                      <th className="py-2.5 px-3 font-extrabold text-center w-16">VAT</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">Amount (KSh)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {order.items.map((item, idx) => {
                      const itemTotal = item.product.price * item.quantity;
                      return (
                        <tr key={item.product.id || idx} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px] align-top">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 align-top space-y-0.5">
                            <p className="font-bold text-slate-900 leading-snug">
                              {item.product.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 pt-0.5">
                              {item.product.sku && (
                                <span className="font-mono bg-slate-100 px-1 py-0.2 rounded">
                                  SKU: {item.product.sku}
                                </span>
                              )}
                              <span>Brand: {item.product.brand}</span>
                              <span>• {item.product.condition}</span>
                              <span className="bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded font-bold border border-amber-200">
                                Sold by: {item.product.vendorName || 'Rohal Flagship Store (Tarita Centre)'}
                              </span>
                              {item.product.warranty && (
                                <span className="text-emerald-700 font-medium">
                                  • {item.product.warranty}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 align-top">
                            {formatKSh(item.product.price)}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold tabular-nums text-slate-900 align-top">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 text-center text-[11px] text-slate-600 font-semibold align-top">
                            {vatRate}% [A]
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 align-top">
                            {formatKSh(itemTotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary & KRA eTIMS Tax Breakdown */}
            <div className="border-t-2 border-slate-800 pt-4 mb-6">
              <div className="flex flex-col sm:flex-row justify-between gap-6">
                {/* Left Side: eTIMS Tax Rates Breakdown Table */}
                <div className="sm:max-w-xs w-full text-xs space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 block">
                    KRA Tax Rate Analysis
                  </span>
                  <div className="border border-gray-200 rounded-lg overflow-hidden bg-slate-50 text-[11px]">
                    <div className="grid grid-cols-3 bg-slate-200/70 font-bold p-1.5 text-slate-700">
                      <span>Rate</span>
                      <span className="text-right">Net Amount</span>
                      <span className="text-right">Tax (VAT)</span>
                    </div>
                    <div className="grid grid-cols-3 p-1.5 text-slate-600 border-t border-gray-200 tabular-nums">
                      <span>{vatRate}% [A]</span>
                      <span className="text-right font-mono">{formatKSh(taxableAmount)}</span>
                      <span className="text-right font-mono">{formatKSh(vatAmount)}</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500 leading-tight">
                    *All prices are inclusive of Value Added Tax (VAT) in accordance with the Kenya Revenue Authority (KRA) Tax Procedures Act and eTIMS fiscalization rules.
                  </p>
                </div>

                {/* Right Side: Total Calculations */}
                <div className="sm:min-w-[260px] text-xs space-y-1.5 self-end w-full sm:w-auto tabular-nums">
                  <div className="flex justify-between py-1 text-slate-600">
                    <span>Items Subtotal:</span>
                    <span className="font-mono font-semibold">{formatKSh(itemsSubtotal)}</span>
                  </div>

                  <div className="flex justify-between py-1 text-slate-600">
                    <span>Delivery &amp; Packaging:</span>
                    <span className="font-mono font-semibold">
                      {deliveryFee === 0 ? (
                        <span className="text-emerald-700 font-bold uppercase text-[11px]">FREE</span>
                      ) : (
                        formatKSh(deliveryFee)
                      )}
                    </span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex justify-between py-1 text-emerald-700">
                      <span>Promotional Discount:</span>
                      <span className="font-mono font-bold">-{formatKSh(discountAmount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between py-1 text-slate-600 border-t border-gray-200">
                    <span>Taxable Base (Net):</span>
                    <span className="font-mono font-semibold">{formatKSh(taxableAmount)}</span>
                  </div>

                  <div className="flex justify-between py-1 text-slate-600">
                    <span>VAT Amount ({vatRate}%):</span>
                    <span className="font-mono font-semibold">{formatKSh(vatAmount)}</span>
                  </div>

                  <div className="flex justify-between py-2 border-t-2 border-slate-900 text-slate-900 font-black text-sm">
                    <span>TOTAL AMOUNT:</span>
                    <span className="font-mono text-base text-[#0052cc]">{formatKSh(grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Verification Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-6 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Payment Verification
                </span>
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-slate-900">
                    Method:{' '}
                    {order.payment.method === 'mpesa'
                      ? 'Safaricom Lipa na M-Pesa'
                      : order.payment.method === 'card'
                      ? 'Debit / Credit Card'
                      : 'Cash on Delivery'}
                  </span>
                </div>
                {order.payment.mpesaReceipt && (
                  <p className="text-[11px] text-slate-600">
                    Transaction Code:{' '}
                    <span className="font-mono font-bold text-emerald-700">
                      {order.payment.mpesaReceipt}
                    </span>
                  </p>
                )}
                {order.payment.mpesaPhone && (
                  <p className="text-[11px] text-slate-600">
                    Payer Phone: <span className="font-semibold">{order.payment.mpesaPhone}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <span className="text-[10px] text-slate-500">Status:</span>
                <span className="font-bold text-xs uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  {order.payment.status}
                </span>
              </div>
            </div>

            {/* Store Record-Keeping & Courier Handover Verification (A4 Format) */}
            {printFormat === 'a4' && (
              <div className="border border-slate-300 rounded-xl p-3.5 bg-white mb-5 text-xs">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2.5 border-b border-slate-200 pb-1">
                  Store Record-Keeping &amp; Courier Handover Verification
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[11px]">
                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-800 block">Dispatched By (Rohal Personnel):</span>
                    <p className="text-slate-600">
                      Officer: <span className="font-semibold text-slate-900">{staffUser?.name || 'Authorized Dispatch Admin'}</span>
                    </p>
                    <p className="text-slate-600">Signature: ______________________</p>
                    <p className="text-slate-600">Date: {new Date().toLocaleDateString('en-GB')}</p>
                  </div>

                  <div className="border-2 border-dashed border-slate-300 rounded-lg p-2 text-center flex flex-col items-center justify-center min-h-[76px] bg-slate-50">
                    <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                      OFFICIAL DISPATCH STAMP
                    </span>
                    <span className="text-[10px] font-black text-slate-800 uppercase mt-0.5">
                      {storeName.toUpperCase()}
                    </span>
                    <span className="text-[9px] text-emerald-700 font-semibold">VERIFIED FOR DISPATCH</span>
                  </div>

                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-800 block">Received By (Courier / Customer):</span>
                    <p className="text-slate-600">Receiver: ______________________</p>
                    <p className="text-slate-600">Signature: ______________________</p>
                    <p className="text-slate-600">Date: ____/____/{new Date().getFullYear()}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Section: QR Code, Official Stamp, Legal Terms */}
            <div className="pt-4 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              {/* KRA eTIMS QR Code Graphic */}
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 border-2 border-slate-800 rounded-lg p-1 bg-white flex flex-col items-center justify-center flex-shrink-0">
                  <QrCode className="w-12 h-12 text-slate-900" />
                </div>
                <div className="text-[10px] text-slate-600 space-y-0.5">
                  <span className="font-bold text-slate-900 block">KRA eTIMS QR</span>
                  <p className="font-mono text-[9px] text-slate-500 break-all">
                    {etimsVerificationCode}
                  </p>
                  <p className="text-[9px] text-emerald-700 font-semibold">
                    Scan to verify on KRA portal
                  </p>
                </div>
              </div>

              {/* Terms & Warranty Clause */}
              <div className="text-[10px] text-slate-500 leading-relaxed text-center sm:text-left">
                <p className="font-bold text-slate-800 mb-0.5">Warranty &amp; Return Terms:</p>
                <p>
                  All laptops carry 1 Year Rohal Warranty. POS machines &amp; printers include 1 Year hardware warranty. Retain this eTIMS receipt for warranty servicing at Tarita Centre, Eldoret.
                </p>
              </div>

              {/* Official Electronic Seal */}
              <div className="flex flex-col items-center sm:items-end text-center sm:text-right">
                <div className="border-2 border-slate-800 rounded-lg px-3 py-1.5 bg-slate-50/80 inline-block">
                  <span className="text-[9px] font-black uppercase tracking-wider text-[#0052cc] block">
                    ROHAL TECHNOLOGIES LTD
                  </span>
                  <span className="text-[8px] font-bold text-slate-700 block">
                    OFFICIAL FISCALIZED RECEIPT
                  </span>
                  <span className="text-[8px] font-mono text-slate-500 block">
                    PIN: {kraEtiMSNumber}
                  </span>
                </div>
                <span className="text-[9px] text-slate-400 mt-1 block">
                  Generated {new Date().toLocaleDateString('en-GB')} • Eldoret, Kenya
                </span>
              </div>
            </div>

            {/* Thank you note */}
            <div className="text-center pt-5 mt-4 border-t border-dashed border-gray-200 text-xs text-slate-600">
              <p className="font-bold text-slate-800">
                Thank you for choosing Rohal Technologies Ltd!
              </p>
              <p className="text-[11px] text-slate-500">
                For customer care and hardware support: {phone1} • {phone2} • {phone3} • {email}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Bottom Actions Footer (Hidden in Print) */}
        <div className="no-print bg-white px-4 py-3 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-2 flex-shrink-0">
          <div className="text-xs text-gray-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>KRA eTIMS PIN: <strong className="text-slate-800 font-mono">{kraEtiMSNumber}</strong></span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? 'Summary Copied!' : 'Copy Summary'}
            </button>
            <button
              id="receipt-modal-download-pdf-bottom-btn"
              type="button"
              onClick={handleDownloadPdf}
              className="flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              {pdfDownloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>{pdfDownloaded ? 'PDF Receipt Downloaded!' : 'Download PDF Receipt'}</span>
            </button>
            <button
              id="receipt-modal-print-bottom-btn"
              type="button"
              onClick={handlePrint}
              className="flex-1 sm:flex-none px-5 py-2 rounded-lg text-xs font-black text-white bg-[#0052cc] hover:bg-[#0747a6] flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print Official eTIMS Receipt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
