import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
  Check,
  Eye,
  ArrowRight,
  PackageX,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { Product } from '../types';
import { formatKSh } from '../utils/formatters';

interface RecommendedProductsSectionProps {
  currentProduct: Product;
  allProducts?: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  viewMode?: 'grid' | 'list';
}

interface ScoredRecommendation {
  product: Product;
  score: number;
  matchReason: string;
  priceDiff: number; // item.price - currentProduct.price
}

/**
 * Intelligent recommendation engine that suggests similar electronics or hardware
 * based on the current product category, subcategory, brand, and hardware compatibility.
 */
export function getCategoryRecommendations(
  currentProduct: Product,
  pool: Product[],
  limit = 3
): ScoredRecommendation[] {
  if (!pool || pool.length === 0) return [];

  // Exclude current product
  const candidates = pool.filter((p) => p.id !== currentProduct.id);

  // 1. Primary Priority: Exact Category Match
  const sameCategory = candidates.filter((p) => p.category === currentProduct.category);

  const scoredSameCategory: ScoredRecommendation[] = sameCategory.map((item) => {
    let score = 100;
    const cleanSubcat = item.subcategory || 'Hardware';
    let matchReason = `Similar ${cleanSubcat}`;

    // Subcategory synergy
    if (
      item.subcategory &&
      currentProduct.subcategory &&
      item.subcategory.toLowerCase() === currentProduct.subcategory.toLowerCase()
    ) {
      score += 60;
      matchReason = `Similar ${item.subcategory}`;
    }

    // Brand synergy or alternative
    if (item.brand.toLowerCase() === currentProduct.brand.toLowerCase()) {
      score += 25;
      matchReason = `Alternative from ${item.brand}`;
    }

    // Availability boost
    const stock = typeof item.stockUnits === 'number' ? item.stockUnits : item.inStock ? 1 : 0;
    if (item.inStock && stock > 0) {
      score += 30;
    } else {
      score -= 30;
    }

    // Rating boost
    score += (item.rating || 4) * 5;

    // Price proximity boost (comparing items in similar budget bracket)
    if (currentProduct.price > 0) {
      const ratio = item.price / currentProduct.price;
      if (ratio >= 0.6 && ratio <= 1.5) {
        score += 25;
      }
    }

    const priceDiff = item.price - currentProduct.price;

    return { product: item, score, matchReason, priceDiff };
  });

  scoredSameCategory.sort((a, b) => b.score - a.score);

  // If we have enough recommendations from the exact category, return them
  if (scoredSameCategory.length >= limit) {
    return scoredSameCategory.slice(0, limit);
  }

  // 2. Secondary Category Matches: Related Electronics & Hardware categories
  const selectedIds = new Set([currentProduct.id, ...scoredSameCategory.map((s) => s.product.id)]);
  const remainingCandidates = candidates.filter((p) => !selectedIds.has(p.id));

  // Map of related hardware categories
  const complementaryHardware: Record<string, string[]> = {
    'Networking & CCTV': ['Power & UPS', 'Computer Accessories', 'POS Systems & Retail'],
    'Power & UPS': ['Networking & CCTV', 'Laptops & Computers', 'POS Systems & Retail'],
    'POS Systems & Retail': ['Computer Accessories', 'Power & UPS', 'Laptops & Computers'],
    'Laptops & Computers': ['Computer Accessories', 'Power & UPS', 'Smartphones & Tablets'],
    'Smartphones & Tablets': ['Computer Accessories', 'Audio & Appliances'],
    'Computer Accessories': ['Laptops & Computers', 'Power & UPS', 'Networking & CCTV'],
    'Audio & Appliances': ['Smartphones & Tablets', 'Computer Accessories'],
  };

  const relatedCategories = complementaryHardware[currentProduct.category] || ['Computer Accessories'];

  const scoredRelated: ScoredRecommendation[] = remainingCandidates.map((item) => {
    let score = 20;
    let matchReason = 'Related Hardware';

    if (relatedCategories.includes(item.category)) {
      score += 40;
      matchReason = `Related ${item.category.split('&')[0].trim()}`;
    }

    const stock = typeof item.stockUnits === 'number' ? item.stockUnits : item.inStock ? 1 : 0;
    if (item.inStock && stock > 0) {
      score += 20;
    }

    score += (item.rating || 4) * 3;
    const priceDiff = item.price - currentProduct.price;

    return { product: item, score, matchReason, priceDiff };
  });

  scoredRelated.sort((a, b) => b.score - a.score);

  const combined = [...scoredSameCategory, ...scoredRelated];
  return combined.slice(0, limit);
}

