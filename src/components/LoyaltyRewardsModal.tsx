import React from 'react';
import { X, Sparkles, Coins, Award, ArrowUpRight, ArrowDownLeft, ShieldCheck, Gift } from 'lucide-react';
import { LoyaltyAccount } from '../types';
import { formatKSh } from '../utils/formatters';

interface LoyaltyRewardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: LoyaltyAccount;
  onOpenCart?: () => void;
}

export const LoyaltyRewardsModal: React.FC<LoyaltyRewardsModalProps> = ({
  isOpen,
  onClose,
  account,
  onOpenCart,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-amber-200" />
            </div>
            <div>
              <h2 className="text-base font-black leading-none">Rohal Loyalty Rewards</h2>
              <p className="text-[11px] text-amber-100 mt-0.5">Earn 1 Point for every KSh 100 spent</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Main Balance Banner */}
          <div className="bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100/60 p-4 rounded-xl border border-amber-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-extrabold text-amber-900 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-600" />
                Available Balance
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black text-amber-950 font-mono">
                  {account.pointsBalance}
                </span>
                <span className="text-xs font-bold text-amber-800">Points</span>
              </div>
              <p className="text-xs text-amber-900 mt-0.5">
                Equivalent to <strong className="text-emerald-700 font-extrabold">{formatKSh(account.pointsBalance)}</strong> discount on future purchases!
              </p>
            </div>

            <div className="flex sm:flex-col gap-2 w-full sm:w-auto">
              <div className="bg-white/80 border border-amber-300/80 px-3 py-1.5 rounded-lg text-center flex-1 sm:flex-initial">
                <span className="text-[10px] text-gray-500 block font-medium">Lifetime Earned</span>
                <span className="text-xs font-bold text-slate-800 font-mono">+{account.lifetimeEarned} pts</span>
              </div>
              <div className="bg-white/80 border border-amber-300/80 px-3 py-1.5 rounded-lg text-center flex-1 sm:flex-initial">
                <span className="text-[10px] text-gray-500 block font-medium">Redeemed</span>
                <span className="text-xs font-bold text-slate-800 font-mono">-{account.lifetimeRedeemed} pts</span>
              </div>
            </div>
          </div>

          {/* How It Works */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>How Rohal Rewards Work</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <div className="p-2.5 bg-white rounded-lg border border-gray-200 space-y-1">
                <span className="font-bold text-slate-900 flex items-center gap-1 text-[11px]">
                  <Gift className="w-3.5 h-3.5 text-amber-600" />
                  1. Earn Points Automatically
                </span>
                <p className="text-[11px] text-gray-600 leading-snug">
                  Earn <strong>1 point for every KSh 100</strong> spent across all electronics, hardware, and POS gear.
                </p>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-gray-200 space-y-1">
                <span className="font-bold text-slate-900 flex items-center gap-1 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  2. Redeem During Checkout
                </span>
                <p className="text-[11px] text-gray-600 leading-snug">
                  Every <strong>1 point equals KSh 1 discount</strong>. Easily apply available points during checkout to reduce your total.
                </p>
              </div>
            </div>
          </div>

          {/* Points History */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Points Activity ({account.history.length})
              </h3>
              <span className="text-[11px] text-gray-400">Synced to device</span>
            </div>

            {account.history.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400 border border-dashed rounded-xl">
                No activity yet. Place an order to start earning points!
              </div>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white max-h-56 overflow-y-auto">
                {account.history.map((tx) => (
                  <div key={tx.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-xs">
                    <div className="flex items-start gap-2">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center mt-0.5 ${
                          tx.type === 'redeemed'
                            ? 'bg-rose-100 text-rose-600'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {tx.type === 'redeemed' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 leading-snug text-[11px]">
                          {tx.description}
                        </p>
                        <p className="text-[10px] text-gray-400">{tx.date}</p>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span
                        className={`font-black font-mono text-xs ${
                          tx.type === 'redeemed' ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {tx.points > 0 ? `+${tx.points}` : tx.points} pts
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer CTA */}
        <div className="p-3 bg-slate-50 border-t border-gray-200 flex justify-between items-center">
          <span className="text-[11px] text-gray-500">
            Points never expire. 100% redeemable on any order.
          </span>
          <button
            onClick={() => {
              onClose();
              if (onOpenCart) onOpenCart();
            }}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
          >
            Shop Now
          </button>
        </div>
      </div>
    </div>
  );
};
