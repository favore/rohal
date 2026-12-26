import React, { useState } from 'react';
import { X, Trash2, ShoppingBag, ArrowRight, Tag, ShieldCheck, Truck, Sparkles, Coins, Award } from 'lucide-react';
import { CartItem, LoyaltyConfig } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';
import { calculateEarnedPoints, calculateKShToNextPoint } from '../utils/loyalty';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
  discountAmount: number;
  promoCode: string;
  onApplyPromo: (code: string) => { success: boolean; message: string };
  loyaltyPointsBalance?: number;
  onOpenLoyaltyModal?: () => void;
  loyaltyConfig?: LoyaltyConfig;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items = [],
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  discountAmount = 0,
  promoCode,
  onApplyPromo,
  loyaltyPointsBalance,
  onOpenLoyaltyModal,
  loyaltyConfig,
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ text: string; error?: boolean } | null>(null);

  if (!isOpen) return null;

  const safeItems = Array.isArray(items) ? items : [];
  const subtotal = safeItems.reduce((acc, item) => acc + (item?.product?.price || 0) * (item?.quantity || 1), 0);
  const totalItemsCount = safeItems.reduce((acc, item) => acc + (item?.quantity || 1), 0);
  const finalTotal = Math.max(0, subtotal - discountAmount);

  // Loyalty points earned on current order using dynamic configuration
  const earnedPoints = calculateEarnedPoints(finalTotal, loyaltyConfig);
  const kshToNextPoint = calculateKShToNextPoint(finalTotal, loyaltyConfig);
  const discountPerPoint = loyaltyConfig?.discountPerPoint || 1;
  const kshPerPoint = loyaltyConfig?.kshPerPoint || 100;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = onApplyPromo(couponInput.trim());
    setCouponFeedback({
      text: res.message,
      error: !res.success,
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between">
          {/* Drawer Header */}
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#0052cc]" />
              <h2 className="text-base font-bold">Shopping Cart ({totalItemsCount})</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {safeItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-500 space-y-3">
                <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center text-[#0052cc]">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-slate-800">Your cart is empty</h3>
                <p className="text-xs text-gray-500 max-w-xs">
                  Browse Rohal Technologies' laptops, smartphones, and POS systems to add items to your cart.
                </p>
                <button
                  onClick={onClose}
                  className="mt-2 bg-[#0052cc] hover:bg-[#0747a6] text-white px-5 py-2 rounded text-xs font-bold uppercase transition-colors"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              <>
                {/* Kenya Delivery Banner */}
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#0052cc] flex-shrink-0" />
                  <span>Calculated shipping based on Weight, Delicate handling &amp; Urgency (KSh 80 – KSh 1,500).</span>
                </div>

                {/* Items List */}
                <div className="divide-y divide-gray-100">
                  {safeItems.map(({ product, quantity }) => (
                    <div key={product?.id || Math.random()} className="py-3 flex gap-3 items-start">
                      <img
                        src={product?.images?.[0] || DEFAULT_PRODUCT_THUMB}
                        alt={product?.name || 'Product'}
                        className="w-16 h-16 object-cover rounded border border-gray-200 flex-shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-slate-800 line-clamp-2 leading-snug">
                          {product?.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] text-gray-500 font-medium mt-0.5">
                          {product?.sku && <span className="font-mono">SKU: {product.sku}</span>}
                          <span>•</span>
                          <span className="text-amber-800 font-bold truncate">
                            Sold by: {product?.vendorName || 'Rohal Flagship Store'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs font-black text-slate-900 tabular-nums">
                            {formatKSh(product?.price || 0)}
                          </span>

                          {/* Quantity selector */}
                          <div className="flex items-center border border-gray-200 rounded overflow-hidden">
                            <button
                              onClick={() => product && onUpdateQuantity(product.id, quantity - 1)}
                              className="px-2 py-0.5 bg-gray-100 hover:bg-gray-200 text-xs font-bold text-slate-700"
                            >
                              -
                            </button>
                            <span className="px-2.5 py-0.5 text-xs font-bold text-slate-800">
                              {quantity}
                            </span>
                            <button
                              onClick={() => product && onUpdateQuantity(product.id, quantity + 1)}
                              className="px-2 py-0.5 bg-gray-100 hover:bg-gray-200 text-xs font-bold text-slate-700"
                            >
                              +
                            </button>
                          </div>

                          <button
                            onClick={() => product && onRemoveItem(product.id)}
                            className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Promo Code Input */}
                <div className="pt-2">
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-300 rounded font-semibold uppercase focus:outline-none focus:border-[#0052cc]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded transition-colors"
                    >
                      Apply
                    </button>
                  </form>
                  {couponFeedback && (
                    <p
                      className={`text-[11px] mt-1 font-medium ${
                        couponFeedback.error ? 'text-red-600' : 'text-emerald-600'
                      }`}
                    >
                      {couponFeedback.text}
                    </p>
                  )}
                  {promoCode && (
                    <p className="text-[11px] text-emerald-700 font-bold mt-1">
                      Applied voucher: {promoCode}
                    </p>
                  )}
                </div>

                {/* Loyalty Points Earned for Current Order */}
                <div
                  id="cart-loyalty-rewards-banner"
                  className="mt-3 p-3 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/90 rounded-xl space-y-1.5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-700 flex items-center justify-center font-bold">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      </div>
                      <span className="text-xs font-bold text-amber-950">Rohal Loyalty Points</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {onOpenLoyaltyModal && (
                        <button
                          type="button"
                          onClick={onOpenLoyaltyModal}
                          className="text-[10px] text-amber-900 hover:text-amber-950 underline font-semibold cursor-pointer"
                        >
                          View Rewards
                        </button>
                      )}
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        1 pt / {formatKSh(kshPerPoint)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-xs text-amber-900 font-medium">Points earned on this order:</span>
                    <span
                      id="cart-earned-points-value"
                      className="text-sm font-black text-amber-800 flex items-center gap-1"
                    >
                      <Coins className="w-4 h-4 text-amber-500" />
                      +{earnedPoints} pts
                    </span>
                  </div>

                  <p className="text-[11px] text-amber-800/90 leading-relaxed">
                    {earnedPoints > 0 ? (
                      <>
                        Worth <span className="font-bold text-amber-950">{formatKSh(earnedPoints * discountPerPoint)}</span> discount redeemable during checkout!
                        {kshToNextPoint > 0 && (
                          <span className="text-[10px] text-amber-700 block mt-0.5">
                            Spend {formatKSh(kshToNextPoint)} more to earn your next reward point.
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        Spend at least <span className="font-bold text-amber-950">{formatKSh(kshPerPoint)}</span> on this order to start earning points!
                      </>
                    )}
                  </p>

                  {typeof loyaltyPointsBalance === 'number' && loyaltyPointsBalance > 0 && (
                    <div className="mt-1.5 pt-1.5 border-t border-amber-200/70 flex items-center justify-between text-[11px]">
                      <span className="text-amber-900 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-amber-600" />
                        Available to Redeem:
                      </span>
                      <span className="font-bold text-amber-950">
                        {loyaltyPointsBalance} points ({formatKSh(loyaltyPointsBalance * discountPerPoint)} off)
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Drawer Footer with Totals & Checkout Button */}
          {safeItems.length > 0 && (
            <div className="p-4 bg-slate-50 border-t border-gray-200 space-y-3">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-slate-800">{formatKSh(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Discount Voucher:</span>
                    <span>-{formatKSh(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-amber-700 font-medium">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Loyalty Points Earned:</span>
                  </span>
                  <span className="font-bold text-amber-900">+{earnedPoints} pts ({formatKSh(earnedPoints)} value)</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery:</span>
                  <span className="text-emerald-700 font-medium">Calculated at Checkout</span>
                </div>
                <div className="pt-2 border-t border-gray-200 flex justify-between text-base font-black text-slate-900">
                  <span>Total Amount:</span>
                  <span className="text-[#0052cc] tabular-nums">{formatKSh(finalTotal)}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  onClose();
                  onProceedToCheckout();
                }}
                className="w-full bg-[#0052cc] hover:bg-[#0747a6] text-white py-3 rounded-lg font-extrabold text-sm uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Checkout ({formatKSh(finalTotal)})</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-gray-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Encrypted checkout. Lipa na M-Pesa & Card supported.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
