import React, { useState, useEffect } from 'react';
import {
  X,
  Package,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  PhoneCall,
  Calendar,
  AlertCircle,
  Smartphone,
  Check,
  RefreshCw,
  Store,
  ChevronRight,
  FileText,
  Printer,
} from 'lucide-react';
import { Order, SystemSettings } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';
import { STORE_CONTACT } from '../data/catalog';
import { OrderReceiptGenerator } from './OrderReceiptGenerator';
import { fetchCloudOrders } from '../lib/firestoreService';
import { KRAPluginConfig } from '../utils/pluginBridge';
import { isLaravelBackendConfigured, trackLaravelOrders } from '../utils/laravelBackend';

interface OrderTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  onRetryMpesa?: (order: Order) => void;
  systemSettings?: SystemSettings;
  kraConfig?: KRAPluginConfig;
}

export const OrderTrackingModal: React.FC<OrderTrackingModalProps> = ({
  isOpen,
  onClose,
  orders = [],
  onRetryMpesa,
  systemSettings,
  kraConfig,
}) => {
  const safeOrders = Array.isArray(orders) ? orders : [];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(
    safeOrders.length > 0 ? safeOrders[0] : null
  );
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [lastLiveCheckedAt, setLastLiveCheckedAt] = useState<Date>(new Date());
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  // Sync selected order if safeOrders changes and selectedOrder is null
  useEffect(() => {
    if (!selectedOrder && safeOrders.length > 0) {
      setSelectedOrder(safeOrders[0]);
    }
  }, [safeOrders, selectedOrder]);

  // Standalone order tracking lookup via local state, localStorage, and Cloud Firestore
  const fetchLiveTracking = async (queryText: string, isBackground = false) => {
    const clean = queryText.trim().toLowerCase();
    if (!clean) return;

    if (!isBackground) {
      setIsSearchingLive(true);
      setSearchError(null);
    }

    try {
      let pool: Order[] = [...safeOrders];
      try {
        const localRaw = localStorage.getItem('rohal_orders');
        if (localRaw) {
          const parsed = JSON.parse(localRaw);
          if (Array.isArray(parsed)) {
            parsed.forEach((ord: Order) => {
              if (!pool.some((p) => p.id === ord.id || p.orderNumber === ord.orderNumber)) {
                pool.push(ord);
              }
            });
          }
        }
      } catch {
        // ignore storage read errors
      }

      const cleanDigits = clean.replace(/\D/g, '');
      const findMatch = (list: Order[]) =>
        list.find((o) => {
          const ordMatch =
            o.orderNumber?.toLowerCase() === clean ||
            o.orderNumber?.toLowerCase().includes(clean) ||
            o.id?.toLowerCase() === clean;
          const phoneDigits = (o.customer?.phoneNumber || '').replace(/\D/g, '');
          const phoneMatch = cleanDigits.length >= 6 && phoneDigits.endsWith(cleanDigits.slice(-9));
          return ordMatch || phoneMatch;
        });

      let matched = findMatch(pool);
      if (!matched && isLaravelBackendConfigured()) {
        const laravelOrders = await trackLaravelOrders(queryText).catch(() => null);
        if (Array.isArray(laravelOrders) && laravelOrders.length > 0) {
          matched = findMatch(laravelOrders) || laravelOrders[0];
        }
      }
      if (!matched) {
        const cloudOrders = await fetchCloudOrders().catch(() => []);
        if (Array.isArray(cloudOrders) && cloudOrders.length > 0) {
          matched = findMatch(cloudOrders);
        }
      }

      if (matched) {
        setSelectedOrder(matched);
        setLastLiveCheckedAt(new Date());
        setSearchError(null);
        return matched;
      } else if (!isBackground) {
        setSelectedOrder(null);
        setSearchError(`No order found matching "${queryText}". Check your Order # (e.g. ROH-...) or phone number.`);
      }
    } catch {
      if (!isBackground) {
        setSearchError('Unable to check order records. Please verify your Order # and try again.');
      }
    } finally {
      if (!isBackground) {
        setIsSearchingLive(false);
      }
    }
  };

  useEffect(() => {
    if (!isOpen || !selectedOrder?.orderNumber) return;
    fetchLiveTracking(selectedOrder.orderNumber, true);
  }, [isOpen, selectedOrder?.orderNumber]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    fetchLiveTracking(searchQuery);
  };

  const handleTriggerRetry = async (order: Order) => {
    if (!onRetryMpesa) return;
    setRetryingPayment(true);
    try {
      await onRetryMpesa(order);
      await fetchLiveTracking(order.orderNumber, true);
    } finally {
      setTimeout(() => setRetryingPayment(false), 2000);
    }
  };

  const getStepStatus = (order: Order, stepIndex: number) => {
    // Steps:
    // 0: Placed
    // 1: Payment Verified
    // 2: Packed at Eldoret
    // 3: In Transit
    // 4: Delivered / Ready for Pickup
    const isPaid = order.payment.status === 'completed';
    const status = order.status;

    if (stepIndex === 0) return 'completed';

    if (stepIndex === 1) {
      if (isPaid) return 'completed';
      if (order.status === 'pending_payment' || order.payment.status === 'pending') return 'current';
      return 'pending';
    }

    if (stepIndex === 2) {
      if (status === 'packed' || status === 'in_transit' || status === 'delivered') return 'completed';
      if (status === 'confirmed' && isPaid) return 'current';
      return 'pending';
    }

    if (stepIndex === 3) {
      if (status === 'delivered') return 'completed';
      if (status === 'in_transit') return 'current';
      return 'pending';
    }

    if (stepIndex === 4) {
      if (status === 'delivered') return 'completed';
      return 'pending';
    }

    return 'pending';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-3xl rounded-xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col my-auto border border-gray-200">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#0052cc] flex items-center justify-center text-white font-black">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Track Your Order &amp; Delivery</h2>
              <p className="text-[11px] text-gray-400">
                Live delivery status across all 47 counties &amp; local ward pickup stations
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Cloud &amp; Order Sync</span>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search & Quick Selector */}
        <div className="p-4 bg-slate-50 border-b border-gray-200 space-y-2.5">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter Order # (e.g. ROH-84920) or Phone (07XX XXX XXX)..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg font-semibold focus:outline-none focus:border-[#0052cc] bg-white uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={isSearchingLive}
              className="bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-60 text-white px-5 py-2 rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5"
            >
              {isSearchingLive ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Checking...</span>
                </>
              ) : (
                <span>Track Order</span>
              )}
            </button>
          </form>

          {searchError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{searchError}</span>
            </div>
          )}

          {/* Quick links to user orders */}
          {orders.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto text-xs pt-1">
              <span className="text-[11px] text-gray-500 font-semibold flex-shrink-0">
                Your Orders ({orders.length}):
              </span>
              {orders.map((ord) => (
                <button
                  key={ord.id}
                  onClick={() => setSelectedOrder(ord)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-colors flex-shrink-0 flex items-center gap-1.5 ${
                    selectedOrder?.id === ord.id
                      ? 'bg-slate-900 text-amber-400'
                      : 'bg-white border border-gray-200 text-slate-700 hover:bg-gray-100'
                  }`}
                >
                  <span>{ord.orderNumber}</span>
                  {ord.payment.status === 'pending' && (
                    <span className="w-2 h-2 rounded-full bg-amber-500" title="Pending Payment" />
                  )}
                  {ord.status === 'in_transit' && (
                    <span className="w-2 h-2 rounded-full bg-sky-500" title="In Delivery" />
                  )}
                  {ord.status === 'delivered' && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" title="Delivered" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 text-xs">
          {selectedOrder ? (
            <div className="space-y-6">
              {/* Top Order Meta Summary */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] text-amber-800 uppercase font-bold tracking-wider block">
                    Order Reference
                  </span>
                  <span className="text-base font-mono font-black text-slate-900">
                    {selectedOrder.orderNumber}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block font-semibold">Date Placed</span>
                  <span className="text-xs font-bold text-slate-800">{selectedOrder.date}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block font-semibold">Total Amount</span>
                  <span className="text-sm font-black text-[#0052cc]">
                    {formatKSh(selectedOrder.total)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block font-semibold">Payment Status</span>
                  {selectedOrder.payment.status === 'completed' ? (
                    <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full text-[11px] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>M-Pesa Verified</span>
                    </span>
                  ) : (
                    <span className="bg-amber-100 text-amber-800 font-bold px-2.5 py-0.5 rounded-full text-[11px] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>Awaiting Payment</span>
                    </span>
                  )}
                </div>

                {/* Actions: Live Refresh & Print eTIMS Receipt Button */}
                <div className="w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-200/60 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => fetchLiveTracking(selectedOrder.orderNumber)}
                    disabled={isSearchingLive}
                    className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                    title={`Last checked: ${lastLiveCheckedAt.toLocaleTimeString()}`}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isSearchingLive ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">Live Refresh</span>
                  </button>

                  <button
                    id="btn-print-order-receipt"
                    type="button"
                    onClick={() => {
                      setReceiptOrder(selectedOrder);
                      setIsReceiptOpen(true);
                    }}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs hover:shadow cursor-pointer"
                    title="Print Official KRA eTIMS Tax Invoice & Receipt"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-400" />
                    <span>Print eTIMS Receipt</span>
                  </button>
                </div>
              </div>

              {/* Pending Payment Alert Box with Retry Action */}
              {(selectedOrder.status === 'pending_payment' || selectedOrder.payment.status === 'pending') && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 font-bold text-amber-900">
                      <Smartphone className="w-4 h-4 text-amber-700" />
                      <span>Payment Pending on M-Pesa</span>
                    </div>
                    <p className="text-amber-800 text-[11px]">
                      Did you miss the prompt on {selectedOrder.customer.phoneNumber}? Click to re-send the Lipa na M-Pesa prompt.
                    </p>
                  </div>
                  {onRetryMpesa && (
                    <button
                      onClick={() => handleTriggerRetry(selectedOrder)}
                      disabled={retryingPayment}
                      className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors flex-shrink-0 disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${retryingPayment ? 'animate-spin' : ''}`} />
                      <span>{retryingPayment ? 'Sending Prompt...' : 'Resend M-Pesa STK'}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Interactive Step Timeline (Jumia-style Tracking Progress) */}
              <div>
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider mb-4 flex items-center justify-between">
                  <span>Shipment &amp; Delivery Timeline</span>
                  <span className="text-[11px] font-bold text-[#0052cc] capitalize">
                    Status: {selectedOrder.status.replace('_', ' ')}
                  </span>
                </h4>

                <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2.5 before:bottom-2.5 before:w-0.5 before:bg-gray-200">
                  {/* Step 1: Order Placed */}
                  <div className="relative">
                    <div className={`absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center text-white ring-4 ${
                      getStepStatus(selectedOrder, 0) === 'completed'
                        ? 'bg-emerald-500 ring-emerald-100'
                        : 'bg-gray-300 ring-gray-100'
                    }`}>
                      <Check className="w-3 h-3" />
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-2xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">Order Placed</span>
                        <span className="text-[10px] text-gray-500">{selectedOrder.date}</span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Order registered in Rohal e-commerce system. Reference: {selectedOrder.orderNumber}.
                      </p>
                    </div>
                  </div>

                  {/* Step 2: M-Pesa Payment Verification */}
                  <div className="relative">
                    <div className={`absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center text-white ring-4 ${
                      getStepStatus(selectedOrder, 1) === 'completed'
                        ? 'bg-emerald-500 ring-emerald-100'
                        : getStepStatus(selectedOrder, 1) === 'current'
                        ? 'bg-amber-500 ring-amber-100'
                        : 'bg-gray-300 ring-gray-100'
                    }`}>
                      {getStepStatus(selectedOrder, 1) === 'completed' ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-2xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">Lipa na M-Pesa Payment Verification</span>
                        <span className={`text-[10px] font-bold ${
                          getStepStatus(selectedOrder, 1) === 'completed'
                            ? 'text-emerald-600'
                            : 'text-amber-600'
                        }`}>
                          {getStepStatus(selectedOrder, 1) === 'completed' ? 'VERIFIED' : 'PENDING'}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {selectedOrder.payment.mpesaReceipt
                          ? `Receipt Code: ${selectedOrder.payment.mpesaReceipt}. Payment of ${formatKSh(selectedOrder.total)} settled.`
                          : 'Awaiting customer M-Pesa PIN confirmation on phone.'}
                      </p>
                    </div>
                  </div>

                  {/* Step 3: Technical Inspection & Packaging */}
                  <div className="relative">
                    <div className={`absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center text-white ring-4 ${
                      getStepStatus(selectedOrder, 2) === 'completed'
                        ? 'bg-emerald-500 ring-emerald-100'
                        : getStepStatus(selectedOrder, 2) === 'current'
                        ? 'bg-amber-500 ring-amber-100'
                        : 'bg-gray-300 ring-gray-100'
                    }`}>
                      {getStepStatus(selectedOrder, 2) === 'completed' ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Store className="w-3 h-3" />
                      )}
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-2xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">Quality Testing &amp; Packaging at Eldoret Store</span>
                        <span className={`text-[10px] font-bold ${
                          getStepStatus(selectedOrder, 2) === 'completed' ? 'text-emerald-600' : 'text-gray-400'
                        }`}>
                          {getStepStatus(selectedOrder, 2) === 'completed' ? 'COMPLETED' : 'IN HUB'}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Fulfillment Hub: Tarita Centre, 4th Floor Rm 33, Eldoret. Hardware serial numbers logged and warranty cards stamped.
                      </p>
                    </div>
                  </div>

                  {/* Step 4: Courier Dispatch & Transit */}
                  <div className="relative">
                    <div className={`absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center text-white ring-4 ${
                      getStepStatus(selectedOrder, 3) === 'completed'
                        ? 'bg-emerald-500 ring-emerald-100'
                        : getStepStatus(selectedOrder, 3) === 'current'
                        ? 'bg-sky-500 ring-sky-100'
                        : 'bg-gray-300 ring-gray-100'
                    }`}>
                      <Truck className="w-3 h-3" />
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-2xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">Courier Dispatch / In Transit</span>
                        <span className={`text-[10px] font-bold ${
                          getStepStatus(selectedOrder, 3) === 'current'
                            ? 'text-sky-600'
                            : getStepStatus(selectedOrder, 3) === 'completed'
                            ? 'text-emerald-600'
                            : 'text-gray-400'
                        }`}>
                          {getStepStatus(selectedOrder, 3) === 'current' ? 'ON ROUTE' : getStepStatus(selectedOrder, 3) === 'completed' ? 'DELIVERED' : 'QUEUED'}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Rohal express courier vehicle dispatched to destination county: {selectedOrder.customer.county}.
                      </p>
                    </div>
                  </div>

                  {/* Step 5: Arrival / Delivery */}
                  <div className="relative">
                    <div className={`absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center text-white ring-4 ${
                      getStepStatus(selectedOrder, 4) === 'completed'
                        ? 'bg-emerald-500 ring-emerald-100'
                        : 'bg-gray-300 ring-gray-100'
                    }`}>
                      <CheckCircle2 className="w-3 h-3" />
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-2xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">
                          {selectedOrder.customer.selectedPickupStation
                            ? `Ready for Collection at Ward Station`
                            : `Delivered to Doorstep`}
                        </span>
                        <span className={`text-[10px] font-bold ${
                          getStepStatus(selectedOrder, 4) === 'completed' ? 'text-emerald-600' : 'text-gray-400'
                        }`}>
                          {getStepStatus(selectedOrder, 4) === 'completed' ? 'FINAL' : 'DESTINATION'}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {selectedOrder.customer.selectedPickupStation ? (
                          <>
                            Station: <strong>{selectedOrder.customer.selectedPickupStation.name}</strong> ({selectedOrder.customer.selectedPickupStation.landmark}).
                            Hours: {selectedOrder.customer.selectedPickupStation.operatingHours}.
                          </>
                        ) : (
                          <>Address: {selectedOrder.customer.deliveryAddress}, {selectedOrder.customer.county}.</>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Special Delivery Instructions */}
                {(selectedOrder.deliveryInstructions || selectedOrder.specialInstructions || selectedOrder.customer?.deliveryInstructions || selectedOrder.customer?.notes) && (
                  <div className="mt-3 p-3 bg-blue-50/80 border border-blue-200/90 rounded-xl text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-blue-900 text-[11px]">
                      <FileText className="w-3.5 h-3.5 text-[#0052cc]" />
                      <span>Your Special Delivery Instructions:</span>
                    </div>
                    <p className="text-slate-700 italic pl-5 text-[11px] whitespace-pre-wrap">
                      "{selectedOrder.deliveryInstructions || selectedOrder.specialInstructions || selectedOrder.customer?.deliveryInstructions || selectedOrder.customer?.notes}"
                    </p>
                  </div>
                )}
              </div>

              {/* Items Purchased List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                    Purchased Hardware ({selectedOrder.items?.length || 0})
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptOrder(selectedOrder);
                      setIsReceiptOpen(true);
                    }}
                    className="text-[11px] font-bold text-blue-800 hover:text-blue-900 bg-blue-100 hover:bg-blue-200 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    title="View itemized tax invoice"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#0052cc]" />
                    <span>View &amp; Print eTIMS Invoice</span>
                  </button>
                </div>
                <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                  {(selectedOrder.items || []).map(({ product, quantity }) => (
                    <div key={product?.id || Math.random()} className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product?.images?.[0] || DEFAULT_PRODUCT_THUMB}
                          alt={product?.name || 'Product'}
                          className="w-11 h-11 object-cover rounded-lg border border-gray-100"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <p className="font-bold text-slate-800 line-clamp-1 text-xs">{product?.name || 'Item'}</p>
                          <span className="text-[11px] text-gray-500">
                            Qty: {quantity} × {formatKSh(product?.price || 0)} • {product?.warranty || 'Standard'}
                          </span>
                        </div>
                      </div>
                      <span className="font-extrabold text-slate-900 text-xs">
                        {formatKSh((product?.price || 0) * quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Direct Support Box */}
              <div className="bg-slate-100 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-slate-900">Questions about your shipment?</span>
                  <p className="text-[11px] text-gray-600">
                    Our Eldoret Dispatch Center is on standby to assist you directly.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={`tel:${STORE_CONTACT.phone1.replace(/\s+/g, '')}`}
                    className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-3.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call: {STORE_CONTACT.phone1}</span>
                  </a>
                  <a
                    href={`tel:${STORE_CONTACT.phone2.replace(/\s+/g, '')}`}
                    className="bg-white hover:bg-gray-100 text-slate-800 border border-gray-300 px-3.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <span>{STORE_CONTACT.phone2}</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-gray-400 space-y-2">
              <Package className="w-12 h-12 mx-auto text-gray-300" />
              <h3 className="font-bold text-slate-800">No Orders in Your Tracking Record</h3>
              <p className="text-xs max-w-sm mx-auto">
                Enter your order number or phone number above to track your parcel from our Eldoret warehouse.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Printable KRA eTIMS Tax Invoice & Official Order Receipt Modal */}
      {receiptOrder && (
        <OrderReceiptGenerator
          order={receiptOrder}
          isOpen={isReceiptOpen}
          onClose={() => {
            setIsReceiptOpen(false);
            setReceiptOrder(null);
          }}
          systemSettings={systemSettings}
          kraConfig={kraConfig}
        />
      )}
    </div>
  );
};
