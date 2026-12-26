import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  CheckCircle2,
  Phone,
  MapPin,
  Truck,
  CreditCard,
  ShieldCheck,
  Building,
  ArrowLeft,
  Smartphone,
  AlertCircle,
  Loader2,
  Package,
  Clock,
  Check,
  ChevronRight,
  Info,
  Copy,
  ExternalLink,
  Store,
  Navigation,
  FileText,
  Sparkles,
  Coins,
  Award,
  RefreshCw,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  QrCode,
  Camera,
} from 'lucide-react';
import { CartItem, CustomerDetails, DeliveryMethodOption, Order, StorePlugin, SystemSettings } from '../types';
import { formatKSh, generateOrderNumber, isValidMpesaReceipt, cleanMpesaReceipt } from '../utils/formatters';
import { MpesaQrCodeGenerator } from './MpesaQrCodeGenerator';
import { STORE_CONTACT } from '../data/catalog';
import { getStoredPlugins } from '../utils/pluginsApi';
import { getMpesaPluginConfig, trackCommerceEvent } from '../utils/pluginBridge';
import {
  getAvailableCounties,
  getSubcountiesForCounty,
  getWardsForSubcounty,
  getWardLocationDetails,
  PickupStation,
} from '../data/kenyaLocations';
import { calculateEarnedPoints, calculatePointsDiscount } from '../utils/loyalty';
import { calculateDynamicShipping, DynamicShippingBreakdown, UrgencyLevel } from '../utils/shippingCalculator';
import { DEFAULT_DELIVERY_METHODS } from '../data/defaultConfig';

