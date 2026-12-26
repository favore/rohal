import React, { useState } from 'react';
import {
  History,
  ShoppingCart,
  Heart,
  Eye,
  Trash2,
  Star,
  Check,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Product } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';

interface RecentlyViewedSectionProps {
  products: Product[];
  recentlyViewedIds: string[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onClearHistory: () => void;
  wishlistIds?: string[];
  onToggleWishlist?: (productId: string) => void;
}

export const RecentlyViewedSection: React.FC<RecentlyViewedSectionProps> = ({
  products = [],
  recentlyViewedIds = [],
  onSelectProduct,
  onAddToCart,
  onClearHistory,
  wishlistIds = [],
  onToggleWishlist,
}) => {
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Resolve the last 5 products in order of recently viewed
  const safeProducts = Array.isArray(products) ? products : [];
  const safeIds = Array.isArray(recentlyViewedIds) ? recentlyViewedIds.slice(0, 5) : [];

  const recentProducts = safeIds
    .map((id) => safeProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  if (recentProducts.length === 0) {
    return null;
  }

  const handleAddToCartClick = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    onAddToCart(product);
    setAddedProductId(product.id);
    setTimeout(() => {
      setAddedProductId(null);
    }, 1500);
  };

  const handleImageError = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section id="recently-viewed-products-section" className="max-w-7xl mx-auto px-4 pt-5">
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-3 sm:px-5 flex items-center justify-between gap-3 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400 shadow-inner">
              <History className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-white">
                  Recently Viewed Products
                </h3>
                <span className="bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-400/30">
                  Last {recentProducts.length} {recentProducts.length === 1 ? 'Item' : 'Items'}
                </span>
              </div>
              <p className="text-[11px] text-gray-300 hidden sm:block">
                Pick up where you left off in this browsing session
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearHistory}
            className="flex items-center gap-1.5 text-xs text-gray-300 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 px-2.5 py-1.5 rounded border border-slate-700 transition-colors cursor-pointer"
            title="Clear recently viewed items from this session"
          >
            <Trash2 className="w-3.5 h-3.5 text-gray-400" />
            <span className="hidden sm:inline">Clear History</span>
          </button>
        </div>

        {/* Product Cards Row */}
        <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 bg-slate-50/40">
          {recentProducts.map((product, idx) => {
            const isWishlisted = wishlistIds.includes(product.id);
            const isAdded = addedProductId === product.id;
            const hasDiscount =
              product.originalPrice && product.originalPrice > product.price;
            const discountPercent = hasDiscount
              ? Math.round(
                  ((product.originalPrice! - product.price) / product.originalPrice!) * 100
                )
              : 0;

            const imgSrc = failedImages[product.id]
              ? DEFAULT_PRODUCT_THUMB
              : product.images?.[0] || DEFAULT_PRODUCT_THUMB;

            return (
              <div
                key={product.id}
                onClick={() => onSelectProduct(product)}
                className="group relative bg-white border border-gray-200 hover:border-amber-400 hover:shadow-md rounded-lg p-3 flex flex-col justify-between cursor-pointer transition-all duration-200"
              >
                {/* Top Badges & Wishlist */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1">
                    {hasDiscount ? (
                      <span className="bg-red-500 text-white font-black text-[10px] px-1.5 py-0.5 rounded">
                        -{discountPercent}%
                      </span>
                    ) : (
                      <span className="bg-slate-100 text-slate-700 font-bold text-[9px] px-1.5 py-0.5 rounded flex items-center gap-1 border border-slate-200">
                        <Clock className="w-2.5 h-2.5 text-amber-500" />
                        <span>#{idx + 1} Viewed</span>
                      </span>
                    )}
                  </div>

                  {onToggleWishlist && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(product.id);
                      }}
                      className="p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
                      title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    >
                      <Heart
                        className={`w-4 h-4 transition-colors ${
                          isWishlisted
                            ? 'text-red-500 fill-red-500'
                            : 'text-gray-400 hover:text-red-500'
                        }`}
                      />
                    </button>
                  )}
                </div>

                {/* Product Thumbnail */}
                <div className="aspect-square w-full rounded bg-gray-50 overflow-hidden mb-2 relative flex items-center justify-center p-2 border border-gray-100 group-hover:border-amber-200 transition-colors">
                  <img
                    src={imgSrc}
                    alt={product.name}
                    onError={() => handleImageError(product.id)}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-0.5 truncate">
                      {product.brand || product.category}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#0052cc] line-clamp-2 leading-snug transition-colors mb-1">
                      {product.name}
                    </h4>

                    {/* Rating */}
                    <div className="flex items-center gap-1 mb-2">
                      <div className="flex text-amber-400">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700">
                        {typeof product.rating === 'number' && product.rating > 0 ? product.rating.toFixed(1) : '0.0'}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        ({product.reviewsCount || 0})
                      </span>
                    </div>
                  </div>

                  {/* Price & Add to Cart */}
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <div className="flex items-baseline gap-1.5 mb-2 tabular-nums">
                      <span className="text-sm sm:text-base font-black text-slate-900">
                        {formatKSh(product.price)}
                      </span>
                      {hasDiscount && (
                        <span className="text-[11px] text-gray-400 line-through">
                          {formatKSh(product.originalPrice!)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleAddToCartClick(e, product)}
                      className={`w-full py-1.5 px-2.5 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                        isAdded
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#0052cc] hover:bg-[#0747a6] active:scale-95 text-white'
                      }`}
                      title="Add to Shopping Cart"
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added to Cart!</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
