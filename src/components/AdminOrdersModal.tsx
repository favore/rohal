import React, { useState, useEffect } from 'react';
import {
  X,
  ClipboardList,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  PhoneCall,
  Calendar,
  AlertCircle,
  Check,
  RotateCcw,
  ExternalLink,
  MessageSquare,
  DollarSign,
  PackageCheck,
  Filter,
  FileText,
  Printer,
  Building2,
  ShieldCheck,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { Order, StaffUser, SystemSettings } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';
import { KRAPluginConfig } from '../utils/pluginBridge';
import { OrderReceiptGenerator } from './OrderReceiptGenerator';
import { downloadOrderInvoicePdf } from '../utils/pdfInvoiceGenerator';

interface AdminOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  onUpdateOrderStatus: (
    orderId: string,
    newStatus: Order['status'],
    paymentStatus?: 'pending' | 'completed' | 'failed',
    mpesaReceipt?: string
  ) => void;
  staffUser?: StaffUser;
  systemSettings?: SystemSettings;
  kraConfig?: KRAPluginConfig;
}

type OrderTab = 'all' | 'pending_payment' | 'processing' | 'in_transit' | 'delivered';

export const AdminOrdersModal: React.FC<AdminOrdersModalProps> = ({
  isOpen,
  onClose,
  orders = [],
  onUpdateOrderStatus,
  staffUser,
  systemSettings,
  kraConfig,
}) => {
  const safeOrders = Array.isArray(orders) ? orders : [];
  const [activeTab, setActiveTab] = useState<OrderTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(
    safeOrders.length > 0 ? safeOrders[0] : null
  );
  const [manualReceipt, setManualReceipt] = useState('');
  const [isInvoicePreviewOpen, setIsInvoicePreviewOpen] = useState(false);
  const [pdfSavedOrderNum, setPdfSavedOrderNum] = useState<string | null>(null);
  const [csvExportSuccess, setCsvExportSuccess] = useState<number | null>(null);

  const handlePrintInvoice = () => {
    if (!selectedOrder) return;
    setIsInvoicePreviewOpen(true);
  };

  const handleDownloadPdfReceipt = (orderToDownload?: Order) => {
    const targetOrder = orderToDownload || selectedOrder;
    if (!targetOrder) return;
    downloadOrderInvoicePdf(targetOrder, systemSettings, staffUser?.name);
    setPdfSavedOrderNum(targetOrder.orderNumber);
    setTimeout(() => setPdfSavedOrderNum(null), 2500);
  };

  const handleExportCSV = () => {
    const ordersToExport = filteredOrders;
    if (ordersToExport.length === 0) return;

    // Build standard formatted CSV headers tailored for offline accounting and audits
    const headers = [
      'Order Number',
      'Date & Time',
      'Order Status',
      'Customer Name',
      'Customer Phone',
      'Customer Email',
      'County',
      'Delivery Method',
      'Delivery Address / Pickup Station',
      'Total Items Count',
      'Items Breakdown (SKU x Qty x Price)',
      'Subtotal Excl VAT (KSh)',
      'VAT 16% (KSh)',
      'Gross Items Subtotal (KSh)',
      'Discount Applied (KSh)',
      'Delivery Fee (KSh)',
      'Net Total Revenue (KSh)',
      'Payment Method',
      'Payment Status',
      'M-Pesa Receipt Code',
      'Accounting Category',
    ];

    // Helper to escape values safely according to RFC 4180
    const escapeCsvValue = (value: any): string => {
      if (value === null || value === undefined) return '""';
      const stringValue = String(value).trim();
      if (stringValue.includes('"') || stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('\r')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return `"${stringValue}"`;
    };

    let sumSubtotalExclVat = 0;
    let sumVat = 0;
    let sumGrossSubtotal = 0;
    let sumDiscount = 0;
    let sumDeliveryFee = 0;
    let sumNetTotal = 0;
    let sumTotalItems = 0;

    const rows = ordersToExport.map((ord) => {
      const itemsSummary = (ord.items || [])
        .map(
          (item) =>
            `${item.quantity}x ${item.product?.name || 'Item'} [SKU: ${item.product?.sku || 'N/A'}] @ KSh ${item.product?.price || 0}`
        )
        .join(' | ');

      const totalItemCount = (ord.items || []).reduce((sum, item) => sum + (item.quantity || 1), 0);
      sumTotalItems += totalItemCount;

      const grossSubtotal = Number(ord.subtotal) || 0;
      const discount = Number(ord.discount) || 0;
      const deliveryFee = Number(ord.deliveryFee) || 0;
      const netTotal = Number(ord.total) || 0;

      // 16% Kenyan VAT calculations for offline accounting compliance
      const subtotalExclVat = Math.round(grossSubtotal / 1.16);
      const vatAmount = grossSubtotal - subtotalExclVat;

      sumGrossSubtotal += grossSubtotal;
      sumSubtotalExclVat += subtotalExclVat;
      sumVat += vatAmount;
      sumDiscount += discount;
      sumDeliveryFee += deliveryFee;
      sumNetTotal += netTotal;

      const deliveryDestination = ord.customer?.selectedPickupStation
        ? `Pickup Station: ${ord.customer.selectedPickupStation.name} (${ord.customer.selectedPickupStation.agency})`
        : ord.customer?.deliveryAddress || 'Doorstep Delivery';

      return [
        ord.orderNumber,
        ord.date,
        ord.status.toUpperCase(),
        ord.customer?.fullName || 'Guest Customer',
        ord.customer?.phoneNumber || 'N/A',
        ord.customer?.email || 'N/A',
        ord.customer?.county || 'N/A',
        ord.customer?.deliveryMethod || 'Standard Delivery',
        deliveryDestination,
        totalItemCount,
        itemsSummary,
        subtotalExclVat,
        vatAmount,
        grossSubtotal,
        discount,
        deliveryFee,
        netTotal,
        (ord.payment?.method || 'mpesa').toUpperCase(),
        (ord.payment?.status || 'pending').toUpperCase(),
        ord.payment?.mpesaReceipt || 'N/A',
        'Retail Tech & POS Sales',
      ]
        .map(escapeCsvValue)
        .join(',');
    });

    // Append an accounting summary row at the bottom for easy spreadsheet reconciliation
    const summaryRow = [
      `"=== ACCOUNTING TOTALS (${ordersToExport.length} ORDERS) ==="`,
      '""',
      '""',
      '""',
      '""',
      '""',
      '""',
      '""',
      '""',
      sumTotalItems,
      '"Total Units Sold"',
      sumSubtotalExclVat,
      sumVat,
      sumGrossSubtotal,
      sumDiscount,
      sumDeliveryFee,
      sumNetTotal,
      '""',
      '""',
      '""',
      '"Rohal Online Ledger"',
    ].join(',');

    const csvContent = [headers.map(escapeCsvValue).join(','), ...rows, summaryRow].join('\r\n');
    // Prepend UTF-8 BOM (\uFEFF) so Excel, Numbers, and Calc recognize UTF-8 encoding cleanly
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    // Filename reflecting filter and accounting timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filterSuffix = activeTab !== 'all' ? `_${activeTab}` : '_all_orders';
    link.setAttribute('href', url);
    link.setAttribute('download', `rohal_accounting_orders${filterSuffix}_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setCsvExportSuccess(ordersToExport.length);
    setTimeout(() => setCsvExportSuccess(null), 3000);
  };

  // Sync selectedOrder if list updates and selectedOrder is null
  useEffect(() => {
    if (!selectedOrder && safeOrders.length > 0) {
      setSelectedOrder(safeOrders[0]);
    }
  }, [safeOrders, selectedOrder]);

  // Counts for tabs
  const pendingPayments = safeOrders.filter(
    (o) => o?.payment?.status === 'pending' || o?.status === 'pending_payment'
  );
  const processingOrders = safeOrders.filter(
    (o) => (o?.status === 'confirmed' || o?.status === 'packed') && o?.payment?.status === 'completed'
  );
  const inTransitOrders = safeOrders.filter((o) => o?.status === 'in_transit');
  const deliveredOrders = safeOrders.filter((o) => o?.status === 'delivered');

  // Filtered orders
  const filteredOrders = safeOrders.filter((order) => {
    if (!order) return false;
    // Tab filter
    if (activeTab === 'pending_payment') {
      if (order?.payment?.status !== 'pending' && order?.status !== 'pending_payment') return false;
    } else if (activeTab === 'processing') {
      if (order?.status !== 'confirmed' && order?.status !== 'packed') return false;
    } else if (activeTab === 'in_transit') {
      if (order?.status !== 'in_transit') return false;
    } else if (activeTab === 'delivered') {
      if (order?.status !== 'delivered') return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = order?.orderNumber?.toLowerCase().includes(q);
      const matchName = order?.customer?.fullName?.toLowerCase().includes(q);
      const matchPhone = order?.customer?.phoneNumber?.toLowerCase().includes(q);
      const matchCounty = order?.customer?.county?.toLowerCase().includes(q);
      const matchReceipt = (order?.payment?.mpesaReceipt || '').toLowerCase().includes(q);
      return matchNum || matchName || matchPhone || matchCounty || matchReceipt;
    }

    return true;
  });

  const totalRevenue = orders
    .filter((o) => o.payment.status === 'completed')
    .reduce((acc, o) => acc + o.total, 0);

  const getStatusBadge = (order: Order) => {
    if (order.status === 'pending_payment' || order.payment.status === 'pending') {
      return (
        <span className="bg-amber-100 text-amber-900 border border-amber-300 font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
          <Clock className="w-3 h-3 text-amber-700" />
          <span>Pending Payment</span>
        </span>
      );
    }
    if (order.status === 'in_transit') {
      return (
        <span className="bg-sky-100 text-sky-900 border border-sky-300 font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
          <Truck className="w-3 h-3 text-sky-700" />
          <span>In Delivery</span>
        </span>
      );
    }
    if (order.status === 'delivered') {
      return (
        <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
          <span>Delivered</span>
        </span>
      );
    }
    if (order.status === 'packed') {
      return (
        <span className="bg-purple-100 text-purple-900 border border-purple-300 font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
          <PackageCheck className="w-3 h-3 text-purple-700" />
          <span>Packed &amp; Verified</span>
        </span>
      );
    }
    return (
      <span className="bg-blue-100 text-blue-900 border border-blue-300 font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
        <Check className="w-3 h-3 text-blue-700" />
        <span>Confirmed</span>
      </span>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-6xl rounded-xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col my-auto border border-gray-200">
        {/* Modal Top Banner */}
        <div className="bg-slate-950 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-amber-500 flex items-center justify-center text-slate-950 font-black">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white">Rohal Operations &amp; Order Management</h2>
                <span className="bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-400/30">
                  Staff: {staffUser?.name || 'Administrator'} ({staffUser?.roleTitle || 'Management'})
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                Track payments, M-Pesa transaction codes, and 47-county courier deliveries
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredOrders.length === 0}
              className="hidden sm:flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 disabled:hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer disabled:cursor-not-allowed border border-emerald-500/40"
              title="Export current filtered view to CSV for offline accounting"
            >
              {csvExportSuccess !== null ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-200" />
                  <span>Exported ({csvExportSuccess})</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Export CSV (Accounting)</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Operational Metric KPI Counters */}
        <div className="bg-slate-900 px-5 py-2.5 border-b border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs tabular-nums">
          <div className="bg-slate-800/80 p-2 rounded border border-slate-700">
            <span className="text-gray-400 text-[10px] uppercase font-bold block">Total Orders</span>
            <span className="text-lg font-black text-white tabular-nums">{orders.length}</span>
          </div>

          <div className="bg-amber-950/40 p-2 rounded border border-amber-700/50">
            <span className="text-amber-400 text-[10px] uppercase font-bold block">Pending Payments</span>
            <span className="text-lg font-black text-amber-300 tabular-nums">{pendingPayments.length}</span>
          </div>

          <div className="bg-blue-950/40 p-2 rounded border border-blue-700/50">
            <span className="text-blue-400 text-[10px] uppercase font-bold block">Ready for Dispatch</span>
            <span className="text-lg font-black text-blue-300 tabular-nums">{processingOrders.length}</span>
          </div>

          <div className="bg-sky-950/40 p-2 rounded border border-sky-700/50">
            <span className="text-sky-400 text-[10px] uppercase font-bold block">In Delivery</span>
            <span className="text-lg font-black text-sky-300 tabular-nums">{inTransitOrders.length}</span>
          </div>

          <div className="bg-emerald-950/40 p-2 rounded border border-emerald-700/50">
            <span className="text-emerald-400 text-[10px] uppercase font-bold block">Paid Revenue</span>
            <span className="text-lg font-black text-emerald-300 tabular-nums">{formatKSh(totalRevenue)}</span>
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="p-3.5 bg-gray-50 border-b border-gray-200 flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
              }`}
            >
              All Orders ({orders.length})
            </button>

            <button
              onClick={() => setActiveTab('pending_payment')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'pending_payment'
                  ? 'bg-amber-600 text-white'
                  : 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50'
              }`}
            >
              <span>Pending Payments</span>
              <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.2 rounded-full font-black">
                {pendingPayments.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('processing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'processing'
                  ? 'bg-purple-700 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
              }`}
            >
              Packaging ({processingOrders.length})
            </button>

            <button
              onClick={() => setActiveTab('in_transit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'in_transit'
                  ? 'bg-sky-600 text-white'
                  : 'bg-white text-sky-700 border border-sky-200 hover:bg-sky-50'
              }`}
            >
              <span>In Delivery</span>
              <span className="bg-sky-100 text-sky-800 text-[10px] px-1.5 py-0.2 rounded-full font-black">
                {inTransitOrders.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('delivered')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'delivered'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
              }`}
            >
              Completed ({deliveredOrders.length})
            </button>
          </div>

          {/* Search box and CSV Export Action */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
              <input
                id="admin-orders-search-input"
                type="text"
                placeholder="Search Order #, Customer, Phone, County..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              id="admin-export-orders-csv-btn"
              type="button"
              onClick={handleExportCSV}
              disabled={filteredOrders.length === 0}
              className="bg-emerald-700 hover:bg-emerald-600 active:scale-95 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shadow-xs flex-shrink-0 cursor-pointer border border-emerald-600"
              title={`Export current filtered view (${filteredOrders.length} orders) to CSV file for offline accounting`}
            >
              {csvExportSuccess !== null ? (
                <>
                  <Check className="w-4 h-4 text-emerald-200" />
                  <span>Exported {csvExportSuccess} Orders!</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
                  <span className="hidden sm:inline">Export Filtered CSV (Offline Accounting)</span>
                  <span className="sm:hidden">Export CSV</span>
                  <span className="bg-emerald-900/70 text-emerald-100 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">
                    {filteredOrders.length}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content Split Pane: Left Order List, Right Order Details */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-0">
          {/* Order List Column */}
          <div className="md:col-span-5 border-r border-gray-200 overflow-y-auto divide-y divide-gray-100 bg-gray-50/50">
            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-xs">
                <AlertCircle className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                <p>No orders match this filter.</p>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`p-3.5 transition-colors cursor-pointer border-l-4 ${
                      isSelected
                        ? 'bg-amber-50/80 border-l-amber-500 shadow-xs'
                        : 'bg-white hover:bg-gray-50 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono font-black text-slate-900 text-xs">
                        {order.orderNumber}
                      </span>
                      {getStatusBadge(order)}
                    </div>

                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-800">{order.customer?.fullName || 'Guest Customer'}</span>
                      <span className="font-extrabold text-[#0052cc]">{formatKSh(order.total || 0)}</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-gray-500">
                      <span>{order.customer?.county || 'Kenya'} • {(order.items?.length || 0)} item{(order.items?.length || 0) > 1 ? 's' : ''}</span>
                      <span>{order.date}</span>
                    </div>

                    {order.payment?.mpesaReceipt && (
                      <div className="mt-1 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded inline-block">
                        M-Pesa: {order.payment.mpesaReceipt}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Selected Order Detailed Action View */}
          <div className="md:col-span-7 overflow-y-auto p-4 sm:p-6 bg-white space-y-5">
            {selectedOrder ? (
              <>
                {/* Header & Status Control Action Bar */}
                <div className="bg-slate-900 text-white rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">
                        Order Details &amp; Control
                      </span>
                      <h3 className="text-lg font-black font-mono">{selectedOrder.orderNumber}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        id="admin-print-invoice-btn"
                        type="button"
                        onClick={handlePrintInvoice}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-xs hover:shadow transition-all cursor-pointer whitespace-nowrap"
                        title="Open printer-friendly invoice preview & print customer receipt"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-950" />
                        <span>Print Invoice</span>
                      </button>
                      <button
                        id="admin-download-pdf-btn"
                        type="button"
                        onClick={() => handleDownloadPdfReceipt(selectedOrder)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-xs hover:shadow transition-all cursor-pointer whitespace-nowrap"
                        title="Generate and download printer-friendly PDF receipt for customer"
                      >
                        {pdfSavedOrderNum === selectedOrder.orderNumber ? (
                          <Check className="w-3.5 h-3.5 text-white" />
                        ) : (
                          <Download className="w-3.5 h-3.5 text-white" />
                        )}
                        <span>
                          {pdfSavedOrderNum === selectedOrder.orderNumber ? 'PDF Downloaded!' : 'PDF Receipt'}
                        </span>
                      </button>
                      {getStatusBadge(selectedOrder)}
                    </div>
                  </div>

                  {/* Staff Operational Transition Controls */}
                  <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-gray-400 text-[11px] font-semibold">Change Status:</span>

                    {/* Pending Payment actions */}
                    {(selectedOrder.status === 'pending_payment' || selectedOrder.payment.status === 'pending') && (
                      <div className="flex items-center gap-2 flex-wrap bg-slate-800/80 p-2 rounded-lg border border-slate-700">
                        <input
                          type="text"
                          value={manualReceipt}
                          onChange={(e) => setManualReceipt(e.target.value.toUpperCase())}
                          placeholder="M-Pesa Code (e.g. TD849204KL)"
                          className="bg-slate-900 border border-slate-600 rounded px-2.5 py-1 text-xs font-mono uppercase text-white placeholder-gray-500 w-44 focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          onClick={() => {
                            const receipt = manualReceipt.trim().toUpperCase() || selectedOrder.payment?.mpesaReceipt || 'CONFIRMED-BY-STAFF';
                            onUpdateOrderStatus(selectedOrder.id, 'confirmed', 'completed', receipt);
                            setManualReceipt('');
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded font-bold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                          title="Confirm customer M-Pesa payment and record receipt"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirm &amp; Mark as Paid</span>
                        </button>
                      </div>
                    )}

                    {/* Confirmed -> Pack */}
                    {selectedOrder.status === 'confirmed' && (
                      <button
                        onClick={() => onUpdateOrderStatus(selectedOrder.id, 'packed', 'completed')}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded font-bold transition-colors flex items-center gap-1"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>Mark Packed &amp; Stamped</span>
                      </button>
                    )}

                    {/* Pack -> Dispatch (In Delivery) */}
                    {(selectedOrder.status === 'confirmed' || selectedOrder.status === 'packed') && (
                      <button
                        onClick={() => onUpdateOrderStatus(selectedOrder.id, 'in_transit', 'completed')}
                        className="bg-sky-600 hover:bg-sky-700 text-white px-3 py-1 rounded font-bold transition-colors flex items-center gap-1"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Dispatch for Delivery</span>
                      </button>
                    )}

                    {/* In Transit -> Delivered */}
                    {selectedOrder.status === 'in_transit' && (
                      <button
                        onClick={() => onUpdateOrderStatus(selectedOrder.id, 'delivered', 'completed')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded font-bold transition-colors flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark Delivered / Collected</span>
                      </button>
                    )}

                    {/* Cancel button */}
                    {selectedOrder.status !== 'delivered' && selectedOrder.status !== 'cancelled' && (
                      <button
                        onClick={() => onUpdateOrderStatus(selectedOrder.id, 'cancelled', selectedOrder.payment.status)}
                        className="bg-rose-900/80 hover:bg-rose-900 text-rose-200 px-2.5 py-1 rounded font-medium transition-colors text-[11px]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                {/* Customer Information & Direct Contact */}
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                    <span className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px]">
                      Customer &amp; Delivery Destination
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrintInvoice}
                        className="bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                        title="Print clean order invoice for record-keeping"
                      >
                        <Printer className="w-3 h-3 text-amber-400" />
                        <span>Print Invoice</span>
                      </button>
                      <a
                        href={`tel:${selectedOrder.customer.phoneNumber}`}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-2.5 py-1 rounded font-bold text-[11px] flex items-center gap-1"
                      >
                        <PhoneCall className="w-3 h-3" />
                        <span>Call</span>
                      </a>
                      <a
                        href={`https://wa.me/${selectedOrder.customer.phoneNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                          `Hello ${selectedOrder.customer.fullName}, this is Rohal Technologies regarding your order ${selectedOrder.orderNumber}. Your order status is: ${selectedOrder.status.toUpperCase()}.`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded font-bold text-[11px] flex items-center gap-1"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-gray-500 text-[10px] block">Full Name</span>
                      <p className="font-bold text-slate-900">{selectedOrder.customer.fullName}</p>
                    </div>

                    <div>
                      <span className="text-gray-500 text-[10px] block">Phone Number</span>
                      <p className="font-bold text-slate-900">{selectedOrder.customer.phoneNumber}</p>
                    </div>

                    <div>
                      <span className="text-gray-500 text-[10px] block">County, Subcounty &amp; Ward</span>
                      <p className="font-semibold text-slate-800">
                        {selectedOrder.customer.county}
                        {selectedOrder.customer.subcounty ? ` • ${selectedOrder.customer.subcounty}` : ''}
                        {selectedOrder.customer.ward ? ` • ${selectedOrder.customer.ward}` : ''}
                      </p>
                    </div>

                    <div>
                      <span className="text-gray-500 text-[10px] block">Delivery Method</span>
                      <p className="font-semibold text-slate-800">
                        {selectedOrder.customer.selectedPickupStation
                          ? `Pickup Station: ${selectedOrder.customer.selectedPickupStation.name}`
                          : selectedOrder.customer.deliveryAddress}
                      </p>
                    </div>
                  </div>

                  {selectedOrder.customer.selectedPickupStation && (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-2.5 text-[11px]">
                      <span className="font-bold text-amber-900 block mb-0.5">
                        Pickup Station Agent: {selectedOrder.customer.selectedPickupStation.agency}
                      </span>
                      <p className="text-gray-600">
                        {selectedOrder.customer.selectedPickupStation.address} ({selectedOrder.customer.selectedPickupStation.landmark})
                      </p>
                      <span className="text-gray-500 text-[10px]">
                        Hours: {selectedOrder.customer.selectedPickupStation.operatingHours}
                      </span>
                    </div>
                  )}

                  {/* Special Delivery Instructions */}
                  {(selectedOrder.deliveryInstructions || selectedOrder.specialInstructions || selectedOrder.customer?.deliveryInstructions || selectedOrder.customer?.notes) && (
                    <div className="bg-amber-50/90 border border-amber-300 rounded-lg p-3 text-[11px] space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-amber-950">
                        <FileText className="w-3.5 h-3.5 text-[#0052cc]" />
                        <span>Special Delivery Instructions:</span>
                      </div>
                      <p className="text-slate-800 font-medium whitespace-pre-wrap pl-5">
                        "{selectedOrder.deliveryInstructions || selectedOrder.specialInstructions || selectedOrder.customer?.deliveryInstructions || selectedOrder.customer?.notes}"
                      </p>
                    </div>
                  )}
                </div>

                {/* Items Purchased Table */}
                <div className="border border-gray-200 rounded-xl overflow-hidden text-xs">
                  <div className="bg-slate-100 px-4 py-2 font-bold text-slate-800 border-b border-gray-200 uppercase text-[11px]">
                    Items in Order ({selectedOrder.items?.length || 0})
                  </div>
                  <div className="divide-y divide-gray-100">
                    {(selectedOrder.items || []).map(({ product, quantity }) => (
                      <div key={product?.id || Math.random()} className="p-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={product?.images?.[0] || DEFAULT_PRODUCT_THUMB}
                            alt={product?.name || 'Product'}
                            className="w-10 h-10 object-cover rounded border"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <p className="font-bold text-slate-800 line-clamp-1">{product?.name || 'Item'}</p>
                            <span className="text-[10px] text-gray-500">
                              SKU: {product?.sku} • Qty: {quantity} × {formatKSh(product?.price || 0)}
                            </span>
                          </div>
                        </div>
                        <span className="font-extrabold text-slate-900">
                          {formatKSh((product?.price || 0) * quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Financial Summary */}
                  <div className="bg-gray-50 p-3.5 border-t border-gray-200 space-y-1.5 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span>{formatKSh(selectedOrder.subtotal)}</span>
                    </div>
                    {selectedOrder.discount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-medium">
                        <span>Discount Voucher</span>
                        <span>-{formatKSh(selectedOrder.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-gray-600">
                      <span>Delivery Fee</span>
                      <span>{formatKSh(selectedOrder.deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between text-slate-900 font-extrabold text-sm pt-1 border-t border-gray-200">
                      <span>Total Amount</span>
                      <span className="text-[#0052cc]">{formatKSh(selectedOrder.total)}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Breakdown Card */}
                <div className="bg-slate-50 border border-gray-200 rounded-xl p-3.5 text-xs space-y-2">
                  <span className="font-bold text-slate-900 block uppercase text-[11px]">
                    Payment Verification Record
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div>
                      <span className="text-gray-500 text-[10px] block">Payment Gateway</span>
                      <span className="font-bold text-slate-800">Lipa na M-Pesa Online</span>
                    </div>
                    <div>
                      <span className="text-gray-500 text-[10px] block">Transaction Status</span>
                      <span className={`font-bold ${selectedOrder.payment.status === 'completed' ? 'text-emerald-700' : 'text-amber-600'}`}>
                        {selectedOrder.payment.status.toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 text-[10px] block">M-Pesa Receipt Code</span>
                      <span className="font-mono font-bold text-slate-900">
                        {selectedOrder.payment.mpesaReceipt || 'Not Yet Generated'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Official Customer Invoice & PDF Receipt Action Bar */}
                <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                      <FileText className="w-4 h-4 text-[#0052cc]" />
                      <span>Customer Tax Invoice &amp; Printer-Friendly PDF Receipt</span>
                    </div>
                    <p className="text-slate-600 text-[11px]">
                      Generate a KRA eTIMS compliant A4 Tax Invoice, POS thermal slip, or downloadable PDF receipt for {selectedOrder.customer.fullName}.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDownloadPdfReceipt(selectedOrder)}
                      className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer whitespace-nowrap"
                      title="Download standalone PDF receipt file (.pdf)"
                    >
                      {pdfSavedOrderNum === selectedOrder.orderNumber ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {pdfSavedOrderNum === selectedOrder.orderNumber ? 'PDF Saved!' : 'Download PDF'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintInvoice}
                      className="flex-1 sm:flex-none bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer whitespace-nowrap"
                      title="Open Printer-Friendly Invoice Preview & Print"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-400" />
                      <span>Print Invoice</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-16 text-gray-400">
                <ClipboardList className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                <p>Select an order from the list on the left to inspect its details.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Printer-Friendly Invoice & PDF Receipt Generator Modal */}
      {selectedOrder && isInvoicePreviewOpen && (
        <OrderReceiptGenerator
          order={selectedOrder}
          isOpen={isInvoicePreviewOpen}
          onClose={() => setIsInvoicePreviewOpen(false)}
          systemSettings={systemSettings}
          staffUser={staffUser}
          kraConfig={kraConfig}
        />
      )}

      {/* Embedded Media Print Styles for clean native A4 printing when invoice preview modal is closed */}
      {!isInvoicePreviewOpen && (
        <style>{`
          @media print {
            /* Hide all application background & screen DOM elements */
            body * {
              visibility: hidden !important;
            }
            /* Expose exclusively the dedicated printable invoice container */
            #admin-order-printable-invoice,
            #admin-order-printable-invoice * {
              visibility: visible !important;
            }
            #admin-order-printable-invoice {
              display: block !important;
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 8mm 12mm !important;
              background: #ffffff !important;
              color: #0f172a !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
              font-size: 11pt !important;
              line-height: 1.35 !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              z-index: 9999999 !important;
            }
            .no-print {
              display: none !important;
            }
            @page {
              size: A4 portrait;
              margin: 8mm 10mm;
            }
          }
        `}</style>
      )}

      {/* Printer-Friendly Invoice Summary for Record-Keeping (Hidden on screen, Visible on window.print()) */}
      {selectedOrder && (
        <div id="admin-order-printable-invoice" className="hidden print:block text-slate-900 bg-white">
          {/* Header Row: Company Identity & Fiscal Tax Invoice Details */}
          <div className="border-b-2 border-slate-900 pb-4 mb-4">
            <div className="flex items-start justify-between gap-6">
              {/* Store Identity */}
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-black text-sm">
                    RT
                  </div>
                  <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                    ROHAL TECHNOLOGIES LTD
                  </h1>
                </div>
                <p className="text-xs font-bold text-[#0052cc] tracking-wide uppercase mt-0.5">
                  Premier Laptops, IT Hardware, POS Solutions &amp; Electronics
                </p>
                <div className="text-[10pt] text-slate-600 mt-1 space-y-0.5">
                  <p>Tarita Centre, 4th Floor Rm 33, Oginga Odinga St, Eldoret, Kenya</p>
                  <p>Tel: 0735 576 324 / 0791 972 139 / +256 744 067 141 • Web: https://rohal.co.ke</p>
                </div>
              </div>

              {/* Fiscal Invoice Record Box */}
              <div className="text-right border border-slate-300 rounded-lg p-3 bg-slate-50 min-w-[240px]">
                <div className="inline-block bg-slate-900 text-white font-bold text-[9pt] uppercase px-2 py-0.5 rounded tracking-wider mb-1">
                  OFFICIAL STORE INVOICE
                </div>
                <div className="text-[9.5pt] text-slate-700 space-y-0.5">
                  <div>
                    <span className="text-slate-500 font-medium">Invoice No:</span>{' '}
                    <span className="font-mono font-bold text-slate-900">
                      INV-ROH-{selectedOrder.orderNumber.replace(/[^0-9]/g, '') || '2026-9204'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Order Ref:</span>{' '}
                    <span className="font-mono font-bold text-slate-900">{selectedOrder.orderNumber}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Date &amp; Time:</span>{' '}
                    <span className="font-semibold text-slate-800">{selectedOrder.date}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">KRA PIN (e-TIMS):</span>{' '}
                    <span className="font-mono font-bold text-slate-900">
                      {kraConfig?.kraPin || systemSettings?.kraEtiMSNumber || 'P051849204Z'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Customer & Delivery Logistics Destination Grid (Privacy Protected: No Email / No Password) */}
          <div className="grid grid-cols-2 gap-4 pb-4 mb-4 border-b border-slate-200 text-[10.5pt]">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
              <span className="text-[9pt] font-black uppercase tracking-wider text-slate-500 block">
                Billed / Dispatched To
              </span>
              <p className="text-sm font-bold text-slate-900">{selectedOrder.customer.fullName}</p>
              <p className="text-slate-700">
                <span className="font-medium text-slate-500">Phone:</span>{' '}
                <span className="font-bold">{selectedOrder.customer.phoneNumber}</span>
              </p>
              <p className="text-slate-700">
                <span className="font-medium text-slate-500">County / Region:</span>{' '}
                <span className="font-semibold">
                  {selectedOrder.customer.county}
                  {selectedOrder.customer.subcounty ? `, ${selectedOrder.customer.subcounty}` : ''}
                  {selectedOrder.customer.ward ? `, ${selectedOrder.customer.ward}` : ''}
                </span>
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
              <span className="text-[9pt] font-black uppercase tracking-wider text-slate-500 block">
                Logistics &amp; Delivery Destination
              </span>
              <p className="text-slate-800">
                <span className="font-medium text-slate-500">Method:</span>{' '}
                <span className="font-bold">
                  {selectedOrder.customer.selectedPickupStation
                    ? `Pickup Station (${selectedOrder.customer.selectedPickupStation.agency})`
                    : 'Doorstep Courier Delivery'}
                </span>
              </p>
              <p className="text-slate-700 text-[10pt]">
                <span className="font-medium text-slate-500">Destination:</span>{' '}
                <span className="font-medium">
                  {selectedOrder.customer.selectedPickupStation
                    ? `${selectedOrder.customer.selectedPickupStation.name} - ${selectedOrder.customer.selectedPickupStation.address}`
                    : selectedOrder.customer.deliveryAddress || 'Standard Dispatch Destination'}
                </span>
              </p>
              <div className="pt-1 flex items-center justify-between text-[9.5pt]">
                <span className="text-slate-500">Payment Status:</span>
                <span className="font-bold text-emerald-800 uppercase">
                  {selectedOrder.payment.status === 'completed' ? 'Paid via Lipa Na M-Pesa' : selectedOrder.payment.status.toUpperCase()}
                </span>
              </div>
              {selectedOrder.payment.mpesaReceipt && (
                <div className="text-[9.5pt]">
                  <span className="text-slate-500">M-Pesa Receipt:</span>{' '}
                  <span className="font-mono font-bold text-slate-900">{selectedOrder.payment.mpesaReceipt}</span>
                </div>
              )}
            </div>
          </div>

          {/* Special Delivery Instructions if present */}
          {(selectedOrder.deliveryInstructions ||
            selectedOrder.specialInstructions ||
            selectedOrder.customer?.deliveryInstructions ||
            selectedOrder.customer?.notes) && (
            <div className="mb-4 p-2.5 bg-amber-50/70 border border-amber-200 rounded text-[10pt] text-slate-800">
              <span className="font-bold text-amber-950 uppercase text-[8.5pt] tracking-wider block mb-0.5">
                Special Delivery / Dispatch Instructions:
              </span>
              <p className="italic">
                "{selectedOrder.deliveryInstructions ||
                  selectedOrder.specialInstructions ||
                  selectedOrder.customer?.deliveryInstructions ||
                  selectedOrder.customer?.notes}"
              </p>
            </div>
          )}

          {/* Itemized Purchased Products Table */}
          <div className="mb-4">
            <table className="w-full border-collapse text-[10pt]">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="py-1.5 px-2 text-left font-bold w-8">#</th>
                  <th className="py-1.5 px-2 text-left font-bold w-24">SKU</th>
                  <th className="py-1.5 px-2 text-left font-bold">Item Description &amp; Specifications</th>
                  <th className="py-1.5 px-2 text-center font-bold w-12">Qty</th>
                  <th className="py-1.5 px-2 text-right font-bold w-28">Unit Price</th>
                  <th className="py-1.5 px-2 text-right font-bold w-28">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 border border-slate-300">
                {(selectedOrder.items || []).map(({ product, quantity }, idx) => (
                  <tr key={product?.id || idx} className="hover:bg-slate-50">
                    <td className="py-2 px-2 text-slate-500 font-mono text-center">{idx + 1}</td>
                    <td className="py-2 px-2 font-mono text-slate-700 text-[9pt]">{product?.sku || 'ROH-ITEM'}</td>
                    <td className="py-2 px-2 text-slate-900 font-semibold">{product?.name || 'Item'}</td>
                    <td className="py-2 px-2 text-center font-bold text-slate-800">{quantity}</td>
                    <td className="py-2 px-2 text-right text-slate-700">{formatKSh(product?.price || 0)}</td>
                    <td className="py-2 px-2 text-right font-bold text-slate-900">
                      {formatKSh((product?.price || 0) * quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Calculation Totals */}
          <div className="flex justify-end mb-6">
            <div className="w-72 border border-slate-300 rounded-lg p-3 bg-slate-50 text-[10pt] space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span className="font-semibold">{formatKSh(selectedOrder.subtotal)}</span>
              </div>
              {selectedOrder.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promotional Discount:</span>
                  <span className="font-semibold">-{formatKSh(selectedOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Logistics Fee:</span>
                <span className="font-semibold">
                  {selectedOrder.deliveryFee > 0 ? formatKSh(selectedOrder.deliveryFee) : 'FREE'}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 text-[9pt] pt-1 border-t border-slate-200 tabular-nums">
                <span>{kraConfig?.taxRate ?? systemSettings?.taxRatePercent ?? 16}% VAT Inclusive:</span>
                <span className="font-mono">
                  {formatKSh(
                    Math.round(
                      (selectedOrder.total -
                        selectedOrder.total / (1 + (kraConfig?.taxRate ?? systemSettings?.taxRatePercent ?? 16) / 100)) *
                        100
                    ) / 100
                  )}
                </span>
              </div>
              <div className="flex justify-between text-slate-900 font-black text-sm pt-1.5 border-t-2 border-slate-900">
                <span>GRAND TOTAL PAID:</span>
                <span className="text-[#0052cc]">{formatKSh(selectedOrder.total)}</span>
              </div>
            </div>
          </div>

          {/* Official Sign-Off, Record-Keeping & Dispatch Stamp Section */}
          <div className="border border-slate-300 rounded-xl p-4 bg-white mb-4">
            <div className="text-[9pt] font-black uppercase tracking-wider text-slate-500 mb-3 border-b border-slate-200 pb-1">
              Store Record-Keeping &amp; Courier Handover Verification
            </div>
            <div className="grid grid-cols-3 gap-4 text-[9.5pt]">
              {/* Authorized Dispatch Officer */}
              <div className="space-y-4">
                <span className="font-bold text-slate-800 block">Dispatched By (Rohal Personnel):</span>
                <div className="text-slate-600 space-y-1">
                  <p>Officer: <span className="font-semibold text-slate-900">{staffUser?.name || 'Authorized Admin'}</span></p>
                  <p>Signature: ______________________</p>
                  <p>Date: ____/____/2026</p>
                </div>
              </div>

              {/* Official Stamp Box */}
              <div className="border-2 border-dashed border-slate-400 rounded-lg p-2 text-center flex flex-col items-center justify-center min-h-[90px] bg-slate-50">
                <span className="text-[8pt] font-black uppercase text-slate-400 tracking-wider">
                  [ OFFICIAL DISPATCH STAMP ]
                </span>
                <span className="text-[10pt] font-black text-slate-800 uppercase mt-1">
                  ROHAL TECHNOLOGIES LTD
                </span>
                <span className="text-[8pt] text-slate-500">VERIFIED FOR DISPATCH</span>
              </div>

              {/* Receiving Party / Courier Agent */}
              <div className="space-y-4">
                <span className="font-bold text-slate-800 block">Received By (Courier / Customer):</span>
                <div className="text-slate-600 space-y-1">
                  <p>Receiver: ____________________</p>
                  <p>Signature: ______________________</p>
                  <p>Date: ____/____/2026</p>
                </div>
              </div>
            </div>
          </div>

          {/* Record-Keeping Footer Policy */}
          <div className="text-[8.5pt] text-slate-500 border-t border-slate-200 pt-2 space-y-0.5">
            <p>1. Official document for customer delivery verification, courier transit pass &amp; warranty claims.</p>
            <p>2. Goods inspected and tested in working condition prior to handover. 1-2 Year Manufacturer Warranty applies.</p>
            <p>3. Rohal Technologies Ltd • Tarita Centre 4th Flr Rm 33, Eldoret • Customer Support: 0735 576 324 / 0791 972 139 / +256 744 067 141</p>
          </div>
        </div>
      )}
    </div>
  );
};
