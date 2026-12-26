import React, { useState, useMemo } from 'react';
import {
  Star,
  ShoppingCart,
  Heart,
  ArrowRight,
  MessageSquareQuote,
  Award,
  Laptop,
} from 'lucide-react';
import { Product, ProductCategory } from '../types';
import { formatKSh } from '../utils/formatters';
import { getProductRatingWithReviews, ProductReviewSummary } from '../utils/reviews';
import { ReviewsPluginConfig } from '../utils/pluginBridge';

interface TopRatedProductsSectionProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  wishlistIds?: string[];
  onToggleWishlist?: (productId: string) => void;
  onFilterByTopRated?: () => void;
  reviewsConfig?: ReviewsPluginConfig;
}

type TopRatedCategoryFilter =
  | 'All'
  | 'Laptops & Computers'
  | 'POS Systems & Retail'
  | 'Smartphones & Tablets'
  | 'Other';

type TopRatedSortMode = 'rating-desc' | 'reviews-desc' | 'price-asc';

interface EnrichedTopRatedProduct {
  product: Product;
  summary: ProductReviewSummary;
}

export const TopRatedProductsSection: React.FC<TopRatedProductsSectionProps> = ({
  products = [],
  onSelectProduct,
  onAddToCart,
  wishlistIds = [],
  onToggleWishlist,
  onFilterByTopRated,
  reviewsConfig,
}) => {
  const configuredMin = reviewsConfig?.topRatedMinScore && reviewsConfig.topRatedMinScore >= 4.8 ? 4.8 : 4.5;
  const maxItemsCap = reviewsConfig?.topRatedMaxItems || 6;

  const [selectedCategory, setSelectedCategory] = useState<TopRatedCategoryFilter>('All');
  const [minThreshold, setMinThreshold] = useState<4.5 | 4.8>(configuredMin);
  const [sortMode, setSortMode] = useState<TopRatedSortMode>('rating-desc');
  const [showAll, setShowAll] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Compute all products with 4.5+ average rating using verified customer review data
  const allTopRated = useMemo<EnrichedTopRatedProduct[]>(() => {
    const safeList = Array.isArray(products) ? products : [];
    const baseMin = reviewsConfig?.topRatedMinScore || 4.5;
    return safeList
      .filter((p) => Boolean(p))
      .map((product) => ({
        product,
        summary: getProductRatingWithReviews(product),
      }))
      .filter((item) => item.summary.totalReviews > 0 && item.summary.averageRating >= baseMin);
  }, [products, reviewsConfig?.topRatedMinScore]);

  // Aggregate metrics across all 4.5+ rated products
  const aggregateMetrics = useMemo(() => {
    if (allTopRated.length === 0) {
      return { avgRating: 0, totalReviews: 0, count: 0 };
    }
    const sumRating = allTopRated.reduce((acc, item) => acc + item.summary.averageRating, 0);
    const totalReviews = allTopRated.reduce((acc, item) => acc + item.summary.totalReviews, 0);
    return {
      avgRating: Number((sumRating / allTopRated.length).toFixed(2)),
      totalReviews,
      count: allTopRated.length,
    };
  }, [allTopRated]);

  // Filtered and sorted items for display
  const displayedItems = useMemo(() => {
    const filtered = allTopRated
      .filter((item) => item.summary.averageRating >= minThreshold)
      .filter((item) => {
        if (selectedCategory === 'All') return true;
        if (selectedCategory === 'Other') {
          return (
            item.product.category !== 'Laptops & Computers' &&
            item.product.category !== 'POS Systems & Retail' &&
            item.product.category !== 'Smartphones & Tablets'
          );
        }
        return item.product.category === (selectedCategory as ProductCategory);
      })
      .sort((a, b) => {
        if (sortMode === 'reviews-desc') {
          if (b.summary.totalReviews !== a.summary.totalReviews) {
            return b.summary.totalReviews - a.summary.totalReviews;
          }
          return b.summary.averageRating - a.summary.averageRating;
        }
        if (sortMode === 'price-asc') {
          return a.product.price - b.product.price;
        }
        // Default: highest average rating first, tie-break by total reviews
        if (b.summary.averageRating !== a.summary.averageRating) {
          return b.summary.averageRating - a.summary.averageRating;
        }
        return b.summary.totalReviews - a.summary.totalReviews;
      });

    return showAll ? filtered.slice(0, Math.max(12, maxItemsCap)) : filtered.slice(0, maxItemsCap);
  }, [allTopRated, minThreshold, selectedCategory, sortMode, showAll, maxItemsCap]);

  if (reviewsConfig && (reviewsConfig.enabled === false || reviewsConfig.showTopRatedShowcase === false)) {
    return null;
  }

  if (allTopRated.length === 0) return null;

  const categoryTabs: { id: TopRatedCategoryFilter; label: string }[] = [
    { id: 'All', label: 'All 4.5+ Rated' },
    { id: 'Laptops & Computers', label: 'Laptops & PCs' },
    { id: 'POS Systems & Retail', label: 'POS & Retail' },
    { id: 'Smartphones & Tablets', label: 'Smartphones' },
    { id: 'Other', label: 'Monitors & Accessories' },
  ];

  return (
    <section
      id="top-rated-products"
      aria-labelledby="top-rated-products-heading"
      className="max-w-7xl mx-auto px-4 pt-6"
    >
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Section Header Bar */}
        <div className="p-4 sm:px-6 sm:py-5 border-b border-slate-200 bg-slate-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold">
              <Award className="w-4 h-4 shrink-0" />
              <span>Customer Verified Excellence</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{(reviewsConfig?.topRatedMinScore || 4.5).toFixed(1)}+ ★ Rating Standard</span>
              {reviewsConfig?.activeReviewPluginNames && reviewsConfig.activeReviewPluginNames.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300 font-semibold">
                    {reviewsConfig.activeReviewPluginNames[0]}
                  </span>
                </>
              )}
            </div>
            <h2
              id="top-rated-products-heading"
              className="text-lg sm:text-xl font-bold tracking-tight text-white"
            >
              Top Rated Products
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Highest-rated laptops, POS systems, and electronics holding a 4.5+ average star rating based on verified Kenyan customer reviews.
            </p>
          </div>

          {/* Aggregate Proof Metrics & Catalog Filter Action */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-300">
              <div>
                <div className="text-[11px] text-slate-400 font-sans">Avg Score</div>
                <div className="text-sm font-bold text-amber-400 flex items-center gap-1">
                  <span>{aggregateMetrics.avgRating}</span>
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                </div>
              </div>
              <span className="text-slate-700" aria-hidden="true">
                /
              </span>
              <div>
                <div className="text-[11px] text-slate-400 font-sans">Verified Reviews</div>
                <div className="text-sm font-bold text-white">
                  {aggregateMetrics.totalReviews.toLocaleString()}+
                </div>
              </div>
              <span className="text-slate-700" aria-hidden="true">
                /
              </span>
              <div>
                <div className="text-[11px] text-slate-400 font-sans">4.5+ Items</div>
                <div className="text-sm font-bold text-emerald-400">{aggregateMetrics.count}</div>
              </div>
            </div>

            {onFilterByTopRated && (
              <button
                id="filter-catalog-top-rated-btn"
                type="button"
                onClick={onFilterByTopRated}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Filter Catalog by 4.5+ ★</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Filter & Sort Controls Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Category Segmented Controls */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none p-1 bg-slate-200/70 rounded-lg">
            {categoryTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Threshold & Sort Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMinThreshold(4.5)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  minThreshold === 4.5
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                4.5+ ★ All
              </button>
              <button
                type="button"
                onClick={() => setMinThreshold(4.8)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  minThreshold === 4.8
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                4.8+ ★ Elite
              </button>
            </div>

            <select
              aria-label="Sort top rated products"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as TopRatedSortMode)}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="rating-desc">Sort: Highest Rating (5.0 → 4.5)</option>
              <option value="reviews-desc">Sort: Most Customer Reviews</option>
              <option value="price-asc">Sort: Price (Low to High)</option>
            </select>
          </div>
        </div>

        {/* Top Rated Products Grid */}
        <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedItems.map(({ product, summary }) => {
            const isWishlisted = wishlistIds.includes(product.id);
            const isOutOfStock = !product.inStock || product.stockUnits <= 0;
            const imgFailed = failedImages[product.id];
            const primaryImage = product.images?.[0];

            return (
              <article
                key={product.id}
                id={`top-rated-card-${product.id}`}
                onClick={() => onSelectProduct(product)}
                className="group bg-white border border-slate-200 hover:border-amber-400 rounded-xl p-4 flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  {/* Product Image Container with Image Load Handling */}
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 mb-3.5">
                    {primaryImage && !imgFailed ? (
                      <img
                        src={primaryImage}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 p-4 text-center">
                        <Laptop className="w-8 h-8 text-slate-400 mb-1.5" />
                        <span className="text-xs font-semibold text-slate-700 line-clamp-1">
                          {product.brand} {product.subcategory}
                        </span>
                      </div>
                    )}

                    {/* Subtle Single Top-Left Rating Score Tag */}
                    <div className="absolute top-2.5 left-2.5 bg-slate-950/90 text-white px-2.5 py-1 rounded-md flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                      <span>{summary.averageRating.toFixed(1)}</span>
                      <span className="text-slate-400 font-normal">
                        ({summary.totalReviews})
                      </span>
                    </div>

                    {/* Wishlist Button */}
                    {onToggleWishlist && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(product.id);
                        }}
                        aria-label={isWishlisted ? 'Remove from saved items' : 'Save item'}
                        className={`absolute top-2.5 right-2.5 p-2 rounded-full bg-white/90 hover:bg-white transition-colors cursor-pointer ${
                          isWishlisted ? 'text-rose-600' : 'text-slate-500 hover:text-rose-600'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600' : ''}`} />
                      </button>
                    )}
                  </div>

                  {/* Clean Unboxed Metadata */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                    <span className="uppercase font-semibold tracking-wide text-slate-600">
                      {product.brand}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{product.subcategory}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.condition}</span>
                  </div>

                  {/* Product Title */}
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 line-clamp-2 group-hover:text-[#0052cc] transition-colors leading-snug">
                    {product.name}
                  </h3>

                  {/* Star Bar & Verified Review Count */}
                  <div className="flex items-center gap-2 mt-2 text-xs">
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`Rated ${summary.averageRating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= Math.round(summary.averageRating)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {summary.averageRating.toFixed(1)} / 5.0
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {summary.totalReviews} verified reviews
                    </span>
                  </div>

                  {/* Highlighted Customer Review Excerpt from Existing Review Data */}
                  {summary.featuredReview && (
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                      <div className="flex items-start gap-1.5">
                        <MessageSquareQuote className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <p className="italic text-slate-700 line-clamp-2 leading-relaxed">
                          &ldquo;{summary.featuredReview.comment}&rdquo;
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pl-5">
                        <span className="font-semibold text-slate-800">
                          {summary.featuredReview.author}
                        </span>
                        {summary.featuredReview.location && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{summary.featuredReview.location}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-medium">Verified Buyer</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Price & Action Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="font-mono tabular-nums">
                    <div className="text-base font-bold text-slate-900">
                      {formatKSh(product.price)}
                    </div>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <div className="text-[11px] text-slate-400 line-through">
                        {formatKSh(product.originalPrice)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProduct(product);
                      }}
                      className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Reviews
                    </button>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isOutOfStock) onAddToCart(product);
                      }}
                      className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        isOutOfStock
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : 'bg-[#0052cc] hover:bg-[#0747a6] text-white'
                      }`}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>{isOutOfStock ? 'Sold Out' : 'Add to Cart'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Footer Expand / Collapse Toggle if more items qualify */}
        {allTopRated.length > maxItemsCap && (
          <div className="px-4 sm:px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-500 tabular-nums">
              Showing {displayedItems.length} of {allTopRated.length} products rated 4.5★ and above
            </span>
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="font-bold text-slate-900 hover:text-[#0052cc] transition-colors cursor-pointer whitespace-nowrap"
            >
              {showAll ? `Show Top ${maxItemsCap} Only` : `Show More Top Rated (${Math.min(Math.max(12, maxItemsCap), allTopRated.length)})`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
