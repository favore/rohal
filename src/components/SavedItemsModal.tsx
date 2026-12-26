import React from 'react';
import { X, Heart, ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';

interface SavedItemsModalProps {
  isOpen: boolean;
  onClose: () => void;
  wishlistIds: string[];
  products: Product[];
  onRemoveFromWishlist: (id: string) => void;
  onAddToCart: (p: Product) => void;
  onSelectProduct: (p: Product) => void;
}

export const SavedItemsModal: React.FC<SavedItemsModalProps> = ({
  isOpen,
  onClose,
  wishlistIds = [],
  products = [],
  onRemoveFromWishlist,
  onAddToCart,
  onSelectProduct,
}) => {
  if (!isOpen) return null;

  const safeProducts = Array.isArray(products) ? products : [];
  const safeWishlistIds = Array.isArray(wishlistIds) ? wishlistIds : [];
  const savedProducts = safeProducts.filter((p) => p && safeWishlistIds.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
            <h2 className="text-sm font-bold">My Saved Items ({savedProducts.length})</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 text-xs">
          {savedProducts.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-400 flex items-center justify-center mx-auto">
                <Heart className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">No saved items yet</h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">
                Click the heart icon on any product in the Rohal catalog to save it for later review.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {savedProducts.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div
                    onClick={() => {
                      onSelectProduct(p);
                      onClose();
                    }}
                    className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                  >
                    <img
                      src={p.images?.[0] || DEFAULT_PRODUCT_THUMB}
                      alt={p.name}
                      className="w-14 h-14 object-cover rounded border border-gray-200 flex-shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold">{p.brand}</span>
                      <h4 className="text-xs font-semibold text-slate-800 line-clamp-1 hover:text-[#0052cc]">
                        {p.name}
                      </h4>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="font-black text-slate-900">{formatKSh(p.price)}</span>
                        {p.originalPrice && (
                          <span className="text-[10px] text-gray-400 line-through">
                            {formatKSh(p.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => {
                        onAddToCart(p);
                        onClose();
                      }}
                      className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-3 py-1.5 rounded font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Add to Cart</span>
                    </button>
                    <button
                      onClick={() => onRemoveFromWishlist(p.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-gray-100 transition-colors"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