/**
 * Format category label for compact display
 */
function getCategoryShortLabel(category: string): string {
  switch (category) {
    case 'Laptops & Computers':
      return 'Laptops & PCs';
    case 'Smartphones & Tablets':
      return 'Smartphones';
    case 'POS Systems & Retail':
      return 'POS Hardware';
    case 'Computer Accessories':
      return 'Accessories';
    case 'Networking & CCTV':
      return 'Networking';
    case 'Power & UPS':
      return 'Power & UPS';
    case 'Audio & Appliances':
      return 'Appliances';
    default:
      return category.split('&')[0].trim();
  }
}

export const RecommendedProductsSection: React.FC<RecommendedProductsSectionProps> = ({
  currentProduct,
  allProducts,
  onSelectProduct,
  onAddToCart,
  viewMode = 'grid',
}) => {
  const isList = viewMode === 'list';
  const [isExpanded, setIsExpanded] = useState(false);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  // Compute recommendations strictly from live products
  const recommendations = useMemo(() => {
    const pool = allProducts && allProducts.length > 0 ? allProducts : [];
    return getCategoryRecommendations(currentProduct, pool, 3);
  }, [currentProduct, allProducts]);

  if (recommendations.length === 0) return null;

  const categoryShort = getCategoryShortLabel(currentProduct.category);
  const previewItems = isExpanded ? recommendations : recommendations.slice(0, 2);

  const handleQuickAdd = (p: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(p);
    setAddedProductId(p.id);
    setTimeout(() => {
      setAddedProductId((prev) => (prev === p.id ? null : prev));
    }, 1500);
  };

  return (
    <div
      id={`recommended-products-${currentProduct.id}`}
      onClick={(e) => e.stopPropagation()}
      className={`mt-2.5 pt-2.5 border-t border-slate-200/80 bg-slate-50/75 transition-all duration-200 ${
        isList
          ? 'rounded-lg p-2.5 border border-slate-200/60'
          : '-mx-3 -mb-3 p-2.5 rounded-b-lg'
      }`}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-1 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-3 h-3 text-[#0052cc]" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-900 block truncate leading-tight">
              Recommended Products
            </span>
            <span className="text-[9px] font-medium text-slate-500 block truncate">
              Similar in {categoryShort}
            </span>
          </div>
        </div>

        {/* Expand / Collapse Control */}
        <button
          type="button"
          id={`toggle-recommended-${currentProduct.id}`}
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(!isExpanded);
          }}
          className="flex items-center gap-1 text-[10px] font-semibold text-slate-600 hover:text-[#0052cc] bg-white border border-gray-200 hover:border-blue-300 px-1.5 py-0.5 rounded shadow-2xs transition-colors flex-shrink-0"
          title={isExpanded ? 'Collapse recommended items' : 'Expand all similar models'}
        >
          <span>{recommendations.length} Similar</span>
          {isExpanded ? (
            <ChevronUp className="w-3 h-3 text-slate-400" />
          ) : (
            <ChevronDown className="w-3 h-3 text-slate-400" />
          )}
        </button>
      </div>

      {/* Recommended Items Grid/List */}
      <div className="space-y-1.5">
        {previewItems.map(({ product: rec, matchReason, priceDiff }) => {
          const recStock =
            typeof rec.stockUnits === 'number'
              ? rec.stockUnits
              : rec.inStock
              ? 1
              : 0;
          const isRecOutOfStock = !rec.inStock || recStock <= 0;
          const isRecLowStock = !isRecOutOfStock && recStock <= 5;
          const isJustAdded = addedProductId === rec.id;

          return (
            <div
              key={rec.id}
              id={`rec-item-${rec.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectProduct(rec);
              }}
              className="group/item flex items-center gap-2 p-1.5 rounded-md bg-white border border-gray-200/90 hover:border-blue-400 hover:shadow-xs transition-all cursor-pointer"
            >
              {/* Product Thumbnail */}
              <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded overflow-hidden flex-shrink-0 bg-gray-50 border border-gray-100">
                <img
                  src={rec.images[0]}
                  alt={rec.name}
                  className="w-full h-full object-cover group-hover/item:scale-105 transition-transform duration-200"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
                {rec.discountPercent && (
                  <span className="absolute top-0 left-0 bg-[#e61e2b] text-white text-[8px] font-black px-0.5 rounded-br">
                    -{rec.discountPercent}%
                  </span>
                )}
              </div>

              {/* Product Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1 text-[9px] text-gray-400 leading-none">
                  <span className="font-semibold text-slate-600 truncate">{rec.brand}</span>
                  <span>•</span>
                  <span className="text-amber-700 font-medium truncate">{matchReason}</span>
                </div>

                <p className="text-[11px] font-medium text-slate-800 group-hover/item:text-[#0052cc] truncate leading-tight mt-0.5">
                  {rec.name}
                </p>

                <div className="flex items-center justify-between gap-1 mt-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-black text-slate-900">
                      {formatKSh(rec.price)}
                    </span>

                    {/* Price comparison delta */}
                    {priceDiff !== 0 && (
                      <span
                        className={`text-[9px] font-bold px-1 py-0.2 rounded leading-tight ${
                          priceDiff < 0
                            ? 'text-emerald-700 bg-emerald-50'
                            : 'text-slate-500 bg-slate-100'
                        }`}
                        title={
                          priceDiff < 0
                            ? `KSh ${Math.abs(priceDiff).toLocaleString()} cheaper than ${currentProduct.brand}`
                            : `KSh ${Math.abs(priceDiff).toLocaleString()} more than ${currentProduct.brand}`
                        }
                      >
                        {priceDiff < 0
                          ? `-KSh ${Math.abs(priceDiff).toLocaleString()}`
                          : `+KSh ${Math.abs(priceDiff).toLocaleString()}`}
                      </span>
                    )}
                  </div>

                  {/* Stock micro-pill */}
                  {isRecOutOfStock ? (
                    <span className="text-[8px] font-bold text-rose-600 uppercase">Out</span>
                  ) : isRecLowStock ? (
                    <span className="text-[8px] font-bold text-amber-700">
                      {recStock} left
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {/* View Details */}
                <button
                  type="button"
                  id={`view-rec-${rec.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectProduct(rec);
                  }}
                  className="p-1.5 rounded text-gray-400 hover:text-slate-800 hover:bg-gray-100 transition-colors"
                  title="View specifications"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>

                {/* Quick Add to Cart */}
                {isRecOutOfStock ? (
                  <button
                    type="button"
                    disabled
                    onClick={(e) => e.stopPropagation()}
                    className="p-1.5 rounded bg-gray-100 text-gray-300 cursor-not-allowed"
                    title="Out of stock"
                  >
                    <PackageX className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    id={`add-rec-cart-${rec.id}`}
                    onClick={(e) => handleQuickAdd(rec, e)}
                    className={`p-1.5 rounded transition-all duration-200 ${
                      isJustAdded
                        ? 'bg-emerald-600 text-white shadow-xs scale-105'
                        : 'bg-blue-50 hover:bg-[#0052cc] text-[#0052cc] hover:text-white'
                    }`}
                    title={isJustAdded ? 'Added to cart!' : `Add ${rec.brand} to cart`}
                  >
                    {isJustAdded ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <ShoppingCart className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Show More / Show Less Footer Link if there are more than previewItems */}
      {!isExpanded && recommendations.length > 2 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(true);
          }}
          className="w-full mt-1.5 pt-1 border-t border-slate-200/60 text-center text-[10px] font-semibold text-[#0052cc] hover:text-[#0747a6] flex items-center justify-center gap-1 transition-colors"
        >
          <span>+{recommendations.length - 2} more similar {categoryShort} option</span>
          <ArrowRight className="w-2.5 h-2.5" />
        </button>
      )}

      {isExpanded && recommendations.length > 2 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(false);
          }}
          className="w-full mt-1.5 pt-1 border-t border-slate-200/60 text-center text-[10px] font-semibold text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1 transition-colors"
        >
          <span>Show fewer recommendations</span>
          <ChevronUp className="w-2.5 h-2.5" />
        </button>
      )}
    </div>
  );
};
