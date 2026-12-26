import React, { useState } from 'react';
import {
  Tag,
  Sparkles,
  Plus,
  Trash2,
  Check,
  Zap,
  Clock,
  Percent,
  Coins,
  Megaphone,
} from 'lucide-react';
import { PromotionsConfig, CouponRule } from '../../types';
import { formatKSh } from '../../utils/formatters';

interface AdminPromotionsTabProps {
  promotions: PromotionsConfig;
  onSave: (updated: PromotionsConfig) => void;
  isSaving?: boolean;
}

export const AdminPromotionsTab: React.FC<AdminPromotionsTabProps> = ({
  promotions,
  onSave,
  isSaving = false,
}) => {
  const [config, setConfig] = useState<PromotionsConfig>(promotions);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // New coupon form state
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<'percentage' | 'fixed'>('percentage');
  const [newValue, setNewValue] = useState<number>(10);
  const [newMinSpend, setNewMinSpend] = useState<number>(0);
  const [newDesc, setNewDesc] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCode.trim().toUpperCase();
    if (!cleanCode) return;

    if (config.coupons.some((c) => c.code.toUpperCase() === cleanCode)) {
      setCouponError(`Coupon code "${cleanCode}" already exists.`);
      setTimeout(() => setCouponError(null), 4000);
      return;
    }
    setCouponError(null);

    const newCoupon: CouponRule = {
      id: `cp-${Date.now().toString(36)}`,
      code: cleanCode,
      type: newType,
      value: Number(newValue) || 0,
      minSpend: Number(newMinSpend) || 0,
      description: newDesc.trim() || `${cleanCode} Voucher`,
      active: true,
    };

    setConfig((prev) => ({
      ...prev,
      coupons: [newCoupon, ...prev.coupons],
    }));

    setNewCode('');
    setNewDesc('');
    setNewValue(10);
    setNewMinSpend(0);
  };

  const handleToggleCoupon = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
    }));
  };

  const handleDeleteCoupon = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      coupons: prev.coupons.filter((c) => c.id !== id),
    }));
  };

  const handleCommit = () => {
    onSave(config);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div id="admin-promotions-tab" className="space-y-6 animate-fade-in text-slate-800">
      {/* Overview Banner */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <Megaphone className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <h3 className="font-bold text-slate-900 text-sm">
            Promotions, Vouchers &amp; Announcement Bar Manager
          </h3>
          <p className="text-gray-600">
            Configure promotional discount vouchers, top website announcement text, and Flash Sale countdown timers. Customers redeem these at cart and checkout.
          </p>
        </div>
      </div>

      {/* Floating Save Action */}
      <div className="flex items-center justify-between bg-slate-900 text-white px-4 py-3 rounded-lg shadow-sm">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold text-amber-400">
            {config.coupons.filter((c) => c.active).length} Active Vouchers
          </span>
          <span>•</span>
          <span>Flash Sale: {config.flashSaleActive ? 'ON' : 'OFF'}</span>
        </div>
        <button
          type="button"
          onClick={handleCommit}
          disabled={isSaving}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-1.5 rounded text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {saveSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-950" />
              <span>Saved!</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Promotions'}</span>
            </>
          )}
        </button>
      </div>

      {/* Section 1: Top Announcement Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
              Top Announcement Notice
            </h4>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={config.announcementEnabled}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, announcementEnabled: e.target.checked }))
              }
              className="rounded text-amber-500 focus:ring-amber-400 w-4 h-4"
            />
            <span>Show Notice Bar</span>
          </label>
        </div>

        <div>
          <label className="block text-gray-700 font-bold mb-1">
            Announcement Text (Shown at the very top of all pages)
          </label>
          <input
            type="text"
            value={config.announcementText}
            onChange={(e) => setConfig((prev) => ({ ...prev, announcementText: e.target.value }))}
            placeholder="e.g. Free Delivery on orders over KSh 50,000 | Limited Time Tech Offers..."
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
          />
        </div>
      </div>

      {/* Section 2: Flash Sale Configuration */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-rose-500" />
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
              Flash Deals &amp; Daily Urgency Countdown
            </h4>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={config.flashSaleActive}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, flashSaleActive: e.target.checked }))
              }
              className="rounded text-rose-500 focus:ring-rose-400 w-4 h-4"
            />
            <span>Enable Flash Sale Section</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-gray-700 font-bold mb-1">Flash Sale Headline</label>
            <input
              type="text"
              value={config.flashSaleHeadline}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, flashSaleHeadline: e.target.value }))
              }
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-bold mb-1">
              Countdown Duration (Hours)
            </label>
            <input
              type="number"
              min="1"
              max="168"
              value={config.flashSaleEndsInHours}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  flashSaleEndsInHours: Number(e.target.value) || 24,
                }))
              }
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Coupon Codes & Vouchers */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-emerald-600" />
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
              Active Coupon Codes &amp; Vouchers ({config.coupons.length})
            </h4>
          </div>
        </div>

        {/* Add Coupon Form */}
        <form onSubmit={handleAddCoupon} className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
          <span className="font-bold text-xs text-slate-900 block">Create New Discount Voucher</span>
          {couponError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3 py-2 rounded-lg text-xs font-semibold">
              {couponError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Voucher Code *</label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="e.g. KARIBU15"
                className="w-full bg-white border border-gray-300 rounded px-2 py-1 text-xs font-mono uppercase focus:ring-1 focus:ring-amber-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-gray-600 font-semibold mb-1">Discount Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as 'percentage' | 'fixed')}
                className="w-full bg-white border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
              >
                <option value="percentage">Percentage Off (%)</option>
                <option value="fixed">Fixed Amount (KSh)</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-600 font-semibold mb-1">
                {newType === 'percentage' ? 'Discount %' : 'Discount (KSh)'}
              </label>
              <input
                type="number"
                min="1"
                max={newType === 'percentage' ? 100 : 100000}
                value={newValue}
                onChange={(e) => setNewValue(Number(e.target.value))}
                className="w-full bg-white border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-gray-600 font-semibold mb-1">Min Spend (KSh)</label>
              <input
                type="number"
                min="0"
                value={newMinSpend}
                onChange={(e) => setNewMinSpend(Number(e.target.value))}
                placeholder="0 = No minimum"
                className="w-full bg-white border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-gray-600 font-semibold mb-1">Description</label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="e.g. 15% Welcome Discount for New Visitors"
                className="w-full bg-white border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
              />
            </div>

            <div className="sm:col-span-1 flex items-end">
              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 px-3 rounded text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Voucher</span>
              </button>
            </div>
          </div>
        </form>

        {/* Existing Coupons List */}
        <div className="space-y-2">
          {config.coupons.map((coupon) => (
            <div
              key={coupon.id}
              className={`p-3 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                coupon.active
                  ? 'bg-white border-gray-200'
                  : 'bg-gray-50 border-gray-200 opacity-60'
              }`}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-xs text-amber-900 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                    {coupon.code}
                  </span>
                  <span className="font-bold text-xs text-emerald-700">
                    {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `-${formatKSh(coupon.value)}`}
                  </span>
                  {coupon.minSpend > 0 && (
                    <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.2 rounded">
                      Min spend: {formatKSh(coupon.minSpend)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-gray-600">{coupon.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={coupon.active}
                    onChange={() => handleToggleCoupon(coupon.id)}
                    className="rounded text-amber-500 focus:ring-amber-400 w-3.5 h-3.5"
                  />
                  <span className="text-[11px] font-semibold text-gray-600">
                    {coupon.active ? 'Active' : 'Disabled'}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => handleDeleteCoupon(coupon.id)}
                  className="p-1 text-gray-400 hover:text-rose-600 transition-colors"
                  title="Delete Coupon"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
