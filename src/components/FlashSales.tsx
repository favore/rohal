import React, { useState, useEffect, useRef } from 'react';
import { Zap, Clock, ChevronRight, Eye, ShoppingCart } from 'lucide-react';
import { Product } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';
import { QuickSpecsTooltip } from './QuickSpecsTooltip';
import { getProductDeliveryEstimate } from '../utils/shipping';

interface FlashSalesProps {
  products?: Product[];
  onSelectProduct: (p: Product) => void;
  onAddToCart: (p: Product) => void;
}

export const FlashSales: React.FC<FlashSalesProps> = ({
  products = [],
  onSelectProduct,
  onAddToCart,
}) => {
  const safeProducts = Array.isArray(products) ? products : [];
  const flashProducts = safeProducts.filter((p) => p?.isFlashSale).slice(0, 6);

  const [hoveredSpecsId, setHoveredSpecsId] = useState<string | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = (id: string) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setHoveredSpecsId(id);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredSpecsId(null);
    }, 200);
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  const calculateDealTimeLeft = () => {
    const now = new Date();
    const currentHour = now.getHours();
    const nextCycleHour = Math.ceil((currentHour + 0.01) / 6) * 6;
    const target = new Date(now);
    target.setHours(nextCycleHour, 0, 0, 0);

    const diffMs = Math.max(0, target.getTime() - now.getTime());
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
    return { hours, minutes, seconds };
  };

  // Live 6-hour promotional window countdown timer
  const [timeLeft, setTimeLeft] = useState(calculateDealTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateDealTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDigit = (num: number) => String(num).padStart(2, '0');

  if (flashProducts.length === 0) return null;

  return (
    <section id="jumia-flash-sales" className="max-w-7xl mx-auto px-4 pt-5">
      <div className="bg-white rounded-lg border border-red-100 shadow-sm overflow-hidden">
        {/* Flash Sale Header Banner */}
        <div className="bg-gradient-to-r from-[#0052cc] via-[#0b5ed7] to-[#e61e2b] text-white p-3 sm:px-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="bg-white/20 p-1.5 rounded text-yellow-300">
              <Zap className="w-5 h-5 fill-yellow-300" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-wide uppercase flex items-center gap-2">
                <span>Rohal Flash Sales</span>
                <span className="text-[11px] font-bold bg-white text-red-600 px-2 py-0.5 rounded-full">
                  LIMITED TIME
                </span>
              </h3>
            </div>
          </div>

          {/* Countdown Clock */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="hidden sm:inline text-red-100 flex items-center gap-1">
              <Clock className="w-4 h-4 text-yellow-300" />
              <span>Time Left:</span>
            </span>
            <div className="flex items-center gap-1 font-mono text-sm font-black tabular-nums">
              <span className="bg-black/40 text-white px-2 py-1 rounded border border-white/20">
                {formatDigit(timeLeft.hours)}h
              </span>
              <span>:</span>
              <span className="bg-black/40 text-white px-2 py-1 rounded border border-white/20">
                {formatDigit(timeLeft.minutes)}m
              </span>
              <span>:</span>
              <span className="bg-black/40 text-yellow-300 px-2 py-1 rounded border border-white/20">
                {formatDigit(timeLeft.seconds)}s
              </span>
            </div>
          </div>
        </div>

        {/* Flash Sale Product Row / Grid */}
        <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {flashProducts.map((product) => {
            const stockUnits = Math.max(0, Number(product.stockUnits) || 0);
            const soldUnits = Math.max(0, Number(product.soldUnits) || 0);
            const totalStock = stockUnits + soldUnits;
            const progressPercent = totalStock > 0 ? Math.min(100, Math.round((soldUnits / totalStock) * 100)) : 0;

            const isHovered = hoveredSpecsId === product.id;

            return (
              <div
                key={product.id}
                onClick={() => onSelectProduct(product)}
                className={`group relative bg-white border border-gray-100 hover:border-amber-400 hover:shadow-md rounded-lg p-2.5 flex flex-col justify-between cursor-pointer transition-all duration-200 ${
                  isHovered ? 'z-30' : 'hover:z-20'
                }`}
              >
                {/* Floating Quick Specs Tooltip */}
                <div
                  onMouseEnter={() => handleMouseEnter(product.id)}
                  onMouseLeave={handleMouseLeave}
                >
                  <QuickSpecsTooltip
                    product={product}
                    isOpen={isHovered}
                    onClose={() => setHoveredSpecsId(null)}
                    onAddToCart={onAddToCart}
                    onViewDetails={onSelectProduct}
                    stockCount={product.stockUnits}
                    isOutOfStock={!product.inStock || product.stockUnits <= 0}
                    deliveryEstimate={getProductDeliveryEstimate(product)}
                    placement="bottom"
                  />
                </div>

                {/* Discount Tag */}
                {product.discountPercent && (
                  <div className="absolute top-2 left-2 z-10 bg-amber-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded shadow-xs">
                    -{product.discountPercent}%
                  </div>
                )}

                {/* Product Image */}
                <div className="relative aspect-square rounded-md overflow-hidden bg-gray-50 mb-2">
                  <img
                    src={product.images?.[0] || DEFAULT_PRODUCT_THUMB}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                  {product.isExpressDelivery && (
                    <span className="absolute bottom-1 right-1 bg-sky-600 text-white text-[9px] font-bold px-1 rounded shadow-xs">
                      EXPRESS
                    </span>
                  )}

                  {/* Quick View Hover Button */}
                  <div
                    className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-200 p-1 z-10"
                    onMouseEnter={() => handleMouseEnter(product.id)}
                    onMouseLeave={handleMouseLeave}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setHoveredSpecsId((prev) => (prev === product.id ? null : product.id));
                      }}
                      className="bg-white hover:bg-amber-50 text-slate-900 hover:text-amber-700 text-[10px] font-bold px-2.5 py-1 rounded-full shadow flex items-center gap-1 border border-gray-200 cursor-pointer"
                      title="Quick Specs tooltip"
                    >
                      <Eye className="w-3 h-3 text-amber-600" />
                      <span>Quick Specs</span>
                    </button>
                  </div>
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold uppercase">{product.brand}</span>
                    <h4 className="text-xs font-semibold text-slate-800 line-clamp-2 group-hover:text-[#0052cc] transition-colors">
                      {product.name}
                    </h4>
                  </div>

                  <div className="mt-2">
                    <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {formatKSh(product.price)}
                    </div>
                    {product.originalPrice && (
                      <div className="text-[11px] text-gray-400 line-through">
                        {formatKSh(product.originalPrice)}
                      </div>
                    )}

                    {/* Stock Progress Bar */}
                    <div className="mt-2">
                      <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-[#e61e2b] h-1.5 rounded-full transition-all"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1 flex justify-between">
                        <span>{product.stockUnits} items left</span>
                        <span className="text-blue-700 font-medium">{product.soldUnits} sold</span>
                      </p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToCart(product);
                      }}
                      className="mt-2 w-full bg-[#0052cc] hover:bg-[#0747a6] text-white text-[11px] font-bold py-1.5 rounded transition-colors flex items-center justify-center gap-1 opacity-90 group-hover:opacity-100 cursor-pointer shadow-2xs"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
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
