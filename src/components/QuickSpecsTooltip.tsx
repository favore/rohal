import React from 'react';
import {
  Cpu,
  Zap,
  HardDrive,
  Monitor,
  Camera,
  Battery,
  ShieldCheck,
  Truck,
  ShoppingCart,
  Eye,
  X,
  PackageX,
  Sparkles,
  Wifi,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { Product } from '../types';
import { formatKSh } from '../utils/formatters';

interface QuickSpecsTooltipProps {
  product: Product;
  isOpen: boolean;
  onClose?: () => void;
  onAddToCart: (p: Product) => void;
  onViewDetails: (p: Product) => void;
  stockCount: number;
  isOutOfStock: boolean;
  deliveryEstimate: string;
  isList?: boolean;
  placement?: 'top' | 'bottom';
}

interface SpecItem {
  icon: React.ReactNode;
  label: string;
  value: string;
}

export const QuickSpecsTooltip: React.FC<QuickSpecsTooltipProps> = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
  onViewDetails,
  stockCount,
  isOutOfStock,
  deliveryEstimate,
  isList = false,
  placement = 'top',
}) => {
  if (!isOpen) return null;

  // Extract and format key specifications logically
  const specsList: SpecItem[] = [];
  const s = product.specs || {};

  if (s.processor) {
    specsList.push({
      icon: <Cpu className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'Processor',
      value: s.processor,
    });
  }

  if (s.ram) {
    specsList.push({
      icon: <Zap className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'RAM / Memory',
      value: s.ram,
    });
  }

  if (s.storage) {
    specsList.push({
      icon: <HardDrive className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'Storage',
      value: s.storage,
    });
  }

  if (s.screenSize || s.display) {
    specsList.push({
      icon: <Monitor className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'Display',
      value: (s.screenSize || s.display) as string,
    });
  }

  if (s.os) {
    specsList.push({
      icon: <Layers className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'OS / System',
      value: s.os,
    });
  }

  if (s.graphics) {
    specsList.push({
      icon: <Sparkles className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'Graphics',
      value: s.graphics,
    });
  }

  if (s.camera) {
    specsList.push({
      icon: <Camera className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'Camera',
      value: s.camera,
    });
  }

  if (s.battery) {
    specsList.push({
      icon: <Battery className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'Battery',
      value: s.battery,
    });
  }

  if (s.connectivity) {
    specsList.push({
      icon: <Wifi className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
      label: 'Ports & Wireless',
      value: s.connectivity,
    });
  }

  // If there are other custom specs not yet included, grab the first 2 remaining
  const handledKeys = new Set([
    'processor',
    'ram',
    'storage',
    'screenSize',
    'display',
    'os',
    'graphics',
    'camera',
    'battery',
    'connectivity',
    'warranty',
  ]);

  Object.entries(s).forEach(([key, val]) => {
    if (!handledKeys.has(key) && val && typeof val === 'string' && specsList.length < 6) {
      // Capitalize label
      const formattedLabel = key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (str) => str.toUpperCase());
      specsList.push({
        icon: <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />,
        label: formattedLabel,
        value: val,
      });
    }
  });

  const positionClasses = isList
    ? 'left-0 top-full mt-2 sm:left-52 sm:top-2'
    : placement === 'bottom'
    ? 'left-1/2 -translate-x-1/2 top-12 mt-1'
    : 'left-1/2 -translate-x-1/2 bottom-[calc(100%-12px)] mb-2';

  return (
    <div
      id={`quick-specs-tooltip-${product.id}`}
      onClick={(e) => e.stopPropagation()}
      className={`absolute z-50 bg-slate-900/95 backdrop-blur-md text-white rounded-xl shadow-2xl border border-slate-700/80 p-3.5 w-72 sm:w-80 pointer-events-auto transition-all duration-200 animate-in fade-in zoom-in-95 ${positionClasses}`}
      style={{
        filter: 'drop-shadow(0 20px 25px rgba(0, 0, 0, 0.45))',
      }}
    >
      {/* Tooltip Arrow Pointer */}
      {!isList && placement === 'top' && (
        <div
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-slate-900/95 rotate-45 border-r border-b border-slate-700/80 pointer-events-none"
          aria-hidden="true"
        />
      )}

      {!isList && placement === 'bottom' && (
        <div
          className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-slate-900/95 rotate-45 border-l border-t border-slate-700/80 pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* Header */}
      <div className="flex items-start justify-between pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-400 flex items-center gap-1">
              <Zap className="w-3 h-3 fill-amber-400" />
              Quick Specs
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-medium">
              {product.brand}
            </span>
            {product.condition && (
              <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded font-bold border border-amber-500/30">
                {product.condition}
              </span>
            )}
          </div>
          <h4 className="text-xs font-bold text-white mt-1 line-clamp-1">
            {product.name}
          </h4>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1"
            title="Close Quick Specs"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Specifications List */}
      <div className="py-2.5 space-y-1.5 max-h-52 overflow-y-auto pr-0.5 scrollbar-thin">
        {specsList.length > 0 ? (
          specsList.slice(0, 5).map((spec, index) => (
            <div
              key={index}
              className="flex items-start gap-2 text-[11px] bg-slate-800/60 hover:bg-slate-800 p-1.5 rounded-lg border border-slate-700/40 transition-colors"
            >
              <div className="mt-0.5">{spec.icon}</div>
              <div className="flex-1 min-w-0">
                <span className="text-slate-400 text-[10px] font-semibold block uppercase tracking-wider leading-none mb-0.5">
                  {spec.label}
                </span>
                <span className="text-slate-100 font-medium leading-snug line-clamp-2">
                  {spec.value}
                </span>
              </div>
            </div>
          ))
        ) : (
          <p className="text-xs text-slate-400 py-1 italic">
            {product.description.slice(0, 120)}...
          </p>
        )}
      </div>

      {/* Highlights: Warranty, Stock, Delivery */}
      <div className="pt-2 border-t border-slate-800/90 grid grid-cols-2 gap-1.5 text-[10px]">
        <div className="flex items-center gap-1 text-slate-300 bg-slate-800/40 px-2 py-1 rounded">
          <ShieldCheck className="w-3 h-3 text-emerald-400 flex-shrink-0" />
          <span className="truncate">{product.warranty}</span>
        </div>
        <div className="flex items-center gap-1 text-slate-300 bg-slate-800/40 px-2 py-1 rounded">
          <Truck className="w-3 h-3 text-sky-400 flex-shrink-0" />
          <span className="truncate">{deliveryEstimate}</span>
        </div>
      </div>

      {/* Price & Actions Row */}
      <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
        <div>
          <span className="text-xs text-slate-400 block leading-none text-[10px]">Price:</span>
          <span className="text-sm font-black text-amber-400">
            {formatKSh(product.price)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onViewDetails(product)}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 border border-slate-700"
            title="Open complete specifications and reviews modal"
          >
            <Eye className="w-3 h-3" />
            <span>Full View</span>
          </button>

          {isOutOfStock ? (
            <button
              type="button"
              disabled
              className="px-2.5 py-1.5 bg-slate-800 text-slate-500 text-xs font-bold rounded-lg cursor-not-allowed flex items-center gap-1"
            >
              <PackageX className="w-3 h-3" />
              <span>Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="px-3 py-1.5 bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-black rounded-lg transition-colors flex items-center gap-1 shadow-xs"
              title="Add this item straight to cart"
            >
              <ShoppingCart className="w-3 h-3" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
