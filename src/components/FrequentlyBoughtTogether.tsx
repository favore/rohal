import React, { useState, useMemo } from 'react';
import {
  Plus,
  Check,
  ShoppingCart,
  Sparkles,
  ShieldCheck,
  Layers,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { Product, CartItem } from '../types';
import { formatKSh } from '../utils/formatters';

interface FrequentlyBoughtTogetherProps {
  currentProduct: Product;
  cartItems: CartItem[];
  allProducts: Product[];
  onAddToCart: (product: Product, quantity: number) => void;
  onSelectProduct?: (product: Product) => void;
}

export const FrequentlyBoughtTogether: React.FC<FrequentlyBoughtTogetherProps> = ({
  currentProduct,
  cartItems,
  allProducts,
  onAddToCart,
  onSelectProduct,
}) => {
  // Set of product IDs currently in the user's shopping cart
  const cartProductIds = useMemo(() => {
    return new Set((cartItems || []).map((item) => item?.product?.id).filter(Boolean));
  }, [cartItems]);

  // Intelligent Companion Matching Algorithm
  const suggestedCompanions = useMemo(() => {
    if (!currentProduct || !allProducts || allProducts.length === 0) return [];

    // Filter out the active product
    const pool = allProducts.filter((p) => p && p.id !== currentProduct.id && p.inStock);

    // Scoring function based on current product domain and synergy with existing cart
    const scored = pool.map((item) => {
      let score = 0;
      let reason = 'Recommended Add-on';

      const isCurrentInCart = cartProductIds.has(item.id);
      // Give preference to products NOT yet in cart, while still acknowledging synergy
      if (!isCurrentInCart) {
        score += 50;
      }

      // Domain-specific synergy rules
      switch (currentProduct.category) {
        case 'Laptops & Computers':
          if (item.category === 'Computer Accessories') {
            if (item.subcategory === 'Keyboards & Mice' || item.name.toLowerCase().includes('mouse')) {
              score += 180;
              reason = 'Essential Productivity';
            } else if (item.subcategory === 'Storage & Drives' || item.name.toLowerCase().includes('ssd') || item.name.toLowerCase().includes('hard drive')) {
              score += 160;
              reason = 'Backup & Storage Upgrade';
            } else if (item.subcategory === 'Monitors') {
              score += 140;
              reason = 'Dual-Display Setup';
            } else {
              score += 100;
              reason = 'Top Companion Accessory';
            }
          } else if (item.category === 'Power & UPS') {
            score += 120;
            reason = 'Surge & Outage Protection';
          }
          break;

        case 'POS Systems & Retail':
          if (item.category === 'POS Systems & Retail') {
            if (item.subcategory === 'Barcode Scanners' && currentProduct.subcategory !== 'Barcode Scanners') {
              score += 190;
              reason = 'Counter Scanning Companion';
            } else if (item.subcategory === 'Receipt Printers' && currentProduct.subcategory !== 'Receipt Printers') {
              score += 190;
              reason = 'Direct Thermal Printing';
            } else if (item.subcategory === 'POS Software') {
              score += 175;
              reason = 'KRA e-TIMS Software Ready';
            } else {
              score += 110;
              reason = 'POS Hardware Companion';
            }
          } else if (item.category === 'Power & UPS') {
            score += 140;
            reason = 'Uninterrupted Till Power';
          }
          break;

        case 'Networking & CCTV':
          if (item.category === 'Networking & CCTV') {
            if (item.subcategory === 'Routers' && currentProduct.subcategory !== 'Routers') {
              score += 160;
              reason = 'High-Speed Routing Link';
            } else {
              score += 120;
              reason = 'Network Infrastructure';
            }
          } else if (item.category === 'Power & UPS') {
            score += 150;
            reason = '24/7 CCTV & WiFi Backup';
          }
          break;

        case 'Power & UPS':
          if (item.category === 'Laptops & Computers' || item.category === 'POS Systems & Retail') {
            score += 150;
            reason = 'Protects This Hardware';
          } else if (item.category === 'Computer Accessories') {
            score += 110;
            reason = 'Office Power Expansion';
          }
          break;

        case 'Smartphones & Tablets':
          if (item.category === 'Computer Accessories' || item.tags?.includes('storage') || item.tags?.includes('audio')) {
            score += 140;
            reason = 'Mobile Audio & Storage';
          } else if (item.category === 'Power & UPS') {
            score += 130;
            reason = 'Fast Charging & Surge Safety';
          }
          break;

        case 'Audio & Appliances':
          if (item.category === 'Power & UPS') {
            score += 160;
            reason = 'TV & Appliance Surge Guard';
          } else if (item.category === 'Computer Accessories') {
            score += 120;
            reason = 'Cables & Connectivity';
          }
          break;

        default:
          if (item.category === 'Computer Accessories') {
            score += 90;
            reason = 'Complementary Tech';
          }
      }

      // Check if any product in the cart synergizes with this companion
      for (const cartItem of cartItems) {
        if (!cartItem?.product) continue;
        if (cartItem.product.category === 'POS Systems & Retail' && item.category === 'POS Systems & Retail') {
          score += 60;
          reason = 'Matches Cart Hardware Setup';
        }
        if (cartItem.product.category === 'Laptops & Computers' && item.category === 'Computer Accessories') {
          score += 60;
          reason = 'Pairs with Laptop in Cart';
        }
      }

      return { product: item, score, reason, inCart: isCurrentInCart };
    });

    // Sort descending by score
    scored.sort((a, b) => b.score - a.score);

    // Take top 2 high-affinity products
    return scored.slice(0, 2);
  }, [allProducts, currentProduct, cartItems, cartProductIds]);

  // Selection states for the bundle items
  const [includeMain, setIncludeMain] = useState(true);
  const [selectedCompanionIds, setSelectedCompanionIds] = useState<Record<string, boolean>>({});
  const [addedSuccess, setAddedSuccess] = useState(false);

  // Initialize selected companions on first calculation
  React.useEffect(() => {
    const initial: Record<string, boolean> = {};
    suggestedCompanions.forEach((c) => {
      initial[c.product.id] = true;
    });
    setSelectedCompanionIds(initial);
    setIncludeMain(true);
  }, [suggestedCompanions]);

  if (suggestedCompanions.length === 0) {
    return null;
  }

  // Calculate pricing
  const mainPrice = includeMain ? currentProduct.price : 0;
  const companionPrices = suggestedCompanions.reduce((acc, c) => {
    return acc + (selectedCompanionIds[c.product.id] ? c.product.price : 0);
  }, 0);

  const rawSubtotal = mainPrice + companionPrices;
  const selectedCount =
    (includeMain ? 1 : 0) +
    suggestedCompanions.filter((c) => selectedCompanionIds[c.product.id]).length;

  // Bundle discount: 8% if all 3 (or 2+) items selected, 5% if 2 items selected
  const bundleDiscountPercent = selectedCount >= 3 ? 8 : selectedCount === 2 ? 5 : 0;
  const bundleDiscountAmount = Math.round((rawSubtotal * bundleDiscountPercent) / 100);
  const finalBundlePrice = rawSubtotal - bundleDiscountAmount;

  const handleToggleCompanion = (id: string) => {
    setSelectedCompanionIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleAddBundleToCart = () => {
    if (selectedCount === 0) return;

    if (includeMain) {
      onAddToCart(currentProduct, 1);
    }
    suggestedCompanions.forEach((c) => {
      if (selectedCompanionIds[c.product.id]) {
        onAddToCart(c.product, 1);
      }
    });

    setAddedSuccess(true);
    setTimeout(() => {
      setAddedSuccess(false);
    }, 2400);
  };

  if (!currentProduct || suggestedCompanions.length === 0) return null;

  return (
    <div
      id="frequently-bought-together-section"
      className="mt-6 p-4 sm:p-5 bg-gradient-to-br from-amber-50/70 via-white to-slate-50 rounded-xl border border-amber-200/80 shadow-xs"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#0052cc] text-white flex items-center justify-center font-black flex-shrink-0 shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                Frequently Bought Together
              </h3>
              <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider hidden sm:inline-block">
                Bundle &amp; Save
              </span>
            </div>
            <p className="text-[11px] text-gray-500">
              Smart combo verified by Rohal technical engineers for optimal hardware synergy.
            </p>
          </div>
        </div>

        {bundleDiscountPercent > 0 && (
          <div className="bg-emerald-600 text-white text-xs font-black px-2.5 py-1 rounded-md shadow-xs flex-shrink-0 flex items-center gap-1">
            <span>SAVE {bundleDiscountPercent}%</span>
          </div>
        )}
      </div>

      {/* Responsive Bundle Items Row */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4 lg:gap-5">
        {/* Product Cards Grid / Flow */}
        <div className="flex-1 flex flex-col sm:flex-row items-center sm:items-stretch gap-2.5 sm:gap-3">
          {/* 1. Main Product Card */}
          <div
            className={`flex-1 w-full bg-white rounded-lg border p-3 transition-all flex flex-col justify-between ${
              includeMain
                ? 'border-amber-400/90 ring-2 ring-amber-400/20 shadow-xs'
                : 'border-gray-200 opacity-60'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                id="fbt-main-item-check"
                checked={includeMain}
                onChange={() => setIncludeMain(!includeMain)}
                className="w-4 h-4 rounded text-[#0052cc] focus:ring-[#0052cc] border-gray-300 mt-1 cursor-pointer flex-shrink-0"
              />
              <div className="w-14 h-14 rounded-md border border-gray-100 overflow-hidden bg-gray-50 flex-shrink-0">
                <img
                  src={currentProduct.images[0]}
                  alt={currentProduct.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100/70 px-1.5 py-0.2 rounded inline-block mb-1">
                  This Item
                </span>
                <p className="text-xs font-bold text-slate-900 line-clamp-2 leading-tight">
                  {currentProduct.name}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-xs font-black text-slate-900">
                    {formatKSh(currentProduct.price)}
                  </span>
                  {cartProductIds.has(currentProduct.id) && (
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> In Cart
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Connectors & Companion Cards */}
          {suggestedCompanions.map((comp, idx) => {
            const isChecked = !!selectedCompanionIds[comp.product.id];
            return (
              <React.Fragment key={comp.product.id}>
                {/* Plus Icon Connector */}
                <div className="flex items-center justify-center text-amber-500 py-1 sm:py-0">
                  <div className="w-7 h-7 rounded-full bg-amber-100 text-[#0052cc] flex items-center justify-center shadow-xs">
                    <Plus className="w-4 h-4 stroke-[3]" />
                  </div>
                </div>

                {/* Companion Product Card */}
                <div
                  className={`flex-1 w-full bg-white rounded-lg border p-3 transition-all flex flex-col justify-between ${
                    isChecked
                      ? 'border-amber-400/90 ring-2 ring-amber-400/20 shadow-xs'
                      : 'border-gray-200 opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id={`fbt-comp-check-${comp.product.id}`}
                      checked={isChecked}
                      onChange={() => handleToggleCompanion(comp.product.id)}
                      className="w-4 h-4 rounded text-[#0052cc] focus:ring-[#0052cc] border-gray-300 mt-1 cursor-pointer flex-shrink-0"
                    />
                    <div
                      onClick={() => onSelectProduct && onSelectProduct(comp.product)}
                      className="w-14 h-14 rounded-md border border-gray-100 overflow-hidden bg-gray-50 flex-shrink-0 cursor-pointer group"
                      title="Inspect companion item"
                    >
                      <img
                        src={comp.product.images[0]}
                        alt={comp.product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.2 rounded inline-block mb-1 truncate max-w-full">
                        {comp.reason}
                      </span>
                      <p
                        onClick={() => onSelectProduct && onSelectProduct(comp.product)}
                        className="text-xs font-semibold text-slate-900 line-clamp-2 leading-tight cursor-pointer hover:text-[#0052cc] transition-colors"
                        title={comp.product.name}
                      >
                        {comp.product.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="text-xs font-black text-slate-900">
                          {formatKSh(comp.product.price)}
                        </span>
                        {comp.inCart && (
                          <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5 bg-emerald-50 px-1 rounded">
                            <Check className="w-3 h-3" /> In Cart
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between text-[10px] text-gray-500">
                    <span className="font-mono">SKU: {comp.product.sku}</span>
                    {onSelectProduct && (
                      <button
                        type="button"
                        onClick={() => onSelectProduct(comp.product)}
                        className="text-[#0052cc] hover:underline font-semibold flex items-center gap-0.5"
                      >
                        <span>View</span>
                        <ArrowRight className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* 3. Bundle Checkout Action Box */}
        <div className="w-full lg:w-72 bg-slate-900 text-white rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-md border border-slate-800">
          <div>
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xs text-gray-400 font-medium">Bundle Price:</span>
              <div className="text-right">
                <span className="text-lg sm:text-xl font-black text-amber-400">
                  {formatKSh(finalBundlePrice)}
                </span>
                {bundleDiscountAmount > 0 && (
                  <p className="text-[10px] text-gray-400 line-through">
                    {formatKSh(rawSubtotal)}
                  </p>
                )}
              </div>
            </div>

            {bundleDiscountAmount > 0 && (
              <div className="mt-2 bg-emerald-950/70 border border-emerald-500/40 rounded-lg p-2 text-[11px] text-emerald-300 flex items-center justify-between">
                <span>Bundle Discount ({bundleDiscountPercent}%):</span>
                <span className="font-bold text-emerald-200">
                  Save {formatKSh(bundleDiscountAmount)}
                </span>
              </div>
            )}

            <div className="mt-2 text-[11px] text-gray-400 space-y-0.5">
              <p>
                Selected: <strong className="text-white">{selectedCount} item(s)</strong>
              </p>
              <p className="text-[10px] text-gray-500">
                100% Genuine with Kenyan warranty &amp; M-Pesa checkout.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddBundleToCart}
            disabled={selectedCount === 0}
            className={`w-full mt-4 py-2.5 px-4 rounded-lg font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
              addedSuccess
                ? 'bg-emerald-600 text-white'
                : selectedCount === 0
                ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                : 'bg-[#0052cc] hover:bg-[#0747a6] text-white hover:scale-[1.02]'
            }`}
          >
            {addedSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>Bundle Added to Cart!</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" />
                <span>Add {selectedCount} to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
