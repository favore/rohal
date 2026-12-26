import React, { useState, useRef, useEffect } from 'react';
import {
  Star,
  ShoppingCart,
  Heart,
  Eye,
  Check,
  ShieldCheck,
  Scale,
  AlertTriangle,
  PackageX,
  Truck,
  Zap,
  Store,
} from 'lucide-react';
import { Product } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';
import { RecommendedProductsSection } from './RecommendedProductsSection';
import { getProductDeliveryEstimate } from '../utils/shipping';
import { QuickSpecsTooltip } from './QuickSpecsTooltip';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  isCompared?: boolean;
  onToggleCompare?: (productId: string) => void;
  viewMode?: 'grid' | 'list';
  allProducts?: Product[];
  expressBadgeLabel?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  isCompared = false,
  onToggleCompare,
  viewMode = 'grid',
  allProducts,
  expressBadgeLabel,
}) => {
  const isList = viewMode === 'list';

  // Dynamic inventory status calculation based on current product data
  const stockCount =
    typeof product.stockUnits === 'number'
      ? product.stockUnits
      : product.inStock
      ? 1
      : 0;
  const isOutOfStock = !product.inStock || stockCount <= 0;
  const isLowStock = !isOutOfStock && stockCount <= 5;
  const isInStock = !isOutOfStock && !isLowStock;
  const deliveryEstimate = getProductDeliveryEstimate(product);

  const [showQuickSpecs, setShowQuickSpecs] = useState(false);
  const [tooltipPlacement, setTooltipPlacement] = useState<'top' | 'bottom'>('top');
  const cardRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      if (rect.top < 260) {
        setTooltipPlacement('bottom');
      } else {
        setTooltipPlacement('top');
      }
    }
    setShowQuickSpecs(true);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = setTimeout(() => {
      setShowQuickSpecs(false);
    }, 200);
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={cardRef}
      id={`product-card-${product.id}`}
      onClick={() => onSelectProduct(product)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group relative bg-white border rounded-lg cursor-pointer transform transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-xl hover:shadow-slate-900/15 ${
        showQuickSpecs ? 'z-30 shadow-xl' : 'hover:z-20'
      } ${
        isOutOfStock
          ? 'border-gray-200 hover:border-rose-300'
          : isLowStock
          ? 'border-amber-200/80 hover:border-amber-400'
          : 'border-gray-200 hover:border-amber-400'
      } ${
        isList ? 'flex flex-col sm:flex-row gap-4 p-4' : 'flex flex-col p-3'
      }`}
    >
      {/* Top Badges */}
      <div className="absolute top-2 left-2 z-10 flex flex-col gap-1 items-start">
        {/* Dynamic Inventory Status Badge */}
        {isOutOfStock ? (
          <span
            id={`badge-stock-out-${product.id}`}
            className="bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs flex items-center gap-1 uppercase tracking-wider"
          >
            <PackageX className="w-2.5 h-2.5 flex-shrink-0" />
            <span>Out of Stock</span>
          </span>
        ) : isLowStock ? (
          <span
            id={`badge-stock-low-${product.id}`}
            className="bg-amber-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs flex items-center gap-1 uppercase tracking-wider"
          >
            <AlertTriangle className="w-2.5 h-2.5 flex-shrink-0" />
            <span>Low Stock ({stockCount} Left)</span>
          </span>
        ) : (
          <span
            id={`badge-stock-in-${product.id}`}
            className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs flex items-center gap-0.5 uppercase tracking-wider"
          >
            <Check className="w-2.5 h-2.5 flex-shrink-0" />
            <span>In Stock</span>
          </span>
        )}

        {product.discountPercent && (
          <span className="bg-[#e61e2b] text-white text-[10px] font-black px-1.5 py-0.5 rounded shadow-xs">
            -{product.discountPercent}%
          </span>
        )}

        {/* Social Proof Review Badge if reviews exceed 5 */}
        {product.reviewsCount > 5 && (
          <span
            id={`badge-reviews-proof-${product.id}`}
            className="bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs flex items-center gap-1"
            title={`${product.reviewsCount} verified customer reviews`}
          >
            <Star className="w-2.5 h-2.5 fill-white text-white flex-shrink-0" />
            <span>{product.reviewsCount} Reviews</span>
          </span>
        )}

        {product.condition === 'Certified Refurbished' && (
          <span className="bg-slate-800 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs">
            Refurbished
          </span>
        )}
      </div>

      {/* Wishlist Heart Action */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleWishlist(product.id);
        }}
        className="absolute top-2 right-2 z-10 p-1.5 rounded-full bg-white/80 hover:bg-white text-gray-400 hover:text-rose-500 shadow-xs backdrop-blur-xs transition-colors"
        title={isWishlisted ? 'Remove from Saved' : 'Save for later'}
      >
        <Heart
          className={`w-4 h-4 ${
            isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-400'
          }`}
        />
      </button>

      {/* Compare Action */}
      {onToggleCompare && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleCompare(product.id);
          }}
          className={`absolute top-9 right-2 z-10 p-1.5 rounded-full shadow-xs backdrop-blur-xs transition-colors ${
            isCompared
              ? 'bg-slate-900 text-amber-400 shadow-sm'
              : 'bg-white/80 hover:bg-white text-gray-400 hover:text-slate-900'
          }`}
          title={isCompared ? 'Remove from comparison' : 'Compare product specs (up to 3)'}
        >
          <Scale className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Quick Specs Action Button */}
      <button
        type="button"
        id={`btn-quick-specs-icon-${product.id}`}
        onClick={(e) => {
          e.stopPropagation();
          if (showQuickSpecs) {
            setShowQuickSpecs(false);
          } else {
            handleMouseEnter();
          }
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`absolute top-16 right-2 z-10 p-1.5 rounded-full shadow-xs backdrop-blur-xs transition-all ${
          showQuickSpecs
            ? 'bg-amber-500 text-white shadow-sm scale-110 opacity-100'
            : 'bg-white/80 hover:bg-white text-gray-500 hover:text-amber-600 opacity-0 group-hover:opacity-100'
        }`}
        title="Quick Specs: View summarized hardware specs tooltip"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {/* Quick Specs Floating Tooltip */}
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <QuickSpecsTooltip
          product={product}
          isOpen={showQuickSpecs}
          onClose={() => setShowQuickSpecs(false)}
          onAddToCart={onAddToCart}
          onViewDetails={onSelectProduct}
          stockCount={stockCount}
          isOutOfStock={isOutOfStock}
          deliveryEstimate={deliveryEstimate}
          isList={isList}
          placement={tooltipPlacement}
        />
      </div>

      {/* Product Image */}
      <div
        className={`relative overflow-hidden rounded-md bg-gray-50 flex items-center justify-center ${
          isList ? 'w-full sm:w-48 h-48 flex-shrink-0' : 'aspect-square mb-2.5'
        }`}
      >
        <img
          src={product.images?.[0] || DEFAULT_PRODUCT_THUMB}
          alt={product.name}
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
            isOutOfStock ? 'opacity-70 grayscale-[30%]' : ''
          }`}
          referrerPolicy="no-referrer"
          loading="lazy"
        />

        {/* Out of Stock Centered Overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-white/35 backdrop-blur-[0.5px] flex items-center justify-center pointer-events-none z-1">
            <span className="bg-slate-900/90 text-white text-[10px] sm:text-xs font-black px-2.5 py-1 rounded shadow-md uppercase tracking-wider flex items-center gap-1.5">
              <PackageX className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
              <span>Out of Stock</span>
            </span>
          </div>
        )}

        {/* Express Delivery Badge (Admin configurable) */}
        {product.isExpressDelivery && !isOutOfStock && (
          <span className="absolute bottom-1.5 left-1.5 bg-sky-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs tracking-wider">
            {expressBadgeLabel || 'EXPRESS'}
          </span>
        )}

        {/* Quick View Hover Button & Spec Preview Overlay */}
        <div
          className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-2 transition-opacity duration-200 p-2 z-10"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <button
            id={`quick-specs-trigger-${product.id}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (showQuickSpecs) {
                setShowQuickSpecs(false);
              } else {
                handleMouseEnter();
              }
            }}
            onMouseEnter={handleMouseEnter}
            className="bg-white hover:bg-amber-50 text-slate-900 hover:text-amber-700 text-xs font-bold px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-1.5 transform translate-y-1 group-hover:translate-y-0 transition-all border border-gray-200/80 cursor-pointer"
            title="Hover to view summarized Quick Specs tooltip"
          >
            <Eye className="w-3.5 h-3.5 text-amber-600" />
            <span>Quick Specs</span>
          </button>

          {/* Quick Hardware Spec Pills on Image Hover for instant browsing glance */}
          {(product.specs?.processor || product.specs?.ram || product.specs?.storage) && (
            <div className="flex flex-wrap items-center justify-center gap-1 max-w-[95%] transform translate-y-2 group-hover:translate-y-0 transition-transform">
              {product.specs.processor && (
                <span className="text-[9px] bg-slate-900/90 text-amber-300 font-semibold px-1.5 py-0.5 rounded backdrop-blur-xs truncate max-w-[120px]">
                  {product.specs.processor.split('(')[0].trim()}
                </span>
              )}
              {product.specs.ram && (
                <span className="text-[9px] bg-slate-900/90 text-white font-semibold px-1.5 py-0.5 rounded backdrop-blur-xs">
                  {product.specs.ram.split('(')[0].trim()}
                </span>
              )}
              {product.specs.storage && (
                <span className="text-[9px] bg-slate-900/90 text-white font-semibold px-1.5 py-0.5 rounded backdrop-blur-xs">
                  {product.specs.storage.split('(')[0].trim()}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Content Details */}
      <div className="flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-[11px] text-gray-400 font-semibold mb-1 gap-1">
            <span className="uppercase tracking-wider truncate">{product.brand}</span>
            {product.vendorName ? (
              <span
                className="text-amber-800 bg-amber-50 border border-amber-200/60 px-1.5 py-0.2 rounded text-[10px] flex items-center gap-1 font-semibold truncate max-w-[125px]"
                title={`Vendor: ${product.vendorName}`}
              >
                <Store className="w-2.5 h-2.5 text-amber-600 flex-shrink-0" />
                <span className="truncate">{product.vendorName}</span>
              </span>
            ) : product.isOfficialStore ? (
              <span className="text-emerald-700 bg-emerald-50 px-1 rounded text-[10px] flex items-center gap-0.5 flex-shrink-0">
                <ShieldCheck className="w-3 h-3" />
                <span>Official</span>
              </span>
            ) : null}
          </div>

          <h3 className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-[#0052cc] line-clamp-2 leading-snug transition-colors">
            {product.name}
          </h3>

          {/* Key specs highlight snippet */}
          {isList && (
            <p className="text-xs text-gray-500 mt-2 line-clamp-2">
              {product.description}
            </p>
          )}

          {/* Ratings & Reviews */}
          <div className="flex items-center flex-wrap gap-1.5 mt-2">
            {product.reviewsCount > 0 ? (
              <>
                <div className="flex items-center text-amber-500">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-xs font-bold ml-1 text-slate-700">
                    {product.rating ? product.rating.toFixed(1) : '5.0'}
                  </span>
                </div>
                <span className="text-[11px] text-gray-400">({product.reviewsCount})</span>
              </>
            ) : (
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/60">
                Brand New
              </span>
            )}

            <span className="text-gray-300">|</span>
            <span className="text-[10px] text-slate-500 font-medium">
              {product.warranty}
            </span>
          </div>

          {/* Dynamic Inventory Status Indicator Pill */}
          <div className="mt-2 flex items-center">
            {isOutOfStock ? (
              <span
                id={`status-stock-out-${product.id}`}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
                <span>Out of Stock</span>
              </span>
            ) : isLowStock ? (
              <span
                id={`status-stock-low-${product.id}`}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-300/80 px-2 py-0.5 rounded"
              >
                <AlertTriangle className="w-3 h-3 text-amber-600 flex-shrink-0" />
                <span>Low Stock: Only {stockCount} left</span>
              </span>
            ) : (
              <span
                id={`status-stock-in-${product.id}`}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                <span>In Stock ({stockCount} units)</span>
              </span>
            )}
          </div>
        </div>

        {/* Pricing & Add to Cart */}
        <div className="mt-3 pt-2 border-t border-gray-100">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base sm:text-lg font-black text-slate-900">
              {formatKSh(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-xs text-gray-400 line-through">
                {formatKSh(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Delivery Estimate */}
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-600">
            <Truck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
            <span className="text-gray-500 font-medium">Delivery:</span>
            <span
              id={`delivery-estimate-${product.id}`}
              className={`font-bold ${
                deliveryEstimate === 'Next Day Delivery'
                  ? 'text-emerald-700'
                  : 'text-sky-700'
              }`}
            >
              {deliveryEstimate}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            {isOutOfStock ? (
              <button
                id={`add-to-cart-${product.id}`}
                type="button"
                disabled
                onClick={(e) => {
                  e.stopPropagation();
                }}
                className="flex-1 bg-gray-100 border border-gray-200 text-gray-400 text-xs font-bold py-2 px-3 rounded cursor-not-allowed flex items-center justify-center gap-1.5"
                title="This product is currently out of stock"
              >
                <PackageX className="w-4 h-4 text-gray-400" />
                <span>Out of Stock</span>
              </button>
            ) : (
              <button
                id={`add-to-cart-${product.id}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(product);
                }}
                className="flex-1 bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-bold py-2 px-3 rounded transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                title={isLowStock ? `Hurry, only ${stockCount} left in stock!` : 'Add to Cart'}
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
            )}

            {onToggleCompare && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCompare(product.id);
                }}
                className={`p-2 rounded border transition-colors flex items-center justify-center ${
                  isCompared
                    ? 'bg-slate-900 border-slate-900 text-amber-400 shadow-xs'
                    : 'bg-white border-gray-200 text-gray-500 hover:text-slate-900 hover:border-amber-400'
                }`}
                title={isCompared ? 'Remove from Comparison' : 'Compare product specs (up to 3)'}
              >
                <Scale className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Recommended Products Section suggesting similar electronics or hardware in this category */}
        <RecommendedProductsSection
          currentProduct={product}
          allProducts={allProducts}
          onSelectProduct={onSelectProduct}
          onAddToCart={onAddToCart}
          viewMode={viewMode}
        />
      </div>

      {/* Quick Specs Hover Tooltip */}
      <QuickSpecsTooltip
        product={product}
        isOpen={showQuickSpecs}
        onClose={() => setShowQuickSpecs(false)}
        onAddToCart={onAddToCart}
        onViewDetails={onSelectProduct}
        stockCount={stockCount}
        isOutOfStock={isOutOfStock}
        deliveryEstimate={deliveryEstimate}
        isList={isList}
        placement={tooltipPlacement}
      />
    </div>
  );
};
