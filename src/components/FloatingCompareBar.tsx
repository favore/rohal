import React from 'react';
import { Scale, X, ArrowRight, Trash2 } from 'lucide-react';
import { Product } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';

interface FloatingCompareBarProps {
  compareProductIds: string[];
  products: Product[];
  onOpenCompare: () => void;
  onRemoveFromCompare: (productId: string) => void;
  onClearCompare: () => void;
}

export const FloatingCompareBar: React.FC<FloatingCompareBarProps> = ({
  compareProductIds = [],
  products = [],
  onOpenCompare,
  onRemoveFromCompare,
  onClearCompare,
}) => {
  const safeCompareIds = Array.isArray(compareProductIds) ? compareProductIds : [];
  const safeProducts = Array.isArray(products) ? products : [];

  if (safeCompareIds.length === 0) return null;

  const compared = safeCompareIds
    .map((id) => safeProducts.find((p) => p.id === id))
    .filter((p): p is Product => p !== undefined);

  return (
    <div
      id="floating-compare-bar"
      className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-40 bg-slate-900 text-white rounded-xl shadow-2xl border border-blue-500/40 p-2.5 sm:p-3 flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-200 max-w-[calc(100vw-24px)]"
    >
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-[#0052cc] flex items-center justify-center text-white flex-shrink-0">
          <Scale className="w-4 h-4" />
        </div>
        <div className="hidden md:block">
          <p className="text-xs font-bold leading-tight">Compare ({compared.length}/3)</p>
          <p className="text-[10px] text-gray-400">Side-by-side specs</p>
        </div>
      </div>

      {/* Thumbnails of compared products */}
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {compared.map((prod) => (
          <div
            key={prod.id}
            className="relative group w-9 h-9 sm:w-10 sm:h-10 bg-white rounded-lg p-0.5 border border-slate-700 flex-shrink-0"
            title={prod.name}
          >
            <img
              src={prod.images?.[0] || DEFAULT_PRODUCT_THUMB}
              alt={prod.name}
              className="w-full h-full object-cover rounded"
              referrerPolicy="no-referrer"
            />
            <button
              onClick={() => onRemoveFromCompare(prod.id)}
              className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 hover:bg-rose-700 text-white rounded-full flex items-center justify-center text-[10px] opacity-90 group-hover:opacity-100 shadow-xs"
              title="Remove"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </div>
        ))}

        {/* Empty slots placeholders */}
        {Array.from({ length: 3 - compared.length }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="w-9 h-9 sm:w-10 sm:h-10 border border-dashed border-slate-700 rounded-lg flex items-center justify-center text-slate-600 text-xs flex-shrink-0"
          >
            +
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 pl-1 border-l border-slate-800 flex-shrink-0">
        <button
          onClick={onOpenCompare}
          className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-md transition-all hover:scale-105 cursor-pointer"
        >
          <span>Compare</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onClearCompare}
          className="p-1.5 text-gray-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
          title="Clear comparison list"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
