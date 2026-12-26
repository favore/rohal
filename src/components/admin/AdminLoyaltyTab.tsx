import React, { useState, useEffect } from 'react';
import {
  Award,
  Sparkles,
  Coins,
  ShieldCheck,
  Check,
  Calculator,
  Gift,
  ArrowRight,
  TrendingUp,
  Percent,
  CheckCircle2,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { LoyaltyConfig } from '../../types';
import { formatKSh } from '../../utils/formatters';

interface AdminLoyaltyTabProps {
  loyaltyConfig: LoyaltyConfig;
  onSave: (updated: LoyaltyConfig) => void;
  isSaving?: boolean;
}

const KSH_PER_POINT_PRESETS = [
  { label: 'KSh 50 (2% Rate)', value: 50 },
  { label: 'KSh 100 (Standard 1%)', value: 100 },
  { label: 'KSh 200 (Conservative 0.5%)', value: 200 },
  { label: 'KSh 250 (Exclusive 0.4%)', value: 250 },
  { label: 'KSh 500 (High-Ticket 0.2%)', value: 500 },
];

const DISCOUNT_PER_POINT_PRESETS = [
  { label: 'KSh 0.50 per pt', value: 0.5 },
  { label: 'KSh 1.00 per pt (Standard)', value: 1.0 },
  { label: 'KSh 1.50 per pt', value: 1.5 },
  { label: 'KSh 2.00 per pt (Generous)', value: 2.0 },
];

export const AdminLoyaltyTab: React.FC<AdminLoyaltyTabProps> = ({
  loyaltyConfig,
  onSave,
  isSaving = false,
}) => {
  const [config, setConfig] = useState<LoyaltyConfig>(loyaltyConfig);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync state if parent props update
  useEffect(() => {
    if (loyaltyConfig) {
      setConfig(loyaltyConfig);
    }
  }, [loyaltyConfig]);

  // Reward rate preview amount
  const [testSpend, setTestSpend] = useState<number>(35000);

  const safeKshPerPoint = Math.max(1, config.kshPerPoint || 100);
  const safeDiscountPerPoint = Math.max(0.01, config.discountPerPoint || 1);
  const pointsEarned = Math.floor((testSpend || 0) / safeKshPerPoint);
  const discountVal = pointsEarned * safeDiscountPerPoint;
  const cashbackPercent = ((safeDiscountPerPoint / safeKshPerPoint) * 100).toFixed(2);

  const handleCommit = (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    onSave(config);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div id="admin-loyalty-tab" className="space-y-6 animate-fade-in text-slate-800">
      {/* Overview Banner */}
      <div className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black flex-shrink-0 shadow-xs">
            <Award className="w-5 h-5 text-slate-950" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                Customer Loyalty &amp; Rewards Program Rules
              </h3>
              <span
                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                  config.enabled
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300'
                }`}
              >
                {config.enabled ? '● Program Active' : '○ Program Suspended'}
              </span>
            </div>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              Configure customer points accrual ratios per Kenyan Shilling spent, redemption discount rates,
              and welcome bonuses. Rule changes apply instantly to shopping carts and order checkouts.
            </p>
          </div>
        </div>

        {/* Action Save Button */}
        <button
          type="button"
          onClick={() => handleCommit()}
          disabled={isSaving}
          className="w-full sm:w-auto bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-50 text-white font-extrabold px-5 py-2.5 rounded-xl text-xs transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer flex-shrink-0"
        >
          {saveSuccess ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>Rules Saved Successfully!</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4 text-white" />
              <span>{isSaving ? 'Saving Changes...' : 'Save Loyalty Rules'}</span>
            </>
          )}
        </button>
      </div>

      <form onSubmit={handleCommit} className="space-y-6">
        {/* 1. STATUS TOGGLE & PUBLIC TITLE */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
                  1. Program Status &amp; Activation
                </h4>
              </div>
              <p className="text-[11px] text-gray-500">
                Toggle the entire loyalty points earning and redemption system on or off storewide.
              </p>
            </div>

            {/* Toggle Switch */}
            <div className="flex items-center gap-3">
              <span className={`text-xs font-bold ${config.enabled ? 'text-emerald-700' : 'text-gray-400'}`}>
                {config.enabled ? 'Active (Enabled)' : 'Paused (Disabled)'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={config.enabled}
                onClick={() => setConfig((prev) => ({ ...prev, enabled: !prev.enabled }))}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                  config.enabled ? 'bg-emerald-500' : 'bg-gray-300'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                    config.enabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {!config.enabled && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>
                <strong>Loyalty Program is currently paused:</strong> Customers will not accrue points at checkout and points discount redemptions will be disabled in the cart.
              </span>
            </div>
          )}

          <div>
            <label className="block text-gray-700 text-xs font-bold uppercase tracking-wider mb-1.5">
              Customer-Facing Program Title
            </label>
            <input
              type="text"
              value={config.programTitle}
              onChange={(e) => setConfig((prev) => ({ ...prev, programTitle: e.target.value }))}
              placeholder="e.g. Rohal Rewards Club"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none transition-all font-semibold"
              required
            />
            <p className="text-[11px] text-gray-500 mt-1">
              Displayed on product pages, checkout rewards drawer, and customer invoice receipts.
            </p>
          </div>
        </div>

        {/* 2. ACCRUAL RATIO & REDEMPTION VALUE */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-5">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <Coins className="w-4 h-4 text-amber-600" />
            <div>
              <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
                2. Point-Earning Ratios &amp; Cash Redemption Value
              </h4>
              <p className="text-[11px] text-gray-500">
                Determine exactly how much spend earns a point and the exact shilling discount each point is worth.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {/* Earning Ratio */}
            <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-slate-900 font-extrabold text-xs">
                  Spend Ratio per 1 Point (KSh spent) *
                </label>
                <span className="bg-amber-100 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-full">
                  Accrual Rule
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                  KSh
                </span>
                <input
                  type="number"
                  min="1"
                  max="50000"
                  step="5"
                  value={config.kshPerPoint}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      kshPerPoint: Math.max(1, Number(e.target.value) || 100),
                    }))
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg pl-12 pr-4 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold"
                  required
                />
              </div>

              {/* Quick Presets */}
              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold block mb-1.5">
                  Popular Earning Presets:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {KSH_PER_POINT_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, kshPerPoint: preset.value }))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        config.kshPerPoint === preset.value
                          ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                          : 'bg-white text-slate-700 border-gray-300 hover:border-amber-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-gray-600 bg-white p-2.5 rounded-lg border border-slate-200 leading-relaxed">
                👉 <strong>Current Setting:</strong> Customer earns <strong className="text-amber-700">1 point</strong> for every <strong className="text-slate-900">KSh {formatKSh(config.kshPerPoint)}</strong> spent on completed orders.
              </p>
            </div>

            {/* Redemption Value */}
            <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-slate-900 font-extrabold text-xs">
                  Cash Redemption Value per 1 Point (KSh) *
                </label>
                <span className="bg-emerald-100 text-emerald-900 text-[10px] font-black px-2 py-0.5 rounded-full">
                  Redemption Rule
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                  KSh
                </span>
                <input
                  type="number"
                  min="0.05"
                  max="100"
                  step="0.1"
                  value={config.discountPerPoint}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      discountPerPoint: Math.max(0.01, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg pl-12 pr-4 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none font-bold"
                  required
                />
              </div>

              {/* Quick Presets */}
              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold block mb-1.5">
                  Popular Redemption Values:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DISCOUNT_PER_POINT_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, discountPerPoint: preset.value }))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        config.discountPerPoint === preset.value
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white text-slate-700 border-gray-300 hover:border-emerald-500'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-gray-600 bg-white p-2.5 rounded-lg border border-slate-200 leading-relaxed">
                👉 <strong>Current Setting:</strong> 1 point redeemed deducts <strong className="text-emerald-700">KSh {config.discountPerPoint.toFixed(2)}</strong> direct cash discount from checkout total.
              </p>
            </div>
          </div>

          {/* Effective Rebate Formula Card */}
          <div className="bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-emerald-500/15 border border-amber-300/80 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-900">
              <Percent className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <div>
                <span className="font-bold">Effective Customer Rebate Rate:</span>{' '}
                <span className="font-extrabold text-amber-800 text-sm font-mono">
                  {cashbackPercent}% Cashback
                </span>
              </div>
            </div>
            <div className="text-[11px] text-slate-600 bg-white/90 px-3 py-1 rounded-lg border border-amber-200/80">
              Formula: (KSh {config.discountPerPoint} ÷ KSh {config.kshPerPoint}) × 100 = <strong>{cashbackPercent}%</strong>
            </div>
          </div>
        </div>

        {/* 3. WELCOME BONUS & MINIMUM REDEMPTION THRESHOLD */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <Gift className="w-4 h-4 text-purple-600" />
            <div>
              <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
                3. Customer Incentives &amp; Margin Safeguards
              </h4>
              <p className="text-[11px] text-gray-500">
                Reward new client registrations while protecting transaction margins.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-800 font-bold mb-1">
                New Customer Welcome Bonus (Points)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                  PTS
                </span>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  step="25"
                  value={config.welcomeBonusPoints}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      welcomeBonusPoints: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-12 pr-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Equivalent to <strong className="text-emerald-700">{formatKSh(config.welcomeBonusPoints * config.discountPerPoint)}</strong> discount on their first purchase.
              </p>
            </div>

            <div>
              <label className="block text-slate-800 font-bold mb-1">
                Minimum Points Needed to Redeem at Checkout
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                  PTS
                </span>
                <input
                  type="number"
                  min="1"
                  max="2000"
                  step="5"
                  value={config.minPointsToRedeem}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      minPointsToRedeem: Math.max(1, Number(e.target.value) || 10),
                    }))
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-12 pr-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Prevents micro-redemptions below <strong className="text-slate-800">{formatKSh(config.minPointsToRedeem * config.discountPerPoint)}</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* 4. INTERACTIVE REWARDS CALCULATOR */}
        <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-amber-400" />
              <h5 className="font-extrabold text-xs sm:text-sm uppercase tracking-wide text-white">
                Live Earnings &amp; Redemption Calculator
              </h5>
            </div>
            <span className="text-[10px] text-gray-400">
              Interactive test tool for staff verification
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5 text-xs">
                <label className="text-gray-300 font-bold">Order Purchase Amount:</label>
                <div className="flex gap-1.5">
                  {[10000, 25000, 45000, 80000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTestSpend(amt)}
                      className="text-[10px] bg-slate-800 hover:bg-slate-700 text-gray-300 px-2 py-0.5 rounded cursor-pointer transition-colors"
                    >
                      {formatKSh(amt)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">
                  KSh
                </span>
                <input
                  type="number"
                  value={testSpend}
                  onChange={(e) => setTestSpend(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-12 pr-4 py-2.5 text-base font-bold text-white focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 text-center">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-bold mb-0.5">
                  Points Earned
                </span>
                <span className="text-lg sm:text-xl font-black text-amber-400 font-mono">
                  +{pointsEarned.toLocaleString()} pts
                </span>
                <span className="text-[10px] text-gray-500 block mt-0.5">
                  ({formatKSh(testSpend)} ÷ {formatKSh(safeKshPerPoint)})
                </span>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 text-center">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-bold mb-0.5">
                  Redeemable Cash Value
                </span>
                <span className="text-lg sm:text-xl font-black text-emerald-400 font-mono">
                  {formatKSh(discountVal)}
                </span>
                <span className="text-[10px] text-gray-500 block mt-0.5">
                  ({pointsEarned} pts × KSh {safeDiscountPerPoint})
                </span>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 text-center">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-bold mb-0.5">
                  Net Effective Order
                </span>
                <span className="text-lg sm:text-xl font-black text-sky-400 font-mono">
                  {formatKSh(Math.max(0, testSpend - discountVal))}
                </span>
                <span className="text-[10px] text-emerald-300 block mt-0.5">
                  Effective Savings: {cashbackPercent}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Save Action */}
        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-gray-500">
            Changes synchronize across client carts and backend database upon save.
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-50 text-white font-extrabold px-6 py-2.5 rounded-xl text-xs transition-all shadow-md flex items-center gap-2 cursor-pointer"
          >
            {saveSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Loyalty Rules Saved!</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save Loyalty Settings'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
