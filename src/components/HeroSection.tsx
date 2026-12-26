import React, { useState, useEffect } from 'react';
import {
  Laptop,
  Smartphone,
  Store,
  HardDrive,
  ShieldCheck,
  Zap,
  Tv,
  ChevronRight,
  PhoneCall,
  Truck,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldAlert,
  ChevronLeft,
  Sliders,
  Link as LinkIcon,
} from 'lucide-react';
import { ProductCategory, Product, HeroSlide } from '../types';
import { CATEGORIES_METADATA } from '../data/catalog';
import { STORE_CONTACT } from '../data/catalog';
import { WordPressCMSContent } from '../data/wordpressTheme';
import { DEFAULT_HERO_SLIDES } from '../data/heroSlides';

interface HeroSectionProps {
  selectedCategory: ProductCategory;
  onCategorySelect: (cat: ProductCategory) => void;
  onSelectSubcategory: (sub: string) => void;
  onOpenServicesModal: () => void;
  onProductClick: (p: Product) => void;
  featuredProducts: Product[];
  cmsContent?: WordPressCMSContent;
  onOpenCheckout?: () => void;
  onOpenMpesaApi?: () => void;
  slides?: HeroSlide[];
  onOpenSliderDesigner?: () => void;
  onBuyNow?: (p: Product) => void;
  allProducts?: Product[];
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  selectedCategory,
  onCategorySelect,
  onSelectSubcategory,
  onOpenServicesModal,
  onProductClick,
  featuredProducts,
  cmsContent,
  onOpenCheckout,
  onOpenMpesaApi,
  slides: customSlides,
  onOpenSliderDesigner,
  onBuyNow,
  allProducts,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);

  const activeSlides: HeroSlide[] =
    customSlides && customSlides.length > 0 ? customSlides : DEFAULT_HERO_SLIDES;

  const slides = activeSlides;

  // Auto rotate slides
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const handleSlideAction = (slide: HeroSlide) => {
    if (slide.actionType === 'direct_purchase') {
      if (slide.productId && allProducts) {
        const target = allProducts.find((p) => p.id === slide.productId);
        if (target) {
          if (onBuyNow) {
            onBuyNow(target);
            return;
          }
        }
      }
      if (onOpenCheckout) {
        onOpenCheckout();
        return;
      }
    } else if (slide.actionType === 'checkout') {
      if (onOpenCheckout) {
        onOpenCheckout();
        return;
      }
    } else if (slide.actionType === 'product_url') {
      if (slide.productId && allProducts) {
        const target = allProducts.find((p) => p.id === slide.productId);
        if (target) {
          onProductClick(target);
          return;
        }
      }
      if (slide.productUrl && allProducts) {
        const match = slide.productUrl.match(/\/product\/(.+)/);
        if (match) {
          const prodId = match[1];
          const target = allProducts.find((p) => p.id === prodId || p.sku === prodId);
          if (target) {
            onProductClick(target);
            return;
          }
        }
        if (slide.productUrl.startsWith('http')) {
          window.location.assign(slide.productUrl);
          return;
        }
      }
      onCategorySelect(slide.category || 'Laptops & Computers');
    } else {
      onCategorySelect(slide.category || 'Laptops & Computers');
    }
  };

  const getCategoryIcon = (id: string) => {
    switch (id) {
      case 'Laptops & Computers':
        return <Laptop className="w-4 h-4 text-slate-600" />;
      case 'Smartphones & Tablets':
        return <Smartphone className="w-4 h-4 text-slate-600" />;
      case 'POS Systems & Retail':
        return <Store className="w-4 h-4 text-amber-600" />;
      case 'Computer Accessories':
        return <HardDrive className="w-4 h-4 text-slate-600" />;
      case 'Networking & CCTV':
        return <ShieldCheck className="w-4 h-4 text-slate-600" />;
      case 'Power & UPS':
        return <Zap className="w-4 h-4 text-slate-600" />;
      case 'Audio & Appliances':
        return <Tv className="w-4 h-4 text-slate-600" />;
      default:
        return <Laptop className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <section id="jumia-hero-section" className="max-w-7xl mx-auto px-4 pt-4">
      {/* 3-Column Jumia Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Left Column: Category Side Menu */}
        <div className="hidden lg:block lg:col-span-3 bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-3 bg-slate-50 border-b border-gray-100 flex items-center justify-between">
            <span className="text-xs font-black tracking-wider text-slate-700 uppercase">Categories</span>
            <span className="text-[11px] text-amber-600 font-bold">Rohal Catalog</span>
          </div>
          <div className="divide-y divide-gray-50 flex-1 py-1">
            {CATEGORIES_METADATA.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <div key={cat.id} className="relative group">
                  <button
                    onClick={() => onCategorySelect(cat.id as ProductCategory)}
                    className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-amber-50 text-amber-900 font-bold'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-amber-600'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      {getCategoryIcon(cat.id)}
                      <span className="truncate">{cat.label}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                  </button>

                  {/* Flyout Submenu on Hover */}
                  <div className="hidden group-hover:block absolute left-full top-0 w-64 bg-white border border-gray-200 shadow-xl rounded-r-lg z-50 p-4 -ml-px">
                    <p className="text-xs font-bold text-slate-900 border-b pb-2 mb-2">{cat.label}</p>
                    <p className="text-[11px] text-gray-500 mb-3">{cat.description}</p>
                    <div className="space-y-1.5">
                      {cat.subcategories.map((sub) => (
                        <button
                          key={sub}
                          onClick={(e) => {
                            e.stopPropagation();
                            onCategorySelect(cat.id as ProductCategory);
                            onSelectSubcategory(sub);
                          }}
                          className="w-full text-left text-xs text-slate-600 hover:text-amber-600 hover:bg-amber-50/60 px-2 py-1.5 rounded transition-colors flex items-center justify-between"
                        >
                          <span>{sub}</span>
                          <span className="text-[10px] text-gray-400">View</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-gradient-to-r from-amber-500/10 to-transparent border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-900">Need Custom Quote?</span>
            <button
              onClick={onOpenServicesModal}
              className="text-amber-600 hover:text-amber-800 font-bold hover:underline flex items-center gap-0.5"
            >
              <span>Ask IT Team</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Center Column: Big Carousel Slider */}
        <div className="lg:col-span-6 relative rounded-lg overflow-hidden min-h-[340px] sm:min-h-[380px] shadow-sm flex flex-col justify-between">
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                idx === activeSlide ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {/* Background Image with Gradient Overlay */}
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${slide.imageUrl})` }}
              />
              <div className={`absolute inset-0 bg-gradient-to-r ${slide.bgGradient} opacity-92`} />

              {/* Slide Content */}
              <div className="relative h-full flex flex-col justify-between p-6 sm:p-8 text-white z-20">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 text-white backdrop-blur-sm border border-white/20 mb-3">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>{slide.badge}</span>
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight max-w-md">
                    {slide.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-200 mt-2 max-w-sm line-clamp-2 leading-relaxed">
                    {slide.subtitle}
                  </p>
                  <div className="mt-3 inline-block">
                    <span className="text-sm sm:text-base font-extrabold text-amber-400 bg-black/40 px-3 py-1 rounded border border-amber-400/30">
                      {slide.highlight}
                    </span>
                  </div>
                </div>

                <div className="pt-4 flex items-center gap-3">
                  <button
                    onClick={() => handleSlideAction(slide)}
                    className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-5 py-2.5 rounded text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-md flex items-center gap-2 group cursor-pointer"
                  >
                    <span>{slide.ctaText}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                  <button
                    onClick={onOpenServicesModal}
                    className="bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm border border-white/20 px-4 py-2.5 rounded text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Eldoret Pickup Info
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Quick "Design Sliders" Launch Button for Store Admin */}
          {onOpenSliderDesigner && (
            <button
              id="hero-design-sliders-btn"
              onClick={onOpenSliderDesigner}
              className="absolute top-3 right-3 z-30 bg-black/60 hover:bg-black/85 text-amber-300 hover:text-amber-200 border border-amber-500/50 hover:border-amber-400 text-[11px] font-bold px-2.5 py-1 rounded-md backdrop-blur-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer group"
              title="Design and upload custom slider banners with product URLs or purchase links"
            >
              <Sliders className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-45 transition-transform" />
              <span className="hidden sm:inline">Design Sliders</span>
            </button>
          )}

          {/* Carousel Arrows */}
          <button
            onClick={() => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
            title="Previous"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
            title="Next"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Carousel Indicators */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSlide(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === activeSlide ? 'w-6 bg-[#0052cc]' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Right Column: Jumia-style Quick Service & Action Cards */}
        <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col gap-3">
          {/* Card 1: Call to Order & WhatsApp */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm flex-1 flex flex-col justify-between">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-[#0052cc] flex-shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Call & WhatsApp Order
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Instant phone or WhatsApp orders handled by Rohal Tech staff.
                </p>
                <div className="mt-2 flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${STORE_CONTACT.phone1.replace(/\s+/g, '')}`}
                      className="text-xs font-extrabold text-[#0052cc] hover:underline"
                    >
                      {STORE_CONTACT.phone1}
                    </a>
                    <span className="text-gray-300">•</span>
                    <a
                      href={`tel:${STORE_CONTACT.phone2.replace(/\s+/g, '')}`}
                      className="text-xs font-extrabold text-[#0052cc] hover:underline"
                    >
                      {STORE_CONTACT.phone2}
                    </a>
                  </div>
                  {STORE_CONTACT.phone3 && (
                    <a
                      href={`tel:${STORE_CONTACT.phone3.replace(/\s+/g, '')}`}
                      className="text-[10px] text-gray-500 hover:text-[#0052cc] font-semibold"
                    >
                      Uganda: {STORE_CONTACT.phone3}
                    </a>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px]">
              <span className="text-gray-500">Fast Kenyan Delivery</span>
              <span className="font-bold text-emerald-600">Active Now</span>
            </div>
          </div>

          {/* Card 2: Physical Store & Same-Day Collection */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm flex-1 flex flex-col justify-between">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-[#0052cc] flex-shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Eldoret & Nationwide Delivery
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Pick up at Tarita Centre Rm 33 or receive door-to-door express.
                </p>
                <span className="inline-block mt-1 text-[11px] font-semibold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Store Pickup (From KSh 80)
                </span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px]">
              <span className="text-gray-500">M-Pesa on Delivery</span>
              <span className="font-bold text-slate-700">Supported</span>
            </div>
          </div>

          {/* Card 3: POS & ICT Consultancy */}
          <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white rounded-lg p-4 shadow-sm flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-blue-300 tracking-wider uppercase">
                  B2B & Enterprise
                </span>
                <Store className="w-4 h-4 text-blue-400" />
              </div>
              <h4 className="text-xs font-bold text-white mt-1">
                POS Hardware & KRA e-TIMS
              </h4>
              <p className="text-[11px] text-gray-300 mt-1 leading-snug">
                Complete retail setups for supermarkets, chemists, and bars.
              </p>
            </div>
            <button
              onClick={onOpenServicesModal}
              className="mt-3 w-full bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-extrabold py-1.5 rounded text-center transition-colors shadow-xs"
            >
              Get Free Quotation
            </button>
          </div>
        </div>
      </div>

      {/* Jumia-style Value Propositions Strip */}
      <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2 bg-white p-3 rounded-lg border border-gray-200 shadow-xs text-xs">
        <div className="flex items-center gap-2.5 p-1.5">
          <div className="w-7 h-7 rounded bg-blue-50 flex items-center justify-center text-[#0052cc] flex-shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-slate-800">100% Genuine Tech</p>
            <p className="text-[10px] text-gray-500">Direct from Authorized Brands</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-1.5">
          <div className="w-7 h-7 rounded bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
            <RotateCcw className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-slate-800">7 Days Return</p>
            <p className="text-[10px] text-gray-500">Hassle-Free Replacement</p>
          </div>
        </div>

        <div
          onClick={onOpenCheckout}
          className="flex items-center gap-2.5 p-1.5 cursor-pointer hover:bg-sky-50/50 rounded transition-colors"
          title="Browse Pickup Stations & Delivery Options"
        >
          <div className="w-7 h-7 rounded bg-sky-50 flex items-center justify-center text-sky-600 flex-shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-slate-800">47 Counties Ward Pickup</p>
            <p className="text-[10px] text-gray-500">Free Station Pickups &amp; Doorstep</p>
          </div>
        </div>

        <div
          onClick={onOpenCheckout}
          className="flex items-center gap-2.5 p-1.5 cursor-pointer hover:bg-purple-50/50 rounded transition-colors"
          title="Fast Safaricom M-Pesa Checkout"
        >
          <div className="w-7 h-7 rounded bg-purple-50 flex items-center justify-center text-purple-600 flex-shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-slate-800">Lipa na M-Pesa Online</p>
            <p className="text-[10px] text-gray-500">Instant STK Prompt on Phone</p>
          </div>
        </div>
      </div>
    </section>
  );
};
