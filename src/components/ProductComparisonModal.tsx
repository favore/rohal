import React, { useState } from 'react';
import {
  X,
  Scale,
  Check,
  ShoppingCart,
  Trash2,
  Plus,
  Star,
  ShieldCheck,
  Truck,
  Zap,
  RotateCcw,
  Sparkles,
  Info,
  ChevronDown,
} from 'lucide-react';
import { Product } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';

interface ProductComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  compareProductIds: string[];
  products: Product[];
  onRemoveFromCompare: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onClearCompare: () => void;
  onAddProductToCompare: (productId: string) => void;
  expressBadgeLabel?: string;
}

export const ProductComparisonModal: React.FC<ProductComparisonModalProps> = ({
  isOpen,
  onClose,
  compareProductIds = [],
  products = [],
  onRemoveFromCompare,
  onAddToCart,
  onSelectProduct,
  onClearCompare,
  onAddProductToCompare,
  expressBadgeLabel,
}) => {
  const [highlightDifferences, setHighlightDifferences] = useState(false);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorSearch, setSelectorSearch] = useState('');

  const safeCompareIds = Array.isArray(compareProductIds) ? compareProductIds : [];
  const safeProducts = Array.isArray(products) ? products : [];

  const comparedProducts = safeCompareIds
    .map((id) => safeProducts.find((p) => p.id === id))
    .filter((p): p is Product => p !== undefined);

  // Available products to add if fewer than 3
  const availableToAdd = safeProducts.filter(
    (p) => !safeCompareIds.includes(p.id) &&
      (selectorSearch === '' ||
        p.name?.toLowerCase().includes(selectorSearch.toLowerCase()) ||
        p.brand?.toLowerCase().includes(selectorSearch.toLowerCase()) ||
        p.category?.toLowerCase().includes(selectorSearch.toLowerCase()))
  );

  // Helper to check if spec values differ across compared products
  const isDifferent = (getter: (p: Product) => string | number | boolean | undefined) => {
    if (comparedProducts.length < 2) return false;
    const firstVal = getter(comparedProducts[0]);
    return comparedProducts.some((p) => getter(p) !== firstVal);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-5xl rounded-xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col my-auto border border-gray-200">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#0052cc] flex items-center justify-center text-white font-black">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white">Compare Tech &amp; Electronics</h2>
                <span className="bg-blue-500/20 text-blue-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-400/30">
                  {comparedProducts.length} of 3 selected
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                Side-by-side technical specs, Kenyan pricing, warranty &amp; delivery speed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {comparedProducts.length > 1 && (
              <label className="hidden sm:flex items-center gap-2 text-xs text-gray-300 cursor-pointer bg-slate-800 px-2.5 py-1 rounded border border-slate-700">
                <input
                  type="checkbox"
                  checked={highlightDifferences}
                  onChange={(e) => setHighlightDifferences(e.target.checked)}
                  className="rounded text-[#0052cc] focus:ring-0 w-3.5 h-3.5"
                />
                <span>Highlight Differences</span>
              </label>
            )}

            {comparedProducts.length > 0 && (
              <button
                onClick={onClearCompare}
                className="text-gray-400 hover:text-rose-400 text-xs transition-colors flex items-center gap-1"
                title="Clear all compared items"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear All</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body / Comparison Table */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {comparedProducts.length === 0 ? (
            <div className="text-center py-16 text-gray-500 space-y-3">
              <Scale className="w-14 h-14 mx-auto text-gray-300" />
              <h3 className="text-base font-bold text-slate-800">No products in comparison</h3>
              <p className="text-xs max-w-md mx-auto text-gray-500">
                Select up to three laptops, smartphones, POS systems, or accessories by clicking the &ldquo;Compare&rdquo; button on any product card.
              </p>
              <button
                onClick={onClose}
                className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-5 py-2 rounded text-xs font-bold transition-colors"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Top product cards column grid */}
              <div className={`grid grid-cols-1 ${comparedProducts.length === 1 ? 'sm:grid-cols-2' : comparedProducts.length === 2 ? 'sm:grid-cols-2 md:grid-cols-3' : 'sm:grid-cols-3'} gap-4`}>
                {comparedProducts.map((p) => (
                  <div
                    key={p.id}
                    className="bg-slate-50 border border-gray-200 rounded-lg p-3.5 relative flex flex-col justify-between hover:border-amber-400 transition-colors"
                  >
                    <button
                      onClick={() => onRemoveFromCompare(p.id)}
                      className="absolute top-2 right-2 text-gray-400 hover:text-rose-600 p-1 rounded-full bg-white shadow-xs border border-gray-200 transition-colors"
                      title="Remove from comparison"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>

                    <div>
                      <div
                        onClick={() => {
                          onClose();
                          onSelectProduct(p);
                        }}
                        className="aspect-square bg-white rounded-md overflow-hidden p-2 flex items-center justify-center border border-gray-100 cursor-pointer mb-2 group"
                      >
                        <img
                          src={p.images?.[0] || DEFAULT_PRODUCT_THUMB}
                          alt={p.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-bold uppercase mb-1">
                        <span>{p.brand}</span>
                        <span>•</span>
                        <span className="text-emerald-700">{p.condition}</span>
                      </div>

                      <h4
                        onClick={() => {
                          onClose();
                          onSelectProduct(p);
                        }}
                        className="font-bold text-xs text-slate-900 line-clamp-2 hover:text-[#0052cc] cursor-pointer mb-2"
                      >
                        {p.name}
                      </h4>

                      <div className="flex items-center gap-1.5 text-xs text-amber-500 mb-2">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-bold text-slate-800">{p.rating}</span>
                        <span className="text-[10px] text-gray-400">({p.reviewsCount})</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-gray-200">
                      <div className="flex items-baseline gap-2 mb-2 tabular-nums">
                        <span className="text-base font-extrabold text-slate-900">
                          {formatKSh(p.price)}
                        </span>
                        {p.originalPrice && (
                          <span className="text-[11px] text-gray-400 line-through">
                            {formatKSh(p.originalPrice)}
                          </span>
                        )}
                        {p.discountPercent && (
                          <span className="text-[10px] font-black text-[#e61e2b]">
                            -{p.discountPercent}%
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => onAddToCart(p)}
                        className="w-full bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-bold py-2 rounded flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Add to Cart</span>
                      </button>
                    </div>
                  </div>
                ))}

                {/* Slot to add another product if fewer than 3 */}
                {comparedProducts.length < 3 && (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center text-center bg-gray-50/50 hover:bg-gray-50 transition-colors min-h-[260px]">
                    <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-[#0052cc] mb-2">
                      <Plus className="w-5 h-5" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 mb-1">Add Another Product</h4>
                    <p className="text-[11px] text-gray-500 mb-3 max-w-[180px]">
                      Compare with another model ({3 - comparedProducts.length} slot{3 - comparedProducts.length > 1 ? 's' : ''} left)
                    </p>

                    <div className="w-full relative">
                      <button
                        onClick={() => setSelectorOpen(!selectorOpen)}
                        className="w-full bg-white border border-gray-300 hover:border-blue-500 text-slate-700 text-xs font-semibold py-1.5 px-3 rounded flex items-center justify-between"
                      >
                        <span>Choose product...</span>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                      </button>

                      {selectorOpen && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-20 max-h-56 overflow-y-auto p-1 text-left">
                          <input
                            type="text"
                            placeholder="Search catalog..."
                            value={selectorSearch}
                            onChange={(e) => setSelectorSearch(e.target.value)}
                            className="w-full px-2 py-1 text-xs border border-gray-200 rounded mb-1 focus:outline-none focus:border-[#0052cc]"
                          />
                          {availableToAdd.slice(0, 8).map((prod) => (
                            <button
                              key={prod.id}
                              onClick={() => {
                                onAddProductToCompare(prod.id);
                                setSelectorOpen(false);
                                setSelectorSearch('');
                              }}
                              className="w-full p-1.5 hover:bg-blue-50 rounded text-left flex items-center gap-2 transition-colors"
                            >
                              <img
                                src={prod.images?.[0] || DEFAULT_PRODUCT_THUMB}
                                alt={prod.name}
                                className="w-7 h-7 object-cover rounded"
                                referrerPolicy="no-referrer"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-bold text-slate-800 truncate">{prod.name}</p>
                                <p className="text-[10px] text-gray-500">{formatKSh(prod.price)}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Specifications Matrix Table */}
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-xs">
                <div className="bg-slate-100 px-4 py-2.5 border-b border-gray-200 font-extrabold text-xs uppercase tracking-wider text-slate-800 flex items-center justify-between">
                  <span>Detailed Specifications &amp; Features</span>
                  {highlightDifferences && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                      Highlighting Differences in Yellow
                    </span>
                  )}
                </div>

                <div className="divide-y divide-gray-200 text-xs">
                  {/* Category & Subcategory */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.category) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Category</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-800 font-medium px-2">
                        {p.category} ({p.subcategory})
                      </span>
                    ))}
                  </div>

                  {/* Pricing */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.price) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Selling Price</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-900 font-extrabold text-sm px-2 text-[#0052cc] tabular-nums">
                        {formatKSh(p.price)}
                      </span>
                    ))}
                  </div>

                  {/* Condition */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.condition) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Item Condition</span>
                    {comparedProducts.map((p) => (
                      <div key={p.id} className="px-2">
                        <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded ${
                          p.condition === 'Brand New'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-800'
                        }`}>
                          {p.condition}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* In Stock & Availability */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.stockUnits) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Stock Availability</span>
                    {comparedProducts.map((p) => (
                      <div key={p.id} className="px-2 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="text-emerald-700 font-bold">{p.stockUnits} units in stock</span>
                      </div>
                    ))}
                  </div>

                  {/* Processor */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.specs?.processor) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Processor / CPU</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-800 px-2 font-medium">
                        {p.specs?.processor || 'N/A (Accessory/POS)'}
                      </span>
                    ))}
                  </div>

                  {/* RAM */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.specs?.ram) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Installed RAM</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-800 px-2 font-semibold">
                        {p.specs?.ram || 'N/A'}
                      </span>
                    ))}
                  </div>

                  {/* Storage */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.specs?.storage) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Storage Capacity</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-800 px-2 font-semibold">
                        {p.specs?.storage || 'N/A'}
                      </span>
                    ))}
                  </div>

                  {/* Screen & Display */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.specs?.screenSize) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Display / Screen</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-800 px-2 font-medium">
                        {p.specs?.screenSize || p.specs?.display || 'N/A'}
                      </span>
                    ))}
                  </div>

                  {/* Operating System */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.specs?.os) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Operating System</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-800 px-2 font-medium">
                        {p.specs?.os || 'Standard Firmware'}
                      </span>
                    ))}
                  </div>

                  {/* Graphics / GPU */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.specs?.graphics) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Graphics</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-800 px-2">
                        {p.specs?.graphics || 'Integrated'}
                      </span>
                    ))}
                  </div>

                  {/* Battery */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.specs?.battery) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Battery / Power</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="text-slate-800 px-2">
                        {p.specs?.battery || 'AC Mains Power'}
                      </span>
                    ))}
                  </div>

                  {/* Official Warranty */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.warranty) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Warranty Protection</span>
                    {comparedProducts.map((p) => (
                      <div key={p.id} className="px-2 flex items-center gap-1.5 text-slate-800 font-semibold">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>{p.warranty}</span>
                      </div>
                    ))}
                  </div>

                  {/* Delivery Speed */}
                  <div className={`grid grid-cols-4 p-3 items-center ${highlightDifferences && isDifferent((p) => p.isExpressDelivery) ? 'bg-amber-50/70' : 'hover:bg-gray-50/50'}`}>
                    <span className="font-bold text-slate-700">Fulfillment Speed</span>
                    {comparedProducts.map((p) => (
                      <div key={p.id} className="px-2">
                        {p.isExpressDelivery ? (
                          <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded text-[10px]">
                            <Truck className="w-3 h-3" />
                            <span>{expressBadgeLabel || 'Rohal Express (24h)'}</span>
                          </span>
                        ) : (
                          <span className="text-gray-500">Standard (2-3 Days)</span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* SKU Reference */}
                  <div className="grid grid-cols-4 p-3 items-center bg-gray-50/30">
                    <span className="font-bold text-slate-700">Official SKU</span>
                    {comparedProducts.map((p) => (
                      <span key={p.id} className="font-mono text-gray-500 text-[11px] px-2">
                        {p.sku}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-5 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
          <span>Compare up to 3 hardware units simultaneously</span>
          <button
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-1.5 rounded font-bold transition-colors"
          >
            Close Comparison
          </button>
        </div>
      </div>
    </div>
  );
};
