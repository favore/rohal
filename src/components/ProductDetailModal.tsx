import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Star,
  ShoppingCart,
  Zap,
  Truck,
  ShieldCheck,
  RotateCcw,
  MapPin,
  Check,
  Heart,
  Share2,
  ExternalLink,
  Info,
  PhoneCall,
  Scale,
  Facebook,
  Twitter,
  Copy,
  ZoomIn,
  ZoomOut,
  Maximize2,
  AlertTriangle,
  PackageX,
  Clock,
  Flame,
  Store,
  QrCode,
  Barcode,
  Printer,
  Download,
} from 'lucide-react';
import { Product, Review, SystemSettings } from '../types';
import { formatKSh, calculateDiscount, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';
import { STORE_CONTACT } from '../data/catalog';
import { getDefaultReviewsForProduct } from '../utils/reviews';
import { ProductReviewsSection } from './ProductReviewsSection';
import { formatPhoneForWhatsApp } from './FloatingWhatsAppSupport';
import { FrequentlyBoughtTogether } from './FrequentlyBoughtTogether';
import { CartItem } from '../types';
import { ReviewsPluginConfig, BarcodePluginConfig } from '../utils/pluginBridge';
import {
  BarcodeFormat,
  generateProductBarcodeImage,
  printProductBarcodeLabel,
} from '../utils/barcodeGenerator';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (p: Product, qty: number) => void;
  onBuyNow: (p: Product, qty: number) => void;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  isCompared?: boolean;
  onToggleCompare?: (id: string) => void;
  onAddReview?: (
    productId: string,
    review: {
      author: string;
      location: string;
      rating: number;
      comment: string;
      verifiedPurchase: boolean;
    }
  ) => void;
  systemSettings?: SystemSettings;
  cartItems?: CartItem[];
  allProducts?: Product[];
  onSelectProduct?: (product: Product) => void;
  reviewsConfig?: ReviewsPluginConfig;
  barcodeConfig?: BarcodePluginConfig;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onBuyNow,
  isWishlisted,
  onToggleWishlist,
  isCompared = false,
  onToggleCompare,
  onAddReview,
  systemSettings,
  cartItems = [],
  allProducts = [],
  onSelectProduct,
  reviewsConfig,
  barcodeConfig,
}) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'description' | 'reviews'>('specs');
  const [copiedLink, setCopiedLink] = useState(false);

  // Zoom-on-hover inspection states
  const [isZooming, setIsZooming] = useState(false);
  const [zoomCoords, setZoomCoords] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [zoomScale, setZoomScale] = useState<number>(2.5);
  const [isZoomLocked, setIsZoomLocked] = useState(false);
  const defaultFmt: BarcodeFormat = product?.barcodeFormat || barcodeConfig?.defaultFormat || 'qr';
  const [detailBarcodeFormat, setDetailBarcodeFormat] = useState<BarcodeFormat>(defaultFmt);
  const [detailBarcodeUrl, setDetailBarcodeUrl] = useState<string>(
    product?.barcodeDataUrl || ''
  );

  useEffect(() => {
    setDetailBarcodeFormat(product?.barcodeFormat || barcodeConfig?.defaultFormat || 'qr');
    setDetailBarcodeUrl(product?.barcodeDataUrl || '');
  }, [product?.id, product?.barcodeFormat, product?.barcodeDataUrl, barcodeConfig?.defaultFormat]);

  useEffect(() => {
    if (!product?.sku) {
      setDetailBarcodeUrl('');
      return;
    }
    const savedFormat = product.barcodeFormat || 'qr';
    if (product.barcodeDataUrl && detailBarcodeFormat === savedFormat) {
      setDetailBarcodeUrl(product.barcodeDataUrl);
      return;
    }
    let cancelled = false;
    generateProductBarcodeImage(product.sku, detailBarcodeFormat)
      .then((url) => {
        if (!cancelled) {
          setDetailBarcodeUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetailBarcodeUrl('');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [product?.sku, product?.barcodeDataUrl, product?.barcodeFormat, detailBarcodeFormat]);

  const discount = product ? calculateDiscount(product.price, product.originalPrice) : 0;

  // Check if item has 'Flash Sale' tag or is designated as a flash sale
  const isFlashSale = Boolean(
    product &&
      (product.isFlashSale ||
        product.tags?.some(
          (tag) =>
            typeof tag === 'string' &&
            (tag.toLowerCase().includes('flash sale') ||
              tag.toLowerCase() === 'flash-sale' ||
              tag.toLowerCase() === 'flashsale' ||
              tag.toLowerCase() === 'flash')
        ))
  );

  // Live deal countdown timer calculation (deterministic countdown that ticks every second)
  const calculateDealTimeLeft = () => {
    const now = new Date();
    // Daily deal or 6-hour promotional cycle target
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

  const [dealTimeLeft, setDealTimeLeft] = useState(calculateDealTimeLeft);

  useEffect(() => {
    if (!isFlashSale) return;
    setDealTimeLeft(calculateDealTimeLeft());
    const interval = setInterval(() => {
      setDealTimeLeft(calculateDealTimeLeft());
    }, 1000);
    return () => clearInterval(interval);
  }, [isFlashSale, product?.id]);

  const formatDigit = (num: number) => String(num).padStart(2, '0');

  // Dynamic inventory status calculation
  const stockCount = product
    ? typeof product.stockUnits === 'number'
      ? Math.max(0, product.stockUnits)
      : product.inStock
      ? 1
      : 0
    : 0;
  const soldCount = product && typeof product.soldUnits === 'number' ? Math.max(0, product.soldUnits) : 0;
  const totalAllocated = stockCount + soldCount;
  const claimedPercent =
    totalAllocated > 0 && soldCount > 0 ? Math.min(100, Math.round((soldCount / totalAllocated) * 100)) : 0;
  const isOutOfStock = !product || !product.inStock || stockCount <= 0;
  const isLowStock = !isOutOfStock && stockCount <= 5;
  const isInStock = !isOutOfStock && !isLowStock;

  // Active reviews list (from product.reviews or default seeded reviews)
  const currentReviews: Review[] = useMemo(() => {
    if (!product) return [];
    return getDefaultReviewsForProduct(product);
  }, [product]);

  // Share URL generation
  const productShareUrl = useMemo(() => {
    if (!product) return '';
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('product', product.id);
        return url.toString();
      } catch {
        return window.location.href;
      }
    }
    return `https://rohaltech.co.ke/?product=${product.id}`;
  }, [product?.id]);

  if (!product) return null;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(productShareUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = productShareUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share && product) {
      try {
        await navigator.share({
          title: `${product.name || 'Product'} | Rohal Technologies`,
          text: `Check out ${product.name || 'this item'} priced at ${formatKSh(product.price)} on Rohal Technologies Eldoret!`,
          url: productShareUrl,
        });
        return;
      } catch {
        // User dismissed dialog
      }
    }
    handleCopyLink();
  };

  // Social Sharing Links
  const whatsappShareHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `Check out ${product.name} (${formatKSh(product.price)}) on Rohal Technologies Eldoret!\n${productShareUrl}`
  )}`;

  const twitterShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    `Check out ${product.name} (KSh ${product.price.toLocaleString()}) on Rohal Technologies Eldoret:`
  )}&url=${encodeURIComponent(productShareUrl)}`;

  const facebookShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    productShareUrl
  )}`;

  const whatsappMessage = encodeURIComponent(
    `Hello Rohal Technologies, I want to order: ${product.name} (SKU: ${product.sku}) priced at ${formatKSh(product.price)}. Is it available?`
  );

  // Zoom on hover / touch handlers
  const handleImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomCoords({ x, y });
    if (!isZooming) setIsZooming(true);
  };

  const handleImageMouseEnter = () => {
    setIsZooming(true);
  };

  const handleImageMouseLeave = () => {
    if (!isZoomLocked) {
      setIsZooming(false);
    }
  };

  const handleImageClick = () => {
    setIsZoomLocked((prev) => !prev);
    setIsZooming(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      const rect = e.currentTarget.getBoundingClientRect();
      const touch = e.touches[0];
      const x = Math.max(0, Math.min(100, ((touch.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((touch.clientY - rect.top) / rect.height) * 100));
      setZoomCoords({ x, y });
      setIsZooming(true);
      setIsZoomLocked(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
              {product.category}
            </span>
            <span className="text-gray-500">/</span>
            <span className="text-xs text-gray-300 font-medium truncate max-w-xs sm:max-w-md">
              {product.brand}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Scrollable */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Image Gallery Column (5 cols) */}
            <div className="md:col-span-5 space-y-3">
              <div
                id="product-image-zoom-container"
                onMouseMove={handleImageMouseMove}
                onMouseEnter={handleImageMouseEnter}
                onMouseLeave={handleImageMouseLeave}
                onTouchMove={handleTouchMove}
                onClick={handleImageClick}
                className="relative aspect-square rounded-lg border border-gray-200 overflow-hidden bg-gray-50 flex items-center justify-center cursor-crosshair group select-none shadow-inner"
                title="Hover or click to inspect fine details with precision zoom"
              >
                <img
                  id="product-detail-main-image"
                  src={
                    product.images?.[activeImageIndex] ||
                    product.images?.[0] ||
                    DEFAULT_PRODUCT_THUMB
                  }
                  alt={product.name}
                  className="w-full h-full object-cover will-change-transform select-none pointer-events-none"
                  style={{
                    transformOrigin: `${zoomCoords.x}% ${zoomCoords.y}%`,
                    transform: isZooming || isZoomLocked ? `scale(${zoomScale})` : 'scale(1)',
                    transition:
                      isZooming || isZoomLocked
                        ? 'transform 0.08s ease-out'
                        : 'transform 0.25s ease-out',
                  }}
                  referrerPolicy="no-referrer"
                />

                {/* Badges Overlay */}
                <div className="pointer-events-none absolute top-3 left-3 flex flex-col items-start gap-1.5 z-10">
                  {isFlashSale && (
                    <span className="bg-gradient-to-r from-red-600 to-rose-600 text-white text-[10px] sm:text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1 border border-yellow-300/40">
                      <Zap className="w-3 h-3 fill-yellow-300 text-yellow-300" />
                      <span>FLASH SALE</span>
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="bg-[#e61e2b] text-white text-xs font-black px-2 py-0.5 rounded shadow tabular-nums">
                      -{discount}% OFF
                    </span>
                  )}
                </div>

                {/* SKU Badge */}
                <span className="pointer-events-none absolute bottom-3 left-3 bg-slate-900/85 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-xs font-semibold z-10">
                  SKU: {product.sku}
                </span>

                {/* Zoom Status Badge Overlay */}
                <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] sm:text-[11px] font-semibold px-2.5 py-1 rounded-md shadow transition-all">
                  {isZooming || isZoomLocked ? (
                    <>
                      <ZoomOut className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                      <span className="tabular-nums">{zoomScale}x Zoom Active</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                      <span className="hidden sm:inline">Hover to Inspect Details</span>
                      <span className="sm:hidden">Tap to Zoom</span>
                    </>
                  )}
                </div>

                {/* Precision Focal Ring Reticle when zoomed */}
                {(isZooming || isZoomLocked) && (
                  <div
                    className="pointer-events-none absolute w-14 h-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-400/80 bg-blue-400/15 shadow-[0_0_15px_rgba(0,82,204,0.4)] transition-transform duration-75 z-10"
                    style={{
                      left: `${zoomCoords.x}%`,
                      top: `${zoomCoords.y}%`,
                    }}
                  >
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 bg-[#0052cc] rounded-full" />
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Zoom Inspection Toolbar & Scale Selector */}
              <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-100 rounded-lg border border-slate-200 text-xs">
                <div className="flex items-center gap-1.5 text-slate-700">
                  <ZoomIn className="w-3.5 h-3.5 text-[#0052cc]" />
                  <span className="text-[11px] font-bold text-slate-800">Hardware Zoom:</span>
                </div>
                <div className="flex items-center gap-1">
                  {[1.8, 2.5, 3.5].map((scale) => (
                    <button
                      key={scale}
                      id={`zoom-scale-${scale}-btn`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoomScale(scale);
                        setIsZooming(true);
                        setIsZoomLocked(true);
                      }}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded transition-colors ${
                        zoomScale === scale && (isZooming || isZoomLocked)
                          ? 'bg-[#0052cc] text-white shadow-xs'
                          : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                      title={`Set hardware inspection zoom to ${scale}x`}
                    >
                      {scale}x
                    </button>
                  ))}
                  {(isZooming || isZoomLocked) && (
                    <button
                      id="zoom-reset-btn"
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsZooming(false);
                        setIsZoomLocked(false);
                        setZoomCoords({ x: 50, y: 50 });
                      }}
                      className="ml-1 px-2 py-0.5 text-[10px] font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded border border-rose-200 transition-colors"
                      title="Reset zoom to normal 1x scale"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* Thumbnails */}
              {(product.images?.length || 0) > 1 && (
                <div className="flex gap-2">
                  {(product.images || []).map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setActiveImageIndex(idx);
                        setIsZoomLocked(false);
                        setIsZooming(false);
                        setZoomCoords({ x: 50, y: 50 });
                      }}
                      className={`w-14 h-14 rounded-md overflow-hidden border-2 transition-all ${
                        activeImageIndex === idx
                          ? 'border-[#0052cc] scale-95 ring-2 ring-blue-200'
                          : 'border-gray-200 hover:border-gray-400 opacity-80'
                      }`}
                    >
                      <img
                        src={img}
                        alt="thumbnail"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Kenya Delivery Trust Info */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 text-xs space-y-2 text-slate-700">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900">Physical Store Pickup (FREE):</span>
                    <p className="text-gray-600 text-[11px]">
                      {systemSettings?.pickupStoreName || systemSettings?.address || STORE_CONTACT.address}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Truck className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900">
                      {systemSettings?.expressBadgeLabel || 'Express Delivery'}:
                    </span>
                    <p className="text-gray-600 text-[11px]">
                      {systemSettings?.expressDeliverySubtitle || 'Nairobi & Eldoret (1-24 hrs) | Upcountry (1-2 days)'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900">Warranty Protection:</span>
                    <p className="text-gray-600 text-[11px]">
                      {product.warranty} • {systemSettings?.warrantyTermsText || 'Official Technical Support & Guarantee'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Scannable SKU Barcode & QR Label */}
              {barcodeConfig?.enabled !== false && product.sku && detailBarcodeUrl && (
                <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      {detailBarcodeFormat === 'code128' ? (
                        <Barcode className="w-3.5 h-3.5 text-[#0052cc]" />
                      ) : (
                        <QrCode className="w-3.5 h-3.5 text-[#0052cc]" />
                      )}
                      <span>SKU Barcode / QR</span>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailBarcodeFormat('qr')}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          detailBarcodeFormat === 'qr'
                            ? 'bg-[#0052cc] text-white border-[#0052cc]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        QR
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailBarcodeFormat('code128')}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          detailBarcodeFormat === 'code128'
                            ? 'bg-[#0052cc] text-white border-[#0052cc]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        Barcode
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg p-2">
                    <div className="bg-white p-1.5 rounded border border-slate-200 flex-shrink-0">
                      <img
                        id="product-detail-barcode-img"
                        src={detailBarcodeUrl}
                        alt={`SKU ${detailBarcodeFormat === 'code128' ? 'Barcode' : 'QR Code'} for ${product.sku}`}
                        className={detailBarcodeFormat === 'code128' ? 'h-12 w-auto max-w-[165px]' : 'w-16 h-16 object-contain'}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="font-mono text-[11px] font-bold text-slate-800 truncate">
                        {product.sku}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() =>
                            printProductBarcodeLabel({
                              sku: product.sku,
                              productName: product.name,
                              priceText: formatKSh(product.price),
                              dataUrl: detailBarcodeUrl,
                              format: detailBarcodeFormat,
                            })
                          }
                          className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3 h-3 text-amber-400" />
                          <span>Print</span>
                        </button>
                        <a
                          href={detailBarcodeUrl}
                          download={`${product.sku}-${detailBarcodeFormat}.png`}
                          className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded text-[10px] font-bold flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>Save</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Product Info Column (7 cols) */}
            <div className="md:col-span-7 flex flex-col justify-between">
              <div>
                {/* Brand & Condition */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded uppercase">
                      Brand: {product.brand}
                    </span>
                    <span className="text-xs font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded">
                      {product.condition}
                    </span>
                    {isFlashSale && (
                      <span className="text-xs font-black text-white bg-gradient-to-r from-red-600 to-rose-600 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
                        <Zap className="w-3 h-3 fill-yellow-300 text-yellow-300" />
                        <span>Flash Sale Deal</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onToggleWishlist(product.id)}
                      className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 hover:text-rose-500 transition-colors"
                      title="Save"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted ? 'fill-rose-500 text-rose-500' : ''
                        }`}
                      />
                    </button>
                    {onToggleCompare && (
                      <button
                        onClick={() => onToggleCompare(product.id)}
                        className={`p-1.5 rounded-full transition-colors flex items-center gap-1 ${
                          isCompared
                            ? 'bg-slate-900 text-amber-400 font-bold px-2'
                            : 'hover:bg-gray-100 text-gray-500 hover:text-slate-800'
                        }`}
                        title={isCompared ? 'In comparison' : 'Compare product'}
                      >
                        <Scale className="w-4 h-4" />
                        <span className="text-[10px] hidden sm:inline">{isCompared ? 'In Compare' : 'Compare'}</span>
                      </button>
                    )}
                    <button
                      id="product-quick-share-btn"
                      onClick={handleNativeShare}
                      className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 hover:text-slate-800 transition-colors flex items-center gap-1"
                      title="Share product via WhatsApp, Twitter, Facebook or Copy Link"
                    >
                      <Share2 className="w-4 h-4" />
                      <span className="text-[10px] hidden sm:inline font-semibold">Share</span>
                    </button>
                    {copiedLink && (
                      <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        Copied!
                      </span>
                    )}
                  </div>
                </div>

                {/* Title */}
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-2 leading-snug">
                  {product.name}
                </h2>

                {/* Ratings */}
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className="flex items-center gap-3 mt-2 text-xs text-left group hover:opacity-90 transition-opacity"
                  title="Click to view customer ratings and reviews"
                >
                  <div className="flex items-center text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.floor(product.rating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                    <span className="font-bold text-slate-800 ml-1.5">{product.rating.toFixed(1)}</span>
                  </div>
                  <span className="text-gray-500 group-hover:text-[#0052cc] underline">
                    {currentReviews.length > 0
                      ? `(${currentReviews.length} verified ratings)`
                      : 'Verified Genuine Item'}
                  </span>
                  {isOutOfStock ? (
                    <span className="text-rose-700 font-bold bg-rose-50 border border-rose-200 px-2 py-0.5 rounded flex items-center gap-1">
                      <PackageX className="w-3 h-3 text-rose-600" />
                      Out of Stock (0 units)
                    </span>
                  ) : isLowStock ? (
                    <span className="text-amber-800 font-bold bg-amber-50 border border-amber-300 px-2 py-0.5 rounded flex items-center gap-1 tabular-nums">
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      Low Stock: Only {stockCount} left!
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1 tabular-nums">
                      <Check className="w-3 h-3 text-emerald-600" />
                      In Stock ({stockCount} units available)
                    </span>
                  )}
                </button>

                {/* FLASH SALE COUNTDOWN URGENCY BANNER */}
                {isFlashSale && (
                  <div
                    id="flash-sale-deal-countdown"
                    className="mt-3.5 bg-gradient-to-r from-[#0052cc] via-[#0b5ed7] to-[#e61e2b] rounded-xl p-3 sm:p-3.5 text-white shadow-md border border-blue-400/40 relative overflow-hidden animate-in fade-in duration-200"
                  >
                    {/* Background glow decoration */}
                    <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-yellow-400/20 rounded-full blur-xl pointer-events-none" />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 relative z-10">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 shadow-inner">
                          <Zap className="w-4 h-4 text-yellow-300 fill-yellow-300" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                              Flash Sale Deal
                            </span>
                            <span className="bg-yellow-400 text-slate-950 text-[10px] font-black px-1.5 py-0.2 rounded-full uppercase tracking-wider shadow-xs">
                              Limited Offer
                            </span>
                          </div>
                          <div className="text-[11px] text-red-100 font-semibold flex items-center gap-1 mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-yellow-200" />
                            <span>Time left for deal:</span>
                          </div>
                        </div>
                      </div>

                      {/* Countdown Clock Display */}
                      <div className="flex items-center gap-1 self-start sm:self-auto bg-slate-950/40 p-1.5 rounded-xl border border-white/10 backdrop-blur-xs tabular-nums">
                        {/* Hours */}
                        <div className="bg-slate-900/90 text-white rounded-lg px-2 py-1 min-w-[36px] text-center border border-white/10 shadow-xs">
                          <span className="font-mono font-black text-sm sm:text-base text-yellow-300 block leading-tight">
                            {formatDigit(dealTimeLeft.hours)}
                          </span>
                          <span className="text-[8px] uppercase tracking-wider text-gray-300 font-bold block">
                            hrs
                          </span>
                        </div>
                        <span className="font-mono font-black text-yellow-300 text-sm">:</span>

                        {/* Minutes */}
                        <div className="bg-slate-900/90 text-white rounded-lg px-2 py-1 min-w-[36px] text-center border border-white/10 shadow-xs">
                          <span className="font-mono font-black text-sm sm:text-base text-yellow-300 block leading-tight">
                            {formatDigit(dealTimeLeft.minutes)}
                          </span>
                          <span className="text-[8px] uppercase tracking-wider text-gray-300 font-bold block">
                            mins
                          </span>
                        </div>
                        <span className="font-mono font-black text-yellow-300 text-sm">:</span>

                        {/* Seconds */}
                        <div className="bg-slate-900/90 text-white rounded-lg px-2 py-1 min-w-[36px] text-center border border-white/10 shadow-xs">
                          <span className="font-mono font-black text-sm sm:text-base text-yellow-300 block leading-tight">
                            {formatDigit(dealTimeLeft.seconds)}
                          </span>
                          <span className="text-[8px] uppercase tracking-wider text-gray-300 font-bold block">
                            secs
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Deal Inventory Meter */}
                    <div className="mt-2.5 pt-2 border-t border-white/20 flex flex-col gap-1 text-[11px] relative z-10">
                      <div className="flex items-center justify-between text-red-100 text-[10px] font-semibold">
                        <span className="flex items-center gap-1">
                          <Flame className="w-3 h-3 text-yellow-300 fill-yellow-300" />
                          <span>
                            {soldCount > 0
                              ? `${claimedPercent}% claimed (${soldCount} sold)`
                              : 'Active Flash Deal'}
                          </span>
                        </span>
                        <span className="text-yellow-200 font-bold">
                          {stockCount > 0
                            ? `${stockCount} unit${stockCount === 1 ? '' : 's'} available`
                            : 'Out of stock'}
                        </span>
                      </div>
                      {soldCount > 0 && (
                        <div className="w-full bg-black/30 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-yellow-300 to-amber-300 h-full rounded-full transition-all duration-500"
                            style={{ width: `${claimedPercent}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Price Box */}
                <div className="mt-4 p-3 bg-amber-50/40 rounded-lg border border-amber-200/60 tabular-nums">
                  <div className="flex items-baseline gap-3">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                      {formatKSh(product.price)}
                    </span>
                    {product.originalPrice && (
                      <span className="text-sm text-gray-400 line-through tabular-nums">
                        {formatKSh(product.originalPrice)}
                      </span>
                    )}
                    {discount > 0 && (
                      <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded tabular-nums">
                        Save {formatKSh(product.originalPrice! - product.price)} ({discount}%)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Price inclusive of all Kenyan taxes. Lipa na M-Pesa or Cash on Delivery supported.
                  </p>
                </div>

                {/* Vendor / Seller Attribution */}
                <div className="mt-3 p-3 bg-amber-50/50 rounded-xl border border-amber-200/80 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 bg-blue-50 text-blue-700 rounded-lg flex-shrink-0">
                      <Store className="w-4 h-4 text-[#0052cc]" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 truncate">
                        Sold by: <span className="text-amber-800 font-black">{product.vendorName || STORE_CONTACT.name}</span>
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {product.vendorLocation || STORE_CONTACT.address}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-1 rounded-full border border-emerald-300 flex-shrink-0">
                    Verified Seller
                  </span>
                </div>

                {/* Quick Highlights */}
                <div className="mt-4">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                    Key Specifications
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(product.specs)
                      .slice(0, 6)
                      .map(([key, value]) => {
                        if (!value) return null;
                        const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase());
                        return (
                          <div key={key} className="bg-gray-50 p-2 rounded border border-gray-100">
                            <span className="text-gray-500 text-[10px] block font-medium">{label}</span>
                            <span className="font-semibold text-slate-800 text-xs truncate block">{value}</span>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Product Tags */}
                {product.tags && product.tags.length > 0 && (
                  <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Tags:</span>
                    {product.tags.map((tag) => {
                      const isTagFlash = typeof tag === 'string' && (tag.toLowerCase().includes('flash') || tag.toLowerCase() === 'flash-sale');
                      return (
                        <span
                          key={tag}
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${
                            isTagFlash
                              ? 'bg-red-600 text-white shadow-xs font-black'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {isTagFlash && <Zap className="w-2.5 h-2.5 fill-yellow-300 text-yellow-300" />}
                          <span>{tag}</span>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Quantity & Actions */}
                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-bold text-slate-700">Quantity:</label>
                    <div className="flex items-center border border-gray-300 rounded overflow-hidden">
                      <button
                        disabled={isOutOfStock}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className={`px-3 py-1 text-slate-700 font-bold transition-colors ${
                          isOutOfStock ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        -
                      </button>
                      <span className="px-4 py-1 text-xs font-bold text-slate-800">
                        {isOutOfStock ? 0 : quantity}
                      </span>
                      <button
                        disabled={isOutOfStock}
                        onClick={() => setQuantity((q) => Math.min(stockCount, q + 1))}
                        className={`px-3 py-1 text-slate-700 font-bold transition-colors ${
                          isOutOfStock ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        +
                      </button>
                    </div>
                    <span className="text-[11px] text-gray-500">
                      Total: <strong className="text-slate-900">{formatKSh(product.price * (isOutOfStock ? 0 : quantity))}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                    {isOutOfStock ? (
                      <button
                        disabled
                        className="w-full bg-gray-100 border border-gray-200 text-gray-400 py-3 px-4 rounded-lg font-bold text-sm cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <PackageX className="w-4 h-4 text-gray-400" />
                        <span>Out of Stock</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          onAddToCart(product, quantity);
                          onClose();
                        }}
                        className="w-full bg-[#0052cc] hover:bg-[#0747a6] text-white py-3 px-4 rounded-lg font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        <span>Add to Cart</span>
                      </button>
                    )}

                    {isOutOfStock ? (
                      <a
                        href={`https://wa.me/${formatPhoneForWhatsApp(systemSettings?.phone1 || STORE_CONTACT.phone1)}?text=${encodeURIComponent(
                          `Hi, I'm inquiring about restocking/pre-ordering: ${product.name} (SKU: ${product.sku})`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-slate-900 hover:bg-slate-800 text-amber-400 py-3 px-4 rounded-lg font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                      >
                        <PhoneCall className="w-4 h-4" />
                        <span>Inquire / Pre-Order</span>
                      </a>
                    ) : (
                      <button
                        onClick={() => {
                          onBuyNow(product, quantity);
                          onClose();
                        }}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 px-4 rounded-lg font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                      >
                        <Zap className="w-4 h-4 text-amber-400" />
                        <span>Buy Now (M-Pesa)</span>
                      </button>
                    )}
                  </div>

                  {/* Direct WhatsApp order link */}
                  {(() => {
                    const activePhone = systemSettings?.phone1 || STORE_CONTACT.phone1;
                    const cleanPhone = formatPhoneForWhatsApp(activePhone);
                    return (
                      <a
                        id="product-inquire-whatsapp-btn"
                        href={`https://wa.me/${cleanPhone}?text=${whatsappMessage}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold border border-emerald-300 flex items-center justify-center gap-2 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Inquire / Order via WhatsApp ({activePhone})</span>
                      </a>
                    );
                  })()}

                  {/* Social Media Sharing Suite (WhatsApp, Twitter/X, Facebook, Copy Link) */}
                  <div className="pt-3 border-t border-gray-200 mt-2">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Share2 className="w-3.5 h-3.5 text-[#0052cc]" />
                        <span>Share Product with Your Friends &amp; Network:</span>
                      </span>
                      {copiedLink && (
                        <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1 animate-in fade-in">
                          <Check className="w-3 h-3" /> Link Copied!
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {/* WhatsApp Button */}
                      <a
                        id="share-whatsapp-btn"
                        href={whatsappShareHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 py-2 px-2 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-lg text-xs font-bold shadow-xs transition-all hover:scale-[1.02] cursor-pointer min-h-[38px]"
                        title="Share this product deal on WhatsApp chat, status, or group"
                      >
                        <svg className="w-4 h-4 fill-current flex-shrink-0" viewBox="0 0 24 24">
                          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                        </svg>
                        <span>WhatsApp</span>
                      </a>

                      {/* Twitter / X Button */}
                      <a
                        id="share-twitter-btn"
                        href={twitterShareHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 py-2 px-2 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-bold shadow-xs transition-all hover:scale-[1.02] cursor-pointer min-h-[38px]"
                        title="Tweet or share product deal to Twitter / X"
                      >
                        <Twitter className="w-4 h-4 flex-shrink-0 fill-current" />
                        <span>Twitter / X</span>
                      </a>

                      {/* Facebook Button */}
                      <a
                        id="share-facebook-btn"
                        href={facebookShareHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 py-2 px-2 bg-[#1877F2] hover:bg-[#166fe5] text-white rounded-lg text-xs font-bold shadow-xs transition-all hover:scale-[1.02] cursor-pointer min-h-[38px]"
                        title="Share product deal to Facebook timeline or group"
                      >
                        <Facebook className="w-4 h-4 flex-shrink-0 fill-current" />
                        <span>Facebook</span>
                      </a>

                      {/* Copy Link / Native Share */}
                      <button
                        id="share-copy-link-btn"
                        type="button"
                        onClick={handleNativeShare}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold shadow-xs transition-all hover:scale-[1.02] cursor-pointer border min-h-[38px] ${
                          copiedLink
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                            : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                        }`}
                        title="Copy direct product link to clipboard"
                      >
                        {copiedLink ? (
                          <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        ) : (
                          <Copy className="w-4 h-4 flex-shrink-0" />
                        )}
                        <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Frequently Bought Together Bundle Recommendations Section */}
          <FrequentlyBoughtTogether
            currentProduct={product}
            cartItems={cartItems}
            allProducts={allProducts}
            onAddToCart={onAddToCart}
            onSelectProduct={onSelectProduct}
          />

          {/* Tabs: Specifications, Full Description, Customer Reviews */}
          <div className="border-t border-gray-200 pt-6">
            <div className="flex border-b border-gray-200 gap-4 text-xs font-bold">
              <button
                onClick={() => setActiveTab('specs')}
                className={`pb-2 transition-colors border-b-2 ${
                  activeTab === 'specs'
                    ? 'border-[#0052cc] text-[#0052cc]'
                    : 'border-transparent text-gray-500 hover:text-slate-800'
                }`}
              >
                Full Specifications
              </button>
              <button
                onClick={() => setActiveTab('description')}
                className={`pb-2 transition-colors border-b-2 ${
                  activeTab === 'description'
                    ? 'border-[#0052cc] text-[#0052cc]'
                    : 'border-transparent text-gray-500 hover:text-slate-800'
                }`}
              >
                Product Description
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`pb-2 transition-colors border-b-2 flex items-center gap-1.5 ${
                  activeTab === 'reviews'
                    ? 'border-[#0052cc] text-[#0052cc] font-bold'
                    : 'border-transparent text-gray-500 hover:text-slate-800'
                }`}
              >
                <span>Customer Reviews</span>
                <span className="bg-amber-100 text-amber-900 font-bold px-1.5 py-0.2 rounded-full text-[10px]">
                  {currentReviews.length}
                </span>
              </button>
            </div>

            <div className="py-4 text-xs">
              {activeTab === 'specs' && (
                <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden">
                  {Object.entries(product.specs).map(([key, val], i) => (
                    <div
                      key={key}
                      className={`grid grid-cols-3 p-2.5 ${i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}
                    >
                      <span className="font-bold text-slate-700 capitalize">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </span>
                      <span className="col-span-2 text-slate-800">{val || 'Standard'}</span>
                    </div>
                  ))}
                  <div className="grid grid-cols-3 p-2.5 bg-gray-50">
                    <span className="font-bold text-slate-700">Official Warranty</span>
                    <span className="col-span-2 text-slate-800">{product.warranty}</span>
                  </div>
                  <div className="grid grid-cols-3 p-2.5 bg-white">
                    <span className="font-bold text-slate-700">Rohal SKU Code</span>
                    <span className="col-span-2 text-slate-800 font-mono">{product.sku}</span>
                  </div>
                </div>
              )}

              {activeTab === 'description' && (
                <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed space-y-3">
                  <p>{product.description}</p>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <h5 className="font-bold text-slate-900 mb-1">Authenticity & Quality Guarantee</h5>
                    <p className="text-[11px] text-gray-600">
                      Every item sold at Rohal Technologies undergoes rigorous testing before dispatch with full warranty and secure nationwide delivery via Lipa na M-Pesa.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'reviews' && (
                <ProductReviewsSection
                  product={product}
                  reviews={currentReviews}
                  reviewsConfig={reviewsConfig}
                  onAddReview={(prodId, newRev) => {
                    if (onAddReview) {
                      onAddReview(prodId, newRev);
                    }
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