export { DEFAULT_DELIVERY_METHODS };

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  discountAmount: number;
  promoCode: string;
  onOrderSuccess: (order: Order) => void;
  loyaltyPointsBalance?: number;
  onRedeemPoints?: (points: number) => void;
  systemSettings?: SystemSettings;
  plugins?: StorePlugin[];
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  discountAmount,
  promoCode,
  onOrderSuccess,
  loyaltyPointsBalance = 0,
  onRedeemPoints,
  systemSettings,
  plugins,
}) => {
  const [step, setStep] = useState<'details' | 'payment' | 'processing' | 'success'>('details');

  const activePlugins = plugins && plugins.length > 0 ? plugins : getStoredPlugins();
  const mpesaConfig = getMpesaPluginConfig(activePlugins);
  const relayBaseUrl = mpesaConfig.relayEndpointUrl.trim().replace(/\/+$/, '');
  const hasStkRelay = Boolean(mpesaConfig.enableStkPush && /^https?:\/\//i.test(relayBaseUrl));

  // Custom stations configured by admin
  const customStations = systemSettings?.customPickupStations;

  // Cascading Location State
  const counties = getAvailableCounties(customStations);
  const [selectedCounty, setSelectedCounty] = useState<string>('');
  const [selectedSubcounty, setSelectedSubcounty] = useState<string>('');
  const [selectedWard, setSelectedWard] = useState<string>('');

  // Subcounties for current county
  const subcounties = getSubcountiesForCounty(selectedCounty, customStations);
  // Wards for current subcounty
  const wards = getWardsForSubcounty(selectedCounty, selectedSubcounty, customStations);
  // Ward location details (pickup stations & doorstep fee)
  const wardDetails = getWardLocationDetails(selectedCounty, selectedSubcounty, selectedWard, customStations);

  // Delivery methods configured by admin
  const configuredDeliveryMethods: DeliveryMethodOption[] = (
    systemSettings?.deliveryMethods && systemSettings.deliveryMethods.length > 0
      ? systemSettings.deliveryMethods
      : DEFAULT_DELIVERY_METHODS
  ).filter((m) => m.isEnabled !== false);

  const [selectedMethodId, setSelectedMethodId] = useState<string>(() => {
    // Default to Pickup Station Hub / Locker (never Eldoret store pickup)
    const pickupMethod = configuredDeliveryMethods.find((m) => m.type === 'pickup_station');
    return pickupMethod ? pickupMethod.id : (configuredDeliveryMethods[0]?.id || 'pickup_station');
  });

  const activeMethod =
    configuredDeliveryMethods.find((m) => m.id === selectedMethodId) || configuredDeliveryMethods[0];

  const isDoorstep = activeMethod?.type === 'doorstep' || activeMethod?.type === 'express';
  const isStorePickup = activeMethod?.type === 'store_pickup';
  const isPickupStation = !isDoorstep && !isStorePickup;
  const deliveryType: 'pickup_station' | 'doorstep' = isDoorstep ? 'doorstep' : 'pickup_station';
  const [storePickupConfirmed, setStorePickupConfirmed] = useState<boolean>(false);
  const [selectedStationId, setSelectedStationId] = useState<string>('');
  const [doorstepStreetAddress, setDoorstepStreetAddress] = useState<string>('');

  // Security & Escort Level: standard vs high_security
  const [securityLevel, setSecurityLevel] = useState<'standard' | 'high_security'>('standard');
  const [showShippingBreakdown, setShowShippingBreakdown] = useState<boolean>(false);

  // Customer basic info (empty initial state; configurable by user on checkout)
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const notes = deliveryInstructions;

  // Payment method state
  const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'cod' | 'card'>('mpesa');
  const [mpesaSubMode, setMpesaSubMode] = useState<'stk' | 'qr'>(() => (hasStkRelay ? 'stk' : 'qr'));
  const [currentOrderNumber] = useState<string>(() => generateOrderNumber());
  const [showQrInProcessing, setShowQrInProcessing] = useState<boolean>(false);
  const [mpesaPhone, setMpesaPhone] = useState(phoneNumber);
  const [manualMpesaCode, setManualMpesaCode] = useState('');
  const [useManualCodeInput, setUseManualCodeInput] = useState(false);

  // M-Pesa STK Push API State
  const [stkCheckoutId, setStkCheckoutId] = useState<string>('');
  const [stkCustomerMessage, setStkCustomerMessage] = useState<string>('');
  const [stkCountdown, setStkCountdown] = useState<number>(60);
  const [stkError, setStkError] = useState<string>('');
  const [paymentFailed, setPaymentFailed] = useState<boolean>(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [isCopiedReceipt, setIsCopiedReceipt] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  // Polling ref for cleanup
  const pollTimerRef = useRef<any>(null);
  const countdownTimerRef = useRef<any>(null);

  // Reset cascading levels when county changes
  const handleCountyChange = (newCounty: string) => {
    setSelectedCounty(newCounty);
    setSelectedSubcounty('');
    setSelectedWard('');
    setSelectedStationId('');
  };

  // Reset ward and station when subcounty changes
  const handleSubcountyChange = (newSubcounty: string) => {
    setSelectedSubcounty(newSubcounty);
    setSelectedWard('');
    setSelectedStationId('');
  };

  // Reset station when ward changes
  const handleWardChange = (newWard: string) => {
    setSelectedWard(newWard);
    setSelectedStationId('');
  };

  // Keep station valid if ward changes
  useEffect(() => {
    if (selectedStationId && wardDetails?.pickupStations) {
      const exists = wardDetails.pickupStations.some((s) => s.id === selectedStationId);
      if (!exists) {
        setSelectedStationId('');
      }
    }
  }, [wardDetails, selectedStationId]);

  // Selected station object - only populated once customer explicitly selects their station
  const activeStation: PickupStation | undefined = selectedStationId
    ? wardDetails?.pickupStations?.find((s) => s.id === selectedStationId)
    : undefined;

  // Determine if the customer has completed choosing their final/last location:
  // - Store pickup: customer has confirmed in-person collection at Tarita Centre Eldoret
  // - Pickup Station: County, Subcounty, Ward, AND a specific pickup station must be chosen
  // - Doorstep Courier / Express / Custom: County, Subcounty, Ward, AND specific street address (>= 3 chars) must be entered
  const isLastLocationChosen = Boolean(
    (isStorePickup && storePickupConfirmed) ||
      (!isStorePickup &&
        selectedCounty &&
        selectedSubcounty &&
        selectedWard &&
        ((deliveryType === 'pickup_station' && selectedStationId) ||
          (deliveryType === 'doorstep' && doorstepStreetAddress.trim().length >= 3)))
  );

  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  // Map selected delivery method to urgency tier
  // Pickup stations take 3 - 5 days (economy speed) but are cheapest from 50 bob
  const methodUrgency: UrgencyLevel =
    activeMethod?.type === 'express' || activeMethod?.id === 'express_same_day'
      ? 'priority'
      : activeMethod?.type === 'pickup_station'
      ? 'standard'
      : activeMethod?.type === 'doorstep'
      ? 'express'
      : 'standard';

  // Dynamic Shipping Calculation strictly based on:
  // 1. Total Weight in kg
  // 2. Delicate electronics handling
  // 3. Urgency tier (Standard 3-5 days, Express, Priority)
  // 4. Strict Range [50 to 1500 KSh] - 50 bob near picking point
  const shippingCalculation: DynamicShippingBreakdown = calculateDynamicShipping({
    cartItems,
    county: isStorePickup ? 'Uasin Gishu (Eldoret)' : (selectedCounty || ''),
    deliveryType: deliveryType === 'pickup_station' ? 'pickup_station' : 'doorstep_courier',
    activeStation,
    urgencyLevel: methodUrgency,
    securityLevel,
    rules: systemSettings?.shippingRules,
  });

  // Final delivery fee calculated strictly from dynamic factors and clamped to [50, 1500]
  // Near picking points / in-person store collection are as cheap as 50 bob (KSh 50)
  const deliveryFee = shippingCalculation.totalDeliveryFee;

  // Loyalty Points Redemption State
  const [redeemPoints, setRedeemPoints] = useState<boolean>(false);
  const [pointsToRedeemInput, setPointsToRedeemInput] = useState<number>(0);

  // Max points redeemable: cannot exceed available balance or available subtotal
  const maxRedeemablePoints = Math.min(
    loyaltyPointsBalance || 0,
    Math.max(0, subtotal - discountAmount)
  );

  const activePointsRedeemed = redeemPoints ? Math.min(Math.max(0, pointsToRedeemInput), maxRedeemablePoints) : 0;
  const loyaltyPointsDiscount = calculatePointsDiscount(activePointsRedeemed);

  // Final total amount: delivery fee is only included once customer chooses the last location
  const totalAmount = Math.max(
    0,
    subtotal - discountAmount - loyaltyPointsDiscount + (isLastLocationChosen ? deliveryFee : 0)
  );

  // Points that will be earned on this order (1 point for every KSh 100 spent)
  const pointsToEarn = calculateEarnedPoints(totalAmount);

  // Form submit -> Move to payment step
  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLastLocationChosen) {
      return;
    }
    setMpesaPhone(phoneNumber);
    trackCommerceEvent(activePlugins, 'begin_checkout', {
      value: totalAmount,
      currency: 'KES',
      itemsCount: cartItems.length,
    });
    setStep('payment');
  };

  // Initiate M-Pesa STK Push via configured external HTTPS relay (or direct to Paybill QR)
  const startMpesaStkPush = async () => {
    if (!hasStkRelay) {
      setMpesaSubMode('qr');
      setStep('payment');
      setStkError(
        'Direct SIM STK Push requires an external HTTPS Daraja Relay URL. Complete payment instantly via Paybill QR & M-Pesa SMS receipt below.'
      );
      return;
    }

    setStep('processing');
    setStkError('');
    setStkCountdown(60);

    const orderNumber = currentOrderNumber;

    setPaymentFailed(false);
    setStkError('');

    try {
      const response = await fetch(`${relayBaseUrl}/stkpush`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: mpesaPhone,
          amount: totalAmount,
          orderNumber,
          accountReference: mpesaConfig.accountReference || orderNumber,
          transactionDesc: `Order ${orderNumber}`,
        }),
      });

      const data = await response.json();

      if (!response.ok && !data.checkoutRequestId) {
        throw new Error(data.error || 'Failed to initiate M-Pesa STK Push');
      }

      const checkoutId = data.checkoutRequestId;
      setStkCheckoutId(checkoutId);
      setStkCustomerMessage(
        data.customerMessage ||
          `STK Push sent to ${data.phone || mpesaPhone}. Check your phone to enter M-Pesa PIN.`
      );

      // Start countdown
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = setInterval(() => {
        setStkCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownTimerRef.current);
            clearInterval(pollTimerRef.current);
            setPaymentFailed(true);
            setStkError('M-Pesa authorization timed out. Safaricom did not detect PIN entry in time.');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      // Start status polling
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = setInterval(async () => {
        try {
          const queryRes = await fetch(`${relayBaseUrl}/query/${checkoutId}`);
          if (queryRes.ok) {
            const queryData = await queryRes.json();
            if (queryData.status === 'completed') {
              clearInterval(pollTimerRef.current);
              clearInterval(countdownTimerRef.current);
              finalizeOrder('mpesa', queryData.receiptNumber || undefined, checkoutId);
            } else if (queryData.status === 'failed') {
              clearInterval(pollTimerRef.current);
              clearInterval(countdownTimerRef.current);
              setPaymentFailed(true);
              setStkError(queryData.resultDesc || 'Payment was cancelled or rejected by customer on phone.');
            }
          }
        } catch {
          // Wait for next poll tick or manual SMS receipt verification
        }
      }, 1500);
    } catch (err: any) {
      setPaymentFailed(true);
      setStkError(err.message || 'Could not reach the M-Pesa relay. Switch to Scan QR or enter your SMS receipt code.');
    }
  };

  // Finalize order creation and trigger success
  const finalizeOrder = (
    method: 'mpesa' | 'cod' | 'card',
    receiptCode?: string,
    checkoutId?: string
  ) => {
    const orderNumber = currentOrderNumber;
    const finalAddress = isStorePickup
      ? `[FLAGSHIP STORE PICKUP] Rohal Technologies Eldoret, Tarita Centre 4th Floor Rm 33, Eldoret`
      : deliveryType === 'pickup_station' && activeStation
      ? `[PICKUP POINT] ${activeStation.name} - ${activeStation.landmark}, ${selectedWard}, ${selectedCounty}`
      : `[${(activeMethod?.name || 'DOORSTEP DELIVERY').toUpperCase()}] ${doorstepStreetAddress}, ${selectedWard}, ${selectedSubcounty}, ${selectedCounty}`;

    const orderCustomer: CustomerDetails = {
      fullName,
      phoneNumber,
      email,
      county: selectedCounty,
      subcounty: selectedSubcounty,
      ward: selectedWard,
      townOrCity: `${selectedSubcounty}, ${selectedCounty}`,
      deliveryAddress: finalAddress,
      deliveryType,
      selectedPickupStation:
        deliveryType === 'pickup_station' && activeStation
          ? {
              id: activeStation.id,
              name: activeStation.name,
              agency: activeStation.agency,
              landmark: activeStation.landmark,
              address: activeStation.address,
              fee: activeStation.fee,
              operatingHours: activeStation.operatingHours,
              estimatedArrival: activeStation.estimatedArrival,
            }
          : undefined,
      deliveryMethod: activeMethod?.name || (deliveryType === 'pickup_station' ? 'Pickup Station' : 'Doorstep Courier'),
      notes: deliveryInstructions.trim() || undefined,
      deliveryInstructions: deliveryInstructions.trim() || undefined,
      specialInstructions: deliveryInstructions.trim() || undefined,
    };

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      date: new Date().toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      items: [...cartItems],
      subtotal,
      discount: discountAmount,
      couponCode: promoCode || undefined,
      couponDiscount: discountAmount || undefined,
      deliveryFee,
      total: totalAmount,
      loyaltyPointsEarned: pointsToEarn,
      loyaltyPointsRedeemed: activePointsRedeemed,
      loyaltyPointsDiscount,
      customer: orderCustomer,
      deliveryInstructions: deliveryInstructions.trim() || undefined,
      specialInstructions: deliveryInstructions.trim() || undefined,
      payment: {
        method,
        mpesaPhone: method === 'mpesa' ? mpesaPhone : undefined,
        mpesaReceipt: receiptCode || undefined,
        checkoutRequestId: checkoutId,
        status: method === 'cod' ? 'pending' : 'completed',
      },
      status: 'confirmed',
      timeline: [
        {
          title: method === 'mpesa' ? 'Paid via Lipa na M-Pesa' : 'Order Placed',
          timestamp: 'Just now',
          completed: true,
          description:
            method === 'mpesa'
              ? `M-Pesa payment received (${receiptCode || 'Verified'}). Assigned to Rohal Dispatch Hub.`
              : 'Order confirmed for Cash on Delivery / Card processing.',
        },
        {
          title: 'Inventory Reserved & Inspected',
          timestamp: 'In progress',
          completed: false,
          description: 'Inspecting seals, warranty stickers, and generating electronic invoice.',
        },
        {
          title:
            deliveryType === 'pickup_station'
              ? `Ready for Collection at ${activeStation?.name || 'Pickup Station'}`
              : 'Out for Doorstep Delivery',
          timestamp:
            deliveryType === 'pickup_station'
              ? activeStation?.estimatedArrival || 'Today / Next Day'
              : wardDetails?.doorstepDelivery?.estimatedTransit || 'Same Day',
          completed: false,
          description:
            deliveryType === 'pickup_station'
              ? `You will receive an SMS when parcel arrives at ${activeStation?.landmark || 'hub'}.`
              : `Courier rider will call ${phoneNumber} upon arrival at ${doorstepStreetAddress}.`,
        },
      ],
    };

    setCompletedOrder(newOrder);
    trackCommerceEvent(activePlugins, 'purchase', {
      transaction_id: orderNumber,
      value: totalAmount,
      currency: 'KES',
      paymentMethod: method,
    });
    setStep('success');
    onOrderSuccess(newOrder);
  };

  // Clean up polling intervals
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, []);

  const [isVerifyingManualCode, setIsVerifyingManualCode] = useState(false);

  // Handle Manual M-Pesa SMS Code submission with format validation & optional external relay lookup
  const handleManualCodeSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = cleanMpesaReceipt(manualMpesaCode);
    if (!cleanCode) return;

    if (!isValidMpesaReceipt(cleanCode)) {
      setStkError(
        'Enter a valid Safaricom M-Pesa transaction code (8-12 uppercase letters/numbers, e.g. TD74829JK1).'
      );
      return;
    }

    setIsVerifyingManualCode(true);
    setStkError('');

    try {
      if (hasStkRelay) {
        const res = await fetch(`${relayBaseUrl}/verify-receipt/${cleanCode}`);
        const data = await res.json().catch(() => ({}));

        if (data && data.verified) {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
          finalizeOrder('mpesa', data.receipt || cleanCode, stkCheckoutId);
        } else {
          setStkError(
            data.message ||
              'Transaction receipt was not found on the Daraja relay. Please verify the code on your SMS.'
          );
        }
      } else {
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        finalizeOrder('mpesa', cleanCode, stkCheckoutId);
      }
    } catch {
      setStkError('Could not contact external Daraja relay. Check your internet connection and retry.');
    } finally {
      setIsVerifyingManualCode(false);
    }
  };

  const copyReceiptToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setIsCopiedReceipt(true);
    setTimeout(() => setIsCopiedReceipt(false), 2000);
  };

  if (!isOpen) return null;

  const safeCartItems = Array.isArray(cartItems) ? cartItems : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden max-h-[96vh] flex flex-col my-auto border border-gray-100">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <img src="/rohal-logo.jpg" alt="Rohal Online" className="h-7 w-auto object-contain bg-white px-1.5 py-0.5 rounded shadow-2xs" />
            <span className="text-gray-600">|</span>
            <h2 className="text-sm font-bold text-gray-200 flex items-center gap-2">
              <span>
                {step === 'success' ? 'Order Confirmed!' : 'Easy Kenya Checkout & Pickup'}
              </span>
              <span className="text-[10px] font-semibold bg-emerald-900/80 text-emerald-300 border border-emerald-700/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Smartphone className="w-2.5 h-2.5 text-emerald-400" />
                <span>M-Pesa API</span>
              </span>
            </h2>
          </div>
          {step !== 'processing' && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {/* ==================================================== */}
          {/* STEP 1: Cascading Kenya Location & Contact Details */}
          {/* ==================================================== */}
          {step === 'details' && (
            <form onSubmit={handleDetailsSubmit} className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <div>
                  <span className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#0052cc]" />
                    <span>1. Location, Sub-county & Pickup Area</span>
                  </span>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Select your County, Subcounty, and Ward to view exact nearby collection points or doorstep courier rates.
                  </p>
                </div>
                <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                  Step 1 of 2
                </span>
              </div>

              {/* Customer Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. David Kibet"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 focus:outline-none text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    M-Pesa Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      setMpesaPhone(e.target.value);
                    }}
                    placeholder="07XX XXX XXX or 01XX..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 focus:outline-none text-xs font-mono font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 focus:outline-none text-xs"
                  />
                </div>
              </div>

              {/* CASCADING KENYAN LOCATION SELECTOR (County -> Subcounty -> Ward) */}
              <div className="bg-blue-50/40 border border-blue-200/80 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center gap-1.5 text-slate-800 font-bold text-xs">
                  <Navigation className="w-3.5 h-3.5 text-[#0052cc]" />
                  <span>Choose Location (County &gt; Subcounty &gt; Ward)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Level 1: County */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                      1. County *
                    </label>
                    <select
                      value={selectedCounty}
                      onChange={(e) => handleCountyChange(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#0052cc] focus:outline-none text-xs bg-white font-medium shadow-xs"
                    >
                      <option value="">-- Select County (47 Counties) --</option>
                      {counties.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Level 2: Subcounty */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                      2. Sub-county *
                    </label>
                    <select
                      value={selectedSubcounty}
                      onChange={(e) => handleSubcountyChange(e.target.value)}
                      disabled={!selectedCounty}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#0052cc] focus:outline-none text-xs bg-white font-medium shadow-xs disabled:bg-gray-100 disabled:text-gray-400"
                    >
                      <option value="">
                        {!selectedCounty ? '-- First Select County --' : '-- Select Sub-county --'}
                      </option>
                      {subcounties.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Level 3: Ward */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1 text-[11px]">
                      3. Ward / Neighborhood *
                    </label>
                    <select
                      value={selectedWard}
                      onChange={(e) => handleWardChange(e.target.value)}
                      disabled={!selectedSubcounty}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#0052cc] focus:outline-none text-xs bg-white font-medium shadow-xs disabled:bg-gray-100 disabled:text-gray-400"
                    >
                      <option value="">
                        {!selectedSubcounty ? '-- First Select Sub-county --' : '-- Select Ward / Area --'}
                      </option>
                      {wards.map((ward) => (
                        <option key={ward} value={ward}>
                          {ward}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Location Breadcrumb */}
                <div className="text-[11px] text-slate-600 bg-white/80 px-3 py-1.5 rounded-lg border border-blue-200/60 flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-slate-800">Delivery Zone:</span>
                  {!selectedCounty ? (
                    <span className="text-gray-400 italic">Select County, Sub-county, and Ward to begin</span>
                  ) : (
                    <>
                      <span className="text-[#0052cc] font-bold">{selectedCounty}</span>
                      {selectedSubcounty ? (
                        <>
                          <span>&gt;</span>
                          <span className="font-bold text-slate-800">{selectedSubcounty}</span>
                          {selectedWard ? (
                            <>
                              <span>&gt;</span>
                              <span className="font-bold text-slate-900 bg-amber-100/70 px-1.5 py-0.5 rounded">
                                {selectedWard}
                              </span>
                            </>
                          ) : (
                            <span className="text-gray-400 italic">&gt; Select Ward</span>
                          )}
                        </>
                      ) : (
                        <span className="text-gray-400 italic">&gt; Select Sub-county</span>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* DYNAMIC DELIVERY METHODS (DROPDOWN SELECTOR) */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="checkout-delivery-method-select" className="block text-slate-900 font-bold text-xs">
                    Select Delivery / Collection Method:
                  </label>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    {configuredDeliveryMethods.length} Methods Configured by Admin
                  </span>
                </div>

                {/* Delivery Method Dropdown */}
                <div className="relative">
                  <select
                    id="checkout-delivery-method-select"
                    value={selectedMethodId}
                    onChange={(e) => {
                      setSelectedMethodId(e.target.value);
                      if (e.target.value !== 'eldoret_store_pickup') {
                        setStorePickupConfirmed(false);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 border-2 border-slate-300 rounded-xl focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 focus:outline-none text-xs bg-white text-slate-900 font-bold shadow-xs cursor-pointer"
                  >
                    {configuredDeliveryMethods.map((method) => (
                      <option key={method.id} value={method.id}>
                        {method.name} ({method.estimatedDays})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Active Selected Method Card */}
                {activeMethod && (
                  <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-xl flex items-start justify-between gap-3 shadow-xs">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="p-2 rounded-lg bg-[#0052cc] text-white flex-shrink-0 mt-0.5">
                        {activeMethod.type === 'store_pickup' ? (
                          <Store className="w-4 h-4" />
                        ) : activeMethod.type === 'pickup_station' ? (
                          <MapPin className="w-4 h-4" />
                        ) : (
                          <Truck className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-slate-900 text-xs">
                            {activeMethod.name}
                          </span>
                          {activeMethod.badge && (
                            <span className="text-[9px] font-black bg-blue-100 text-blue-900 px-1.5 py-0.2 rounded border border-blue-200">
                              {activeMethod.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          {activeMethod.description}
                        </p>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                          <span className="flex items-center gap-1 font-semibold text-slate-700">
                            <Clock className="w-3 h-3 text-gray-400" />
                            <span>Estimated Transit: {activeMethod.estimatedDays}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className="text-[10px] text-gray-500 block mb-0.5 font-medium">Delivery Fee:</span>
                      {!isLastLocationChosen ? (
                        <span className="text-[10px] text-blue-900 bg-blue-100 font-bold px-2 py-0.5 rounded-full border border-blue-200 inline-block">
                          Select location to reveal
                        </span>
                      ) : (
                        <span className="text-sm font-black text-[#0052cc] font-mono">
                          {formatKSh(deliveryFee)}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* STORE IN-PERSON PICKUP CARD */}
              {isStorePickup && (
                <div className="p-3.5 bg-blue-50/60 border border-blue-300 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs">
                      <Store className="w-4 h-4 text-[#0052cc]" />
                      <span>In-Person Store Pickup at Rohal Technologies Eldoret</span>
                    </div>
                    {isLastLocationChosen ? (
                      <span className="text-xs font-black text-slate-900 bg-blue-100 px-2.5 py-0.5 rounded border border-blue-200">
                        Handling Fee: {formatKSh(deliveryFee)}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded-full border border-blue-200">
                        Hidden until branch confirmed
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-800 leading-relaxed">
                    <strong>Pickup Hub:</strong> Tarita Centre, 4th Floor Rm 33, Eldoret, Kenya. Open Monday – Saturday: 8:00 AM – 6:30 PM.
                  </p>

                  {!storePickupConfirmed ? (
                    <button
                      type="button"
                      onClick={() => setStorePickupConfirmed(true)}
                      className="w-full py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm Tarita Centre Eldoret Branch (Reveal 50 Bob Fee)</span>
                    </button>
                  ) : (
                    <div className="text-[10px] text-emerald-800 bg-emerald-50/90 p-2 rounded border border-emerald-200 flex items-center justify-between flex-wrap gap-1">
                      <span className="flex items-center gap-1 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Tarita Centre Eldoret branch confirmed • Ready in 1 - 2 Days</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setStorePickupConfirmed(false)}
                        className="text-[10px] text-slate-600 underline font-semibold hover:text-slate-900 cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                  )}

                  <div className="text-[10px] text-amber-900 bg-white/80 p-2 rounded border border-amber-200 flex items-center justify-between flex-wrap gap-1">
                    <span>
                      Package Weight: <strong>{shippingCalculation.totalWeightKg} kg</strong>
                      {shippingCalculation.isDelicate && ' • Delicate Electronics Handled'}
                    </span>
                    <span className="font-semibold text-slate-700">
                      On-site hardware unboxing and testing included.
                    </span>
                  </div>
                </div>
              )}

                {/* PICKUP STATIONS DROPDOWN SELECTOR FOR THIS WARD */}
                {deliveryType === 'pickup_station' && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="checkout-pickup-station-select" className="block text-slate-800 font-bold text-xs">
                        Select Pickup Station / Locker in {selectedWard || 'Selected Ward'}:
                      </label>
                      <span className="text-[11px] text-emerald-700 font-semibold">
                        {selectedStationId ? 'Pickup station chosen' : 'Select from dropdown'}
                      </span>
                    </div>

                    {!selectedWard ? (
                      <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-amber-900 text-center text-xs">
                        {!selectedCounty
                          ? 'Please select your County above to view pickup points (available in every county, town, and ward from 50 bob).'
                          : !selectedSubcounty
                          ? 'Please select your Sub-county / Town above.'
                          : 'Please select your Ward / Area above to reveal your local pickup lockers.'}
                      </div>
                    ) : wardDetails?.pickupStations && wardDetails.pickupStations.length > 0 ? (
                      <div className="space-y-2.5">
                        <div className="relative">
                          <select
                            id="checkout-pickup-station-select"
                            value={selectedStationId}
                            onChange={(e) => setSelectedStationId(e.target.value)}
                            className="w-full px-3.5 py-2.5 border-2 border-slate-300 rounded-xl focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 focus:outline-none text-xs bg-white text-slate-900 font-bold shadow-xs cursor-pointer"
                          >
                            <option value="">
                              -- Select Pickup Station / Locker ({wardDetails.pickupStations.length} available) --
                            </option>
                            {wardDetails.pickupStations.map((station) => (
                              <option key={station.id} value={station.id}>
                                {station.name} — {station.agency} ({station.landmark})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Selected Pickup Station Details Card */}
                        {activeStation ? (
                          <div className="p-3.5 bg-emerald-50/90 border border-emerald-300 rounded-xl text-xs space-y-2 animate-in fade-in shadow-xs">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-extrabold text-emerald-950 text-xs">
                                    {activeStation.name}
                                  </span>
                                  {activeStation.badge && (
                                    <span className="text-[9px] font-black bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded border border-emerald-300">
                                      {activeStation.badge}
                                    </span>
                                  )}
                                  <span className="text-[10px] text-gray-600 bg-white px-1.5 py-0.2 rounded border border-gray-200 font-medium">
                                    {activeStation.agency}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-700 mt-1">
                                  <strong>Landmark:</strong> {activeStation.landmark}
                                </p>
                                <p className="text-[10px] text-gray-500">{activeStation.address}</p>

                                <div className="flex items-center gap-3 mt-1.5 text-[10px] text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-gray-400" />
                                    <span>{activeStation.operatingHours}</span>
                                  </span>
                                  <span>|</span>
                                  <span className="text-emerald-800 font-bold">
                                    Transit: Takes 3 - 5 Days • Economy 50 Bob
                                  </span>
                                </div>
                              </div>

                              <div className="text-right flex-shrink-0">
                                <span className="font-black text-sm text-slate-900 block font-mono">
                                  {formatKSh(deliveryFee)}
                                </span>
                                <span className="text-[9px] text-emerald-800 font-bold bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200">
                                  Selected Pickup Hub
                                </span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Select your preferred pickup point from the dropdown above to reveal the 50 bob fee.</span>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}

                {/* DOORSTEP DELIVERY ADDRESS FOR THIS WARD */}
                {!isStorePickup && deliveryType === 'doorstep' && (
                  <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs text-sky-800 font-bold bg-sky-50 p-2 rounded-lg border border-sky-200">
                      <Truck className="w-4 h-4 text-sky-600" />
                      <span>Doorstep Courier Delivery Active (Rider delivers to your home or office address)</span>
                    </div>

                    {!selectedWard ? (
                      <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-amber-900 text-center text-xs">
                        {!selectedCounty
                          ? 'Please choose your County above first to set up doorstep courier delivery.'
                          : !selectedSubcounty
                          ? 'Please choose your Sub-county / Town above.'
                          : 'Please choose your Ward / Neighborhood above to enter your street address.'}
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">
                            {activeMethod?.name || 'Doorstep Delivery'} Address in {selectedWard}:
                          </span>
                          <span className="font-black text-slate-900">
                            {doorstepStreetAddress.trim().length >= 3 ? (
                              <span className="text-slate-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-black">
                                Courier Fee: {formatKSh(deliveryFee)}
                              </span>
                            ) : (
                              <span className="text-[10px] text-amber-800 bg-amber-100 px-2 py-0.5 rounded font-bold border border-amber-200">
                                Enter street address to reveal fee
                              </span>
                            )}
                          </span>
                        </div>

                        <div>
                          <input
                            type="text"
                            required
                            value={doorstepStreetAddress}
                            onChange={(e) => setDoorstepStreetAddress(e.target.value)}
                            placeholder="Street Name, Estate Name, Building/House Number..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#0052cc] focus:outline-none text-xs bg-white"
                          />
                        </div>
                      </>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-gray-600 pt-1">
                      <span className="flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-sky-600" />
                        <span>
                          Estimated Transit:{' '}
                          <strong className="text-slate-800">
                            {wardDetails?.doorstepDelivery?.estimatedTransit || 'Same Day (2-4 hours)'}
                          </strong>
                        </span>
                      </span>
                      <span className="text-[10px] text-emerald-700 font-semibold">Live Courier Dispatch</span>
                    </div>
                  </div>
                )}

                {/* PACKAGE SECURITY & HANDLING LEVEL SELECTOR */}
                <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                      <span>Transit Protection &amp; Security Level</span>
                    </span>
                    <span className="text-[10px] text-gray-400">Admin-enforced security protocols</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <label
                      className={`p-2.5 rounded-lg border cursor-pointer transition-all flex items-start gap-2 ${
                        securityLevel === 'standard'
                          ? 'border-[#0052cc] bg-blue-50/50'
                          : 'border-gray-200 bg-white hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="securityLevel"
                        value="standard"
                        checked={securityLevel === 'standard'}
                        onChange={() => setSecurityLevel('standard')}
                        className="mt-0.5 accent-[#0052cc]"
                      />
                      <div>
                        <div className="font-bold text-slate-900">Standard Courier (Free)</div>
                        <div className="text-[10px] text-gray-500">Certified courier transit with tracking code</div>
                      </div>
                    </label>

                    <label
                      className={`p-2.5 rounded-lg border cursor-pointer transition-all flex items-start gap-2 ${
                        securityLevel === 'high_security'
                          ? 'border-[#0052cc] bg-blue-50/50'
                          : 'border-gray-200 bg-white hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="securityLevel"
                        value="high_security"
                        checked={securityLevel === 'high_security'}
                        onChange={() => setSecurityLevel('high_security')}
                        className="mt-0.5 accent-[#0052cc]"
                      />
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1">
                          <span>High-Security Escort</span>
                          <span className="text-amber-800 font-bold bg-amber-100 px-1 rounded text-[9px]">
                            +{formatKSh(systemSettings?.shippingRules?.highSecurityEscortFee || 1500)}
                          </span>
                        </div>
                        <div className="text-[10px] text-gray-500">Tamper-evident barcode seal + armored courier &amp; OTP</div>
                      </div>
                    </label>
                  </div>
                </div>

                {/* DYNAMIC SHIPPING FEE BREAKDOWN WIDGET */}
                <div className="mt-3 bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                  <div
                    onClick={() => {
                      if (isLastLocationChosen) {
                        setShowShippingBreakdown(!showShippingBreakdown);
                      }
                    }}
                    className={`flex items-center justify-between text-xs ${
                      isLastLocationChosen ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5 flex-wrap">
                      <Truck className="w-3.5 h-3.5 text-sky-600" />
                      <span>Shipping Fee:</span>
                      {isLastLocationChosen ? (
                        <strong className="text-slate-900 font-black">
                          {formatKSh(deliveryFee)}
                        </strong>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                          Hidden until location chosen
                        </span>
                      )}
                    </span>

                    {isLastLocationChosen ? (
                      <span className="text-[11px] text-sky-700 font-semibold flex items-center gap-1">
                        <span>{showShippingBreakdown ? 'Hide Breakdown' : 'View Formula Breakdown'}</span>
                        {showShippingBreakdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-500 font-medium">
                        {deliveryType === 'pickup_station' ? 'Choose pickup station above' : 'Enter street address above'}
                      </span>
                    )}
                  </div>

                  {isLastLocationChosen && showShippingBreakdown && (
                    <div className="pt-2 border-t border-gray-100 text-[11px] space-y-1 text-gray-600">
                      <div className="flex justify-between">
                        <span>Route Base ({shippingCalculation.distanceZoneLabel}):</span>
                        <span className="font-semibold">{formatKSh(shippingCalculation.baseFee)}</span>
                      </div>
                      {shippingCalculation.isNearPickingPoint && deliveryType === 'pickup_station' && (
                        <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                          <span>Jumia-Style Near Picking Point Rate:</span>
                          <span>50 Bob Applied (3 - 5 Days Transit)</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Weight Surcharge ({shippingCalculation.totalWeightKg} kg):</span>
                        <span className="font-semibold">+{formatKSh(shippingCalculation.weightFee)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>
                          Delicate / Fragile Handling
                          {shippingCalculation.isDelicate ? ` (${shippingCalculation.delicateItemsCount} fragile items)` : ' (Standard)'}:
                        </span>
                        <span className="font-semibold">
                          {shippingCalculation.delicateFee > 0 ? `+${formatKSh(shippingCalculation.delicateFee)}` : 'KSh 0'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Urgency Tier ({shippingCalculation.urgencyLabel}):</span>
                        <span className="font-semibold">
                          {shippingCalculation.urgencyFee > 0 ? `+${formatKSh(shippingCalculation.urgencyFee)}` : 'KSh 0'}
                        </span>
                      </div>
                      {shippingCalculation.securityFee > 0 && (
                        <div className="flex justify-between text-amber-700">
                          <span>High-Security Armored Escort:</span>
                          <span className="font-semibold">+{formatKSh(shippingCalculation.securityFee)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-[10px] text-slate-500 italic pt-1 border-t border-dashed">
                        <span>Enforced Range Policy:</span>
                        <span>KSh {shippingCalculation.minFee} to KSh {shippingCalculation.maxFee} (As cheap as 50 bob near pickup points)</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t font-black text-slate-900 text-xs">
                        <span>Total Delivery Fee:</span>
                        <span className="text-amber-600 font-black">{formatKSh(deliveryFee)}</span>
                      </div>
                    </div>
                  )}
                </div>

              {/* Special Delivery Instructions Text Area Field */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="checkout-delivery-instructions"
                    className="flex items-center gap-1.5 text-slate-900 font-bold text-xs"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#0052cc]" />
                    <span>Special Delivery Instructions</span>
                    <span className="text-[10px] font-normal text-slate-500">(Optional)</span>
                  </label>
                  <span className="text-[10px] text-gray-500 font-mono">
                    {deliveryInstructions.length}/300 chars
                  </span>
                </div>

                <p className="text-[11px] text-gray-500 leading-tight">
                  Provide specific delivery directions, building floor/door, gate code, recipient contact, or preferred delivery timing for our courier dispatch team.
                </p>

                <textarea
                  id="checkout-delivery-instructions"
                  rows={3}
                  maxLength={300}
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="e.g. Please call before arrival. Gate code is #402. Leave parcel with security at Gate B or reception on 2nd floor..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#0052cc] focus:ring-1 focus:ring-blue-300 focus:outline-none text-xs bg-white text-slate-800 placeholder:text-gray-400 resize-y min-h-[68px]"
                />

                {/* Quick Suggestion Chips */}
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="text-[10px] text-gray-500 font-semibold">Quick add:</span>
                  {[
                    'Call on arrival',
                    'Leave with gate security',
                    'Deliver to office reception',
                    'Fragile electronics - handle with care',
                    'Ring doorbell upon arrival',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        if (!deliveryInstructions.includes(chip)) {
                          const separator = deliveryInstructions.trim() ? '. ' : '';
                          setDeliveryInstructions((prev) => `${prev.trim()}${separator}${chip}`);
                        }
                      }}
                      className="text-[10px] bg-white hover:bg-amber-100 hover:text-amber-900 text-slate-700 px-2 py-0.5 rounded-md border border-gray-200 transition-colors cursor-pointer font-medium"
                    >
                      + {chip}
                    </button>
                  ))}
                  {deliveryInstructions && (
                    <button
                      type="button"
                      onClick={() => setDeliveryInstructions('')}
                      className="text-[10px] text-rose-600 hover:underline ml-auto font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Location completion guidance banner if not chosen yet */}
              {!isLastLocationChosen && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-[11px] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {!selectedCounty
                      ? 'Please select your delivery County above to reveal available options.'
                      : !selectedSubcounty
                      ? 'Please select your Sub-county above.'
                      : !selectedWard
                      ? 'Please select your Ward above.'
                      : deliveryType === 'pickup_station' && !selectedStationId
                      ? 'Please click and choose your preferred Pickup Station above to reveal delivery fee and proceed.'
                      : 'Please enter your street address above (min 3 characters) to reveal delivery fee and proceed.'}
                  </span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-3 flex justify-between items-center border-t border-gray-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-gray-600 hover:text-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isLastLocationChosen}
                  className={`px-6 py-2.5 rounded-lg font-bold text-xs shadow-md transition-all flex items-center gap-1.5 ${
                    isLastLocationChosen
                      ? 'bg-[#0052cc] hover:bg-[#0747a6] text-white cursor-pointer'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                  }`}
                >
                  <span>{isLastLocationChosen ? 'Continue to Lipa na M-Pesa' : 'Choose Final Location to Proceed'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* ==================================================== */}
          {/* STEP 2: Payment Selection with Safaricom Daraja M-Pesa */}
          {/* ==================================================== */}
          {step === 'payment' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <button
                  onClick={() => setStep('details')}
                  className="text-gray-500 hover:text-slate-800 flex items-center gap-1 font-semibold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to location details</span>
                </button>
                <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                  Step 2 of 2
                </span>
              </div>

              {/* Summary of Selected Location */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-slate-800 pb-1.5 border-b border-slate-200/80">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0052cc]" />
                    <span>Destination</span>
                  </span>
                  <span className="text-[11px] font-normal text-gray-500">
                    {isStorePickup
                      ? 'In-Person Store Pickup'
                      : activeMethod?.name || (deliveryType === 'pickup_station' ? 'Pickup Locker / Station' : 'Doorstep Rider')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-700">
                  <strong>
                    {isStorePickup
                      ? 'Tarita Centre 4th Floor Rm 33, Eldoret Flagship Store'
                      : deliveryType === 'pickup_station'
                      ? activeStation?.name || 'Selected Pickup Point'
                      : doorstepStreetAddress}
                  </strong>{' '}
                  ({selectedWard}, {selectedSubcounty}, {selectedCounty})
                </p>
                <div className="flex justify-between text-[11px] text-gray-500 pt-1">
                  <span>Customer: {fullName} ({phoneNumber})</span>
                  <span className="font-semibold text-slate-700">
                    Delivery: {isLastLocationChosen ? formatKSh(deliveryFee) : 'Hidden until location chosen'}
                  </span>
                </div>
              </div>

              {/* Rohal Loyalty Points System: Earn & Redeem */}
              <div
                id="checkout-loyalty-rewards-panel"
                className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-300/90 rounded-xl p-3.5 space-y-2.5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold shadow-xs">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-slate-900 text-xs">Rohal Loyalty Points</span>
                        <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.2 rounded">
                          1 pt = KSh 1 Off
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-900">
                        Available Balance:{' '}
                        <strong className="text-amber-950 font-black">{loyaltyPointsBalance} points</strong>{' '}
                        ({formatKSh(loyaltyPointsBalance)} discount value)
                      </p>
                    </div>
                  </div>
                </div>

                {loyaltyPointsBalance > 0 ? (
                  <div className="space-y-2 pt-1.5 border-t border-amber-200/80">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        id="checkout-redeem-points-toggle"
                        checked={redeemPoints}
                        onChange={(e) => {
                          const willRedeem = e.target.checked;
                          setRedeemPoints(willRedeem);
                          if (willRedeem && pointsToRedeemInput === 0) {
                            setPointsToRedeemInput(maxRedeemablePoints);
                          }
                        }}
                        className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 accent-amber-600 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-slate-900">
                        Redeem points for an instant discount on this order
                      </span>
                    </label>

                    {redeemPoints && (
                      <div className="pl-6 space-y-2 animate-in fade-in duration-150">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            id="checkout-points-input"
                            min={1}
                            max={maxRedeemablePoints}
                            value={pointsToRedeemInput || ''}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (isNaN(val)) {
                                setPointsToRedeemInput(0);
                              } else {
                                setPointsToRedeemInput(Math.min(Math.max(0, val), maxRedeemablePoints));
                              }
                            }}
                            placeholder="Enter points"
                            className="w-28 px-2.5 py-1.5 border border-amber-300 rounded-lg text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                          />
                          <span className="text-xs text-amber-950 font-semibold">
                            points ={' '}
                            <span className="text-emerald-700 font-black">
                              -{formatKSh(loyaltyPointsDiscount)}
                            </span>{' '}
                            discount
                          </span>
                        </div>

                        {/* Quick Presets */}
                        <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                          <span className="text-gray-500 font-semibold">Presets:</span>
                          {maxRedeemablePoints >= 50 && (
                            <button
                              type="button"
                              onClick={() => setPointsToRedeemInput(Math.min(50, maxRedeemablePoints))}
                              className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold transition-colors"
                            >
                              50 pts (-KSh 50)
                            </button>
                          )}
                          {maxRedeemablePoints >= 100 && (
                            <button
                              type="button"
                              onClick={() => setPointsToRedeemInput(Math.min(100, maxRedeemablePoints))}
                              className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold transition-colors"
                            >
                              100 pts (-KSh 100)
                            </button>
                          )}
                          {maxRedeemablePoints >= 250 && (
                            <button
                              type="button"
                              onClick={() => setPointsToRedeemInput(Math.min(250, maxRedeemablePoints))}
                              className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold transition-colors"
                            >
                              250 pts (-KSh 250)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPointsToRedeemInput(maxRedeemablePoints)}
                            className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold transition-colors"
                          >
                            Max ({maxRedeemablePoints} pts)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="pt-1.5 border-t border-amber-200/80 text-[11px] text-amber-800">
                    No points available yet. You'll earn points automatically with this order!
                  </div>
                )}

                {/* Earning notice */}
                <div className="pt-1.5 border-t border-amber-200/60 flex items-center justify-between text-[11px] text-amber-900">
                  <span className="flex items-center gap-1 font-medium">
                    <Coins className="w-3.5 h-3.5 text-amber-600" />
                    <span>Points you'll earn with this purchase:</span>
                  </span>
                  <span className="font-extrabold text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded">
                    +{pointsToEarn} points ({formatKSh(pointsToEarn)} future discount)
                  </span>
                </div>
              </div>

              {/* Total Summary */}
              <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 space-y-1">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal ({safeCartItems.length} items):</span>
                  <span>{formatKSh(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Voucher Discount ({promoCode}):</span>
                    <span>-{formatKSh(discountAmount)}</span>
                  </div>
                )}
                {activePointsRedeemed > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>Loyalty Points Redeemed ({activePointsRedeemed} pts):</span>
                    </span>
                    <span>-{formatKSh(loyaltyPointsDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Delivery ({activeMethod?.name || 'Shipping'}):</span>
                  <span className="font-semibold text-slate-800">
                    {isLastLocationChosen ? formatKSh(deliveryFee) : 'Hidden until location chosen'}
                  </span>
                </div>
                <div className="flex justify-between font-black text-sm text-slate-900 pt-1.5 border-t border-amber-200">
                  <div>
                    <span>Total Amount Due:</span>
                    {!isLastLocationChosen && (
                      <span className="text-[10px] text-gray-500 font-normal block">
                        (shipping added once final location selected)
                      </span>
                    )}
                  </div>
                  <span className="text-[#0052cc] text-base">{formatKSh(totalAmount)}</span>
                </div>
              </div>

              {/* Payment Methods */}
              <div className="space-y-2">
                <label className="block text-slate-900 font-bold">Select Payment Option</label>

                {/* OPTION 1: Lipa na M-Pesa Online STK Push */}
                <div
                  className={`p-3.5 rounded-xl border transition-all ${
                    paymentMethod === 'mpesa'
                      ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-300 shadow-xs'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'mpesa'}
                      onChange={() => setPaymentMethod('mpesa')}
                      className="mt-1 accent-emerald-600"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded bg-emerald-600 text-white flex items-center justify-center font-black text-[10px]">
                            M
                          </div>
                          <span className="font-extrabold text-slate-900 text-xs sm:text-sm">
                            Lipa na M-Pesa Online (Direct STK Push)
                          </span>
                        </div>
                        <span className="bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full">
                          FASTEST &amp; RECOMMENDED
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 mt-1">
                        A secure Safaricom prompt will pop up on your phone screen. Just enter your 4-digit M-Pesa secret PIN to pay.
                      </p>
                    </div>
                  </label>

                  {paymentMethod === 'mpesa' && (
                    <div className="mt-3 pt-3 border-t border-emerald-200/80 space-y-3.5">
                      {/* Sub-mode Switcher: STK Push vs Quick Scan to Pay QR Code */}
                      <div className="flex items-center gap-1.5 p-1 bg-emerald-100/70 rounded-xl border border-emerald-200">
                        <button
                          type="button"
                          id="checkout-mpesa-tab-stk"
                          onClick={() => setMpesaSubMode('stk')}
                          className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            mpesaSubMode === 'stk'
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : 'text-emerald-900 hover:bg-emerald-200/50'
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>Direct STK Push (Phone Prompt)</span>
                        </button>
                        <button
                          type="button"
                          id="checkout-mpesa-tab-qr"
                          onClick={() => setMpesaSubMode('qr')}
                          className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            mpesaSubMode === 'qr'
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : 'text-emerald-900 hover:bg-emerald-200/50'
                          }`}
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Quick Scan to Pay (QR Code)</span>
                        </button>
                      </div>

                      {/* MODE 1: Quick Scan to Pay QR Code Generator */}
                      {mpesaSubMode === 'qr' ? (
                        <MpesaQrCodeGenerator
                          orderNumber={currentOrderNumber}
                          amount={totalAmount}
                          customerPhone={mpesaPhone || phoneNumber}
                          accountReference={currentOrderNumber}
                          onPaymentVerified={(receiptCode) => {
                            finalizeOrder('mpesa', receiptCode);
                          }}
                          onSwitchToStkPush={hasStkRelay ? () => setMpesaSubMode('stk') : undefined}
                          systemSettings={systemSettings}
                          mpesaConfig={mpesaConfig}
                        />
                      ) : (
                        /* MODE 2: Lipa na M-Pesa Direct STK Push */
                        <div className="space-y-2.5">
                          {!hasStkRelay && (
                            <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg text-[11px] text-amber-900 flex items-center justify-between gap-2">
                              <span>
                                Direct STK push requires an external HTTPS Daraja Relay URL in Admin M-Pesa Settings. Use Paybill QR for instant checkout.
                              </span>
                              <button
                                type="button"
                                onClick={() => setMpesaSubMode('qr')}
                                className="px-2.5 py-1 bg-emerald-700 text-white rounded font-bold whitespace-nowrap cursor-pointer"
                              >
                                Open Paybill QR
                              </button>
                            </div>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-slate-700 font-bold mb-1">
                                Safaricom Phone Number for PIN Prompt:
                              </label>
                              <div className="flex items-center rounded-lg border border-emerald-300 bg-white px-3 py-1.5 focus-within:ring-2 focus-within:ring-emerald-300">
                                <span className="text-gray-400 font-mono text-xs mr-1">+254</span>
                                <input
                                  type="tel"
                                  value={mpesaPhone}
                                  onChange={(e) => setMpesaPhone(e.target.value)}
                                  placeholder="791972139"
                                  className="w-full text-xs font-mono font-bold text-slate-900 focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="bg-white/80 p-2 rounded-lg border border-emerald-200 text-[11px] flex flex-col justify-center">
                              <span className="text-gray-500">Payment Channel:</span>
                              <span className="font-bold text-emerald-800">
                                {hasStkRelay
                                  ? 'Lipa na M-Pesa External Relay STK'
                                  : `Paybill ${mpesaConfig.shortcode} QR & SMS Receipt`}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* OPTION 2: Cash / M-Pesa on Delivery */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    paymentMethod === 'cod'
                      ? 'border-[#0052cc] bg-blue-50/40 ring-1 ring-blue-300'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-0.5 accent-[#0052cc]"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-slate-800">
                      Pay on Delivery / Pay on Collection at Pickup Point
                    </span>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Inspect equipment first, then complete payment via M-Pesa or Cash upon receipt.
                    </p>
                  </div>
                </label>

                {/* OPTION 3: Debit/Credit Card */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    paymentMethod === 'card'
                      ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-300'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    className="mt-0.5 accent-indigo-600"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-slate-800">Credit / Debit Card (Visa / Mastercard)</span>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Protected with 3D-Secure 256-bit bank encryption.
                    </p>
                  </div>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex justify-between items-center border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="px-4 py-2 text-gray-600 hover:text-slate-800 font-semibold cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (paymentMethod === 'mpesa') {
                      if (mpesaSubMode === 'stk') {
                        startMpesaStkPush();
                      } else {
                        const qrEl = document.getElementById('mpesa-qr-generator');
                        if (qrEl) {
                          qrEl.scrollIntoView({ behavior: 'smooth' });
                        }
                      }
                    } else {
                      finalizeOrder(paymentMethod);
                    }
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-lg font-black text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  {paymentMethod === 'mpesa' ? (
                    mpesaSubMode === 'qr' ? (
                      <>
                        <QrCode className="w-4 h-4" />
                        <span>Confirm via QR / SMS Code ({formatKSh(totalAmount)})</span>
                      </>
                    ) : (
                      <>
                        <Smartphone className="w-4 h-4" />
                        <span>Send Lipa na M-Pesa STK Push ({formatKSh(totalAmount)})</span>
                      </>
                    )
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Confirm Order ({formatKSh(totalAmount)})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* STEP 3: Active Lipa na M-Pesa STK Push Polling & Failure State */}
          {/* ==================================================== */}
          {step === 'processing' && (
            <div className="py-6 flex flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto animate-in fade-in duration-200">
              {paymentFailed ? (
                /* PAYMENT UNSUCCESSFUL STATE */
                <div className="w-full space-y-4">
                  <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
                    <AlertCircle className="w-10 h-10" />
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-rose-900">
                      Payment Unsuccessful
                    </h3>
                    <p className="text-xs text-rose-700 mt-1 max-w-sm mx-auto">
                      {stkError || 'The M-Pesa transaction was not completed. Your PIN was either cancelled, timed out, or rejected by Safaricom.'}
                    </p>
                  </div>

                  {/* Safaricom Manual Link Box if they actually paid */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-left space-y-2">
                    <span className="font-bold text-slate-800 text-xs block">
                      Did money deduct from your M-Pesa balance?
                    </span>
                    <p className="text-[11px] text-gray-500">
                      If you completed payment and received a Safaricom SMS, enter the 10-character M-Pesa code below to confirm your order immediately:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={manualMpesaCode}
                        onChange={(e) => setManualMpesaCode(e.target.value.toUpperCase())}
                        placeholder="e.g. TD74829JK1"
                        maxLength={12}
                        className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-mono uppercase bg-white"
                      />
                      <button
                        type="button"
                        disabled={!manualMpesaCode.trim() || manualMpesaCode.trim().length < 6 || isVerifyingManualCode}
                        onClick={() => handleManualCodeSubmit()}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold text-xs cursor-pointer flex items-center gap-1"
                      >
                        {isVerifyingManualCode ? 'Verifying...' : 'Verify & Confirm'}
                      </button>
                    </div>
                  </div>

                  {/* Primary Unsuccessful Action: Close Window */}
                  <div className="space-y-2 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>Close Window</span>
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentFailed(false);
                          setStkError('');
                          startMpesaStkPush();
                        }}
                        className="py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs transition-colors cursor-pointer"
                      >
                        Retry M-Pesa PIN
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentFailed(false);
                          setStkError('');
                          setStep('payment');
                          setMpesaSubMode('qr');
                        }}
                        className="py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 rounded-lg font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Scan QR Instead</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentFailed(false);
                          setStkError('');
                          setStep('payment');
                        }}
                        className="py-2 border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-lg font-bold text-xs transition-colors cursor-pointer"
                      >
                        Change Method
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* ACTIVE PROCESSING STATE (Awaiting Customer PIN) */
                <>
                  {/* Phone Graphic */}
                  <div className="relative">
                    <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shadow-inner">
                      <Smartphone className="w-10 h-10" />
                    </div>
                    <Loader2 className="w-6 h-6 text-emerald-600 animate-spin absolute -top-1 -right-1" />
                  </div>

                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Prompt Sent! Check Your Phone ({mpesaPhone})
                    </h3>
                    <p className="text-xs text-gray-600 mt-1 max-w-sm">
                      Please unlock your phone screen. A popup prompt from Safaricom will ask you to enter your secret 4-digit M-Pesa PIN to complete payment of:
                    </p>
                    <div className="text-xl font-black text-emerald-700 mt-1.5">
                      {formatKSh(totalAmount)}
                    </div>
                  </div>

                  {/* Countdown Bar */}
                  <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-2.5 rounded-full transition-all duration-1000"
                      style={{ width: `${(stkCountdown / 60) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-[11px] text-gray-400 font-mono">
                    Awaiting PIN input ({stkCountdown}s remaining)...
                  </span>

                  {/* Instructions Box */}
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-left text-xs space-y-1.5 w-full">
                    <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-emerald-700" />
                      <span>How to authorize:</span>
                    </div>
                    <ol className="list-decimal list-inside text-emerald-800 space-y-1 text-[11px]">
                      <li>Check your phone display for the M-Pesa prompt</li>
                      <li>Verify Business: <strong>Rohal Technologies</strong></li>
                      <li>Enter your secret 4-digit M-Pesa PIN and press OK</li>
                      <li>Payment will confirm automatically within seconds</li>
                    </ol>
                  </div>

                  {stkError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs text-left w-full flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
                      <div>
                        <span className="font-bold">Prompt notification:</span> {stkError}
                      </div>
                    </div>
                  )}

                  {/* Live Safaricom SMS Confirmation & Manual Code Entry */}
                  <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-left space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Have you received the Safaricom M-Pesa SMS?</span>
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={manualMpesaCode}
                        onChange={(e) => setManualMpesaCode(e.target.value.toUpperCase())}
                        placeholder="Enter M-Pesa Code (e.g. TD74829JK1)"
                        maxLength={12}
                        className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-mono uppercase focus:outline-none focus:border-emerald-600 bg-white"
                      />
                      <button
                        type="button"
                        disabled={!manualMpesaCode.trim() || manualMpesaCode.trim().length < 6 || isVerifyingManualCode}
                        onClick={() => handleManualCodeSubmit()}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold text-xs transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1"
                      >
                        {isVerifyingManualCode ? 'Verifying...' : 'Verify Receipt'}
                      </button>
                    </div>
                    <p className="text-[10px] text-gray-500">
                      Enter the 10-character transaction reference from your Safaricom M-Pesa SMS to link and verify your payment immediately.
                    </p>
                  </div>

                  {/* Actions for Live STK Push */}
                  <div className="flex flex-col sm:flex-row gap-2 w-full pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!stkCheckoutId || !hasStkRelay) return;
                        try {
                          setIsCheckingStatus(true);
                          const qRes = await fetch(`${relayBaseUrl}/query/${stkCheckoutId}`);
                          if (qRes.ok) {
                            const qData = await qRes.json();
                            if (qData.status === 'completed') {
                              clearInterval(pollTimerRef.current);
                              clearInterval(countdownTimerRef.current);
                              finalizeOrder('mpesa', qData.receiptNumber || undefined, stkCheckoutId);
                            } else if (qData.status === 'failed') {
                              clearInterval(pollTimerRef.current);
                              clearInterval(countdownTimerRef.current);
                              setPaymentFailed(true);
                              setStkError(qData.resultDesc || 'Payment was cancelled or rejected by customer on phone.');
                            } else {
                              setStkCustomerMessage(qData.resultDesc || `Awaiting customer PIN entry on ${mpesaPhone}.`);
                            }
                          }
                        } catch (err: any) {
                          setStkError(err.message || 'Error communicating with M-Pesa relay.');
                        } finally {
                          setIsCheckingStatus(false);
                        }
                      }}
                      disabled={isCheckingStatus || !stkCheckoutId}
                      className="flex-1 px-3 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                      <span>{isCheckingStatus ? 'Checking Safaricom...' : 'Check Live M-Pesa Status'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={startMpesaStkPush}
                      className="flex-1 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs transition-colors cursor-pointer"
                    >
                      Resend STK Push Prompt
                    </button>
                  </div>

                  <div className="w-full pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        clearInterval(pollTimerRef.current);
                        clearInterval(countdownTimerRef.current);
                        setStep('payment');
                        setMpesaSubMode('qr');
                      }}
                      className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Phone prompt delayed? Switch to Quick Scan to Pay (QR Code)</span>
                    </button>
                  </div>

                  {/* Close Window / Cancel Button while waiting */}
                  <div className="w-full pt-1 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => {
                        clearInterval(pollTimerRef.current);
                        clearInterval(countdownTimerRef.current);
                        onClose();
                      }}
                      className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Close Window &amp; Cancel Payment</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ==================================================== */}
          {/* STEP 4: Order Confirmed & Success Screen */}
          {/* ==================================================== */}
          {step === 'success' && completedOrder && (
            <div className="py-4 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h3 className="text-xl font-black text-slate-900">Order Successfully Confirmed!</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Thank you for your purchase with Rohal Technologies Kenya.
                </p>
              </div>

              {/* Order Receipt Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs max-w-lg mx-auto text-left space-y-2.5">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <div>
                    <span className="text-gray-500 text-[11px] block">Order Reference:</span>
                    <span className="font-mono font-black text-slate-900 text-sm">
                      {completedOrder.orderNumber}
                    </span>
                  </div>
                  <span className="bg-emerald-100 text-emerald-800 font-bold text-[10px] px-2.5 py-1 rounded-full border border-emerald-200">
                    Confirmed &amp; Dispatched
                  </span>
                </div>

                {completedOrder.payment.mpesaReceipt && (
                  <div className="flex justify-between items-center bg-emerald-50/70 p-2 rounded-lg border border-emerald-200/80">
                    <div>
                      <span className="text-emerald-800 text-[10px] font-semibold block">
                        Official Safaricom M-Pesa Receipt:
                      </span>
                      <span className="font-mono font-black text-emerald-900 text-xs">
                        {completedOrder.payment.mpesaReceipt}
                      </span>
                    </div>
                    <button
                      onClick={() => copyReceiptToClipboard(completedOrder.payment.mpesaReceipt!)}
                      className="px-2 py-1 bg-white hover:bg-emerald-100 text-emerald-700 rounded border border-emerald-200 text-[10px] font-bold flex items-center gap-1"
                    >
                      {isCopiedReceipt ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div>
                    <span className="text-gray-500 block">Total Paid:</span>
                    <span className="font-black text-slate-900 text-xs">
                      {formatKSh(completedOrder.total)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Payment Method:</span>
                    <span className="font-bold text-slate-800 uppercase">
                      {completedOrder.payment.method === 'mpesa' ? 'Lipa na M-Pesa' : completedOrder.payment.method}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200">
                  <span className="text-gray-500 text-[11px] block font-semibold mb-0.5">
                    {completedOrder.customer.deliveryType === 'pickup_station'
                      ? 'Collection Station Details:'
                      : 'Doorstep Delivery Address:'}
                  </span>
                  <div className="p-2.5 bg-white rounded-lg border border-gray-200 text-[11px] text-slate-800">
                    <p className="font-bold">{completedOrder.customer.deliveryAddress}</p>
                    {completedOrder.customer.selectedPickupStation && (
                      <div className="mt-1 text-[10px] text-gray-500 flex items-center gap-2">
                        <span>Hours: {completedOrder.customer.selectedPickupStation.operatingHours}</span>
                        <span>•</span>
                        <span className="text-emerald-700 font-semibold">
                          ETA: {completedOrder.customer.selectedPickupStation.estimatedArrival}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Special Delivery Instructions in Receipt */}
                {(completedOrder.deliveryInstructions || completedOrder.customer.deliveryInstructions || completedOrder.customer.notes) && (
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-gray-500 text-[11px] block font-semibold mb-1 flex items-center gap-1">
                      <FileText className="w-3 h-3 text-[#0052cc]" />
                      <span>Special Delivery Instructions:</span>
                    </span>
                    <p className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-lg text-[11px] text-slate-800 italic whitespace-pre-wrap">
                      "{completedOrder.deliveryInstructions || completedOrder.customer.deliveryInstructions || completedOrder.customer.notes}"
                    </p>
                  </div>
                )}

                {/* Rohal Loyalty Points Statement in Receipt */}
                <div
                  id="order-success-loyalty-statement"
                  className="p-3 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-300/90 rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-amber-950 text-xs">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>Rohal Loyalty Points Statement</span>
                    </div>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full border border-emerald-300">
                      Points Credited
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-700 font-medium">Points Earned on this Order:</span>
                    <span className="text-emerald-700 font-black flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-amber-500" />
                      +{completedOrder.loyaltyPointsEarned || 0} pts
                    </span>
                  </div>

                  {(completedOrder.loyaltyPointsRedeemed || 0) > 0 && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium">Points Redeemed for Discount:</span>
                      <span className="text-amber-800 font-bold">
                        -{completedOrder.loyaltyPointsRedeemed} pts (-{formatKSh(completedOrder.loyaltyPointsDiscount || 0)})
                      </span>
                    </div>
                  )}

                  <p className="text-[10px] text-amber-800/90 pt-0.5 leading-tight">
                    Earned points are saved to your customer rewards balance and can be redeemed for instant discounts on future tech checkouts!
                  </p>
                </div>

                <div className="text-[10px] text-gray-500 flex items-center justify-between pt-1">
                  <span>Customer: {completedOrder.customer.fullName}</span>
                  <span>Contact: {completedOrder.customer.phoneNumber}</span>
                </div>
              </div>

              {/* Bottom CTAs */}
              <div className="pt-2 flex flex-col sm:flex-row justify-center gap-2.5 max-w-md mx-auto">
                <button
                  onClick={onClose}
                  className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-5 py-2.5 rounded-lg font-bold text-xs transition-colors shadow-xs"
                >
                  Continue Shopping
                </button>
                <a
                  href={`https://wa.me/254791972139?text=Hello%20Rohal%20Technologies,%20I%20have%20placed%20Order%20${completedOrder.orderNumber}%20paid%20via%20M-Pesa%20(${completedOrder.payment.mpesaReceipt}).%20Please%20confirm%20dispatch.`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Track via WhatsApp</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
