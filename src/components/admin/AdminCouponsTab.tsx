import React, { useState } from 'react';
import {
  Tag,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Percent,
  Calendar,
  DollarSign,
  Copy,
  Check,
  ShoppingBag,
} from 'lucide-react';
import { Coupon, StaffUser } from '../../types';
import { formatKSh } from '../../utils/formatters';

interface AdminCouponsTabProps {
  coupons: Coupon[];
  onSaveCoupon: (coupon: Coupon) => void;
  onDeleteCoupon: (couponId: string) => void;
  staffUser?: StaffUser;
}

export const AdminCouponsTab: React.FC<AdminCouponsTabProps> = ({
  coupons = [],
  onSaveCoupon,
  onDeleteCoupon,
  staffUser,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minSpend, setMinSpend] = useState<number>(2000);
  const [maxDiscount, setMaxDiscount] = useState<number>(3000);
  const [applicableCategory, setApplicableCategory] = useState<string>('All');
  const [expiryDate, setExpiryDate] = useState('2027-12-31');
  const [usageLimit, setUsageLimit] = useState<number>(500);
  const [description, setDescription] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [pendingDeleteCouponId, setPendingDeleteCouponId] = useState<string | null>(null);

  const handleCopy = (couponCode: string) => {
    navigator.clipboard.writeText(couponCode).then(() => {
      setCopiedCode(couponCode);
      setTimeout(() => setCopiedCode(null), 2000);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || discountValue <= 0) return;

    const newCoupon: Coupon = {
      id: `cpn-${Date.now()}`,
      code: code.trim().toUpperCase(),
      discountType,
      discountValue,
      minSpend: minSpend > 0 ? minSpend : undefined,
      maxDiscount: discountType === 'percentage' && maxDiscount > 0 ? maxDiscount : undefined,
      applicableCategory,
      expiryDate: new Date(expiryDate).toISOString(),
      usageLimit: usageLimit > 0 ? usageLimit : undefined,
      timesUsed: 0,
      active: true,
      description: description.trim() || `${discountType === 'percentage' ? `${discountValue}%` : `KSh ${discountValue.toLocaleString()}`} discount across Rohal Online store.`,
    };

    onSaveCoupon(newCoupon);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);

    // Reset form
    setCode('');
    setDescription('');
    setIsCreating(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 text-white p-4 rounded-xl border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-black">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base">Store Coupons &amp; Discount Codes</h3>
            <p className="text-xs text-gray-300">
              Create promotional discount vouchers, specify minimum spend thresholds, and track usage.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCreating(!isCreating)}
          className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-4 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{isCreating ? 'Close Form' : 'Create New Coupon'}</span>
        </button>
      </div>

      {saveSuccess && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-3 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>Coupon saved successfully and ready for checkout application!</span>
        </div>
      )}

      {/* Create Coupon Modal/Panel */}
      {isCreating && (
        <form onSubmit={handleSubmit} className="bg-white border-2 border-emerald-400 rounded-xl p-4 sm:p-5 shadow-lg space-y-4 text-xs">
          <div className="border-b border-gray-100 pb-2">
            <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
              Configure New Store Discount Voucher
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Coupon Voucher Code *</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. MOIBEN10 or ELDORET500"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 uppercase focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Discount Type *</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="percentage">Percentage Discount (%)</option>
                <option value="fixed">Fixed Kenyan Shillings Amount (KSh)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {discountType === 'percentage' ? 'Discount Percentage (%) *' : 'Discount Amount (KSh) *'}
              </label>
              <input
                type="number"
                required
                min={1}
                max={discountType === 'percentage' ? 90 : 50000}
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Minimum Order Spend (KSh)</label>
              <input
                type="number"
                min={0}
                value={minSpend}
                onChange={(e) => setMinSpend(Number(e.target.value))}
                placeholder="e.g. 2500"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {discountType === 'percentage' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">Maximum Discount Cap (KSh)</label>
                <input
                  type="number"
                  min={0}
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(Number(e.target.value))}
                  placeholder="e.g. 3500"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">Expiration Date</label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-bold text-slate-700 mb-1">Public Description / Offer Terms</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 10% discount for shoppers in Eldoret & Uasin Gishu (Min spend KSh 2,500)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save &amp; Activate Coupon</span>
            </button>
          </div>
        </form>
      )}

      {/* Coupons List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {coupons.map((coupon) => {
          const isCopied = copiedCode === coupon.code;
          const isExpired = coupon.expiryDate && new Date(coupon.expiryDate) < new Date();

          return (
            <div
              key={coupon.id}
              className={`bg-white border rounded-xl p-4 shadow-xs flex flex-col justify-between transition-all ${
                coupon.active && !isExpired ? 'border-emerald-200 hover:border-emerald-400' : 'border-gray-200 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`font-mono text-sm font-black px-2.5 py-1 rounded-md border flex items-center gap-1.5 ${
                      coupon.active && !isExpired
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                        : 'bg-gray-100 text-gray-500 border-gray-300'
                    }`}
                  >
                    <span>{coupon.code}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(coupon.code)}
                      className="text-gray-400 hover:text-emerald-700 p-0.5 cursor-pointer"
                      title="Copy code"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </span>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                      coupon.active && !isExpired
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    {isExpired ? 'Expired' : coupon.active ? 'Active' : 'Disabled'}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-700 pt-1">
                  <p className="font-extrabold text-sm text-slate-900">
                    {coupon.discountType === 'percentage' ? `${coupon.discountValue}% OFF` : `KSh ${coupon.discountValue.toLocaleString()} OFF`}
                  </p>
                  <p className="text-[11px] text-gray-600 leading-snug">{coupon.description}</p>
                  {coupon.minSpend && (
                    <p className="text-[10px] text-gray-500">
                      Min. Spend: <strong>{formatKSh(coupon.minSpend)}</strong>
                    </p>
                  )}
                  {coupon.maxDiscount && (
                    <p className="text-[10px] text-gray-500">
                      Max Discount: <strong>{formatKSh(coupon.maxDiscount)}</strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                <span>Used: <strong>{coupon.timesUsed || 0}</strong> times</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSaveCoupon({ ...coupon, active: !coupon.active })}
                    className="text-blue-600 hover:text-blue-800 font-semibold px-2 py-0.5 rounded hover:bg-blue-50 cursor-pointer"
                  >
                    {coupon.active ? 'Deactivate' : 'Activate'}
                  </button>
                  {pendingDeleteCouponId === coupon.id ? (
                    <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCoupon(coupon.id);
                          setPendingDeleteCouponId(null);
                        }}
                        className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteCouponId(null)}
                        className="bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteCouponId(coupon.id)}
                      className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                      title="Delete coupon"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
