import React, { useState } from 'react';
import {
  X,
  Upload,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Sparkles,
  Link as LinkIcon,
  ShoppingCart,
  Eye,
  Check,
  RotateCcw,
  Sliders,
  Image as ImageIcon,
  ExternalLink,
  Tag,
  Palette,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { HeroSlide, Product, ProductCategory } from '../types';
import { SLIDER_DESIGN_PRESETS, DEFAULT_HERO_SLIDES } from '../data/heroSlides';
import { formatKSh } from '../utils/formatters';

interface SliderDesignerModalProps {
  isOpen: boolean;
  onClose: () => void;
  slides: HeroSlide[];
  onSaveSlides: (updatedSlides: HeroSlide[]) => void;
  products: Product[];
  categories: ProductCategory[];
}

const GRADIENT_PRESETS = [
  { id: 'slate-navy', label: 'Dark Slate & Navy', value: 'from-slate-950 via-slate-900 to-indigo-950' },
  { id: 'emerald-forest', label: 'Emerald & Forest Tech', value: 'from-emerald-950 via-slate-950 to-slate-900' },
  { id: 'amber-gold', label: 'Warm Amber & Gold', value: 'from-amber-950 via-slate-950 to-slate-900' },
  { id: 'sky-indigo', label: 'Sky Blue & Cyber Indigo', value: 'from-sky-950 via-slate-950 to-indigo-950' },
  { id: 'crimson-ruby', label: 'Crimson & Deep Ruby', value: 'from-rose-950 via-slate-950 to-slate-900' },
  { id: 'pure-obsidian', label: 'Pure Obsidian Carbon', value: 'from-gray-950 via-slate-900 to-black' },
];

const ACCENT_COLORS = [
  { id: 'amber', label: 'Amber Gold', value: 'text-amber-400', hex: '#fbbf24' },
  { id: 'emerald', label: 'Emerald Green', value: 'text-emerald-400', hex: '#34d399' },
  { id: 'sky', label: 'Sky Cyan', value: 'text-sky-400', hex: '#38bdf8' },
  { id: 'orange', label: 'Jumia Orange', value: 'text-orange-400', hex: '#fb923c' },
  { id: 'rose', label: 'Rose Pink', value: 'text-rose-400', hex: '#fb7185' },
  { id: 'violet', label: 'Cyber Violet', value: 'text-violet-400', hex: '#a78bfa' },
];

export const SliderDesignerModal: React.FC<SliderDesignerModalProps> = ({
  isOpen,
  onClose,
  slides,
  onSaveSlides,
  products,
  categories,
}) => {
  const [slideList, setSlideList] = useState<HeroSlide[]>(() =>
    slides && slides.length > 0 ? JSON.parse(JSON.stringify(slides)) : DEFAULT_HERO_SLIDES
  );
  const [selectedSlideId, setSelectedSlideId] = useState<string>(() =>
    slideList[0]?.id || 'slide-1'
  );
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [isSavedMessage, setIsSavedMessage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState('');

  const currentSlide =
    slideList.find((s) => s.id === selectedSlideId) || slideList[0];

  const updateCurrentSlide = (updates: Partial<HeroSlide>) => {
    if (!currentSlide) return;
    setSlideList((prev) =>
      prev.map((s) => (s.id === currentSlide.id ? { ...s, ...updates } : s))
    );
  };

  const handleAddNewSlide = () => {
    setErrorMsg(null);
    const newId = `slide-custom-${Date.now()}`;
    const newSlide: HeroSlide = {
      id: newId,
      badge: 'NEW PROMOTIONAL CAMPAIGN',
      title: 'Exciting Tech Deal & Fast Delivery',
      subtitle: 'Premium electronics with official manufacturer warranty and free Eldoret pickup.',
      highlight: 'Special Offer',
      ctaText: 'Shop Now',
      category: 'Laptops & Computers',
      bgGradient: 'from-slate-950 via-slate-900 to-indigo-950',
      accentColor: 'text-amber-400',
      imageUrl: '',
      actionType: 'product_url',
      productUrl: '/product/prod-hp-290-g4',
      directPurchase: false,
      isActive: true,
    };
    setSlideList((prev) => [...prev, newSlide]);
    setSelectedSlideId(newId);
  };

  const handleDeleteSlide = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (slideList.length <= 1) {
      setErrorMsg('You must keep at least one hero slide in the carousel.');
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }
    const filtered = slideList.filter((s) => s.id !== id);
    setSlideList(filtered);
    if (selectedSlideId === id) {
      setSelectedSlideId(filtered[0].id);
    }
  };

  const handleMoveSlide = (index: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slideList.length) return;
    const copy = [...slideList];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    setSlideList(copy);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, WebP).');
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }

    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        updateCurrentSlide({ imageUrl: dataUrl });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAutofillFromProduct = (product: Product) => {
    updateCurrentSlide({
      productId: product.id,
      productUrl: `/product/${product.id}`,
      title: product.name,
      badge: `${product.brand.toUpperCase()} OFFICIAL CATALOG`,
      highlight: formatKSh(product.price),
      ctaText: `Buy ${product.brand} - ${formatKSh(product.price)}`,
      category: product.category,
      imageUrl: product.images[0] || currentSlide.imageUrl,
    });
  };

  const handleApplyPreset = (preset: typeof SLIDER_DESIGN_PRESETS[0]) => {
    updateCurrentSlide({
      badge: preset.badge,
      title: preset.title,
      subtitle: preset.subtitle,
      highlight: preset.highlight,
      ctaText: preset.ctaText,
      category: preset.category,
      bgGradient: preset.bgGradient,
      accentColor: preset.accentColor,
      imageUrl: preset.imageUrl,
    });
  };

  const handleSave = () => {
    onSaveSlides(slideList);
    setIsSavedMessage(true);
    setTimeout(() => {
      setIsSavedMessage(false);
      onClose();
    }, 1200);
  };

  const handleResetToDefaults = () => {
    setSlideList(JSON.parse(JSON.stringify(DEFAULT_HERO_SLIDES)));
    setSelectedSlideId(DEFAULT_HERO_SLIDES[0].id);
    setConfirmReset(false);
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
      p.brand.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(productSearchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div
      id="slider-designer-modal"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div className="bg-slate-900 border border-slate-700 w-full max-w-6xl rounded-xl shadow-2xl overflow-hidden text-white flex flex-col max-h-[94vh]">
        {/* Header Bar */}
        <div className="bg-slate-950 border-b border-slate-800 px-4 sm:px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow">
              <Sliders className="w-4 h-4 text-slate-950" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>Slider &amp; Hero Banner Designer Studio</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-bold uppercase">
                  CMS Tool
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Design custom promotional slides, upload banner artwork, and link to product URLs or instant purchase triggers.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {confirmReset ? (
              <div className="flex items-center gap-1.5 bg-slate-800 border border-amber-500/40 px-2.5 py-1 rounded-lg text-xs">
                <span className="text-amber-300 font-semibold">Reset slides?</span>
                <button
                  type="button"
                  onClick={handleResetToDefaults}
                  className="bg-amber-500 text-slate-950 font-bold px-2 py-0.5 rounded cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-slate-300 hover:text-white px-1.5 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmReset(true)}
                className="text-xs text-slate-400 hover:text-white px-2.5 py-1.5 rounded hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
                title="Revert to default factory banners"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset Defaults</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Workspace Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* Left: Slide Selector & Reordering (3 cols) */}
          <div className="lg:col-span-3 p-3 sm:p-4 bg-slate-950/60 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Slides List ({slideList.length})
                </span>
                <button
                  onClick={handleAddNewSlide}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-2 py-1 rounded flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Slide</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[46vh] lg:max-h-[68vh] overflow-y-auto pr-1">
                {slideList.map((slide, idx) => {
                  const isSelected = slide.id === currentSlide?.id;
                  return (
                    <div
                      key={slide.id}
                      onClick={() => setSelectedSlideId(slide.id)}
                      className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-2 group ${
                        isSelected
                          ? 'bg-amber-500/10 border-amber-500/80 text-white shadow-md'
                          : 'bg-slate-900/80 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-[10px] font-bold text-slate-400 flex items-center justify-center flex-shrink-0">
                          {idx + 1}
                        </span>
                        <div className="w-10 h-8 rounded bg-slate-800 overflow-hidden flex-shrink-0 border border-slate-700">
                          <img
                            src={slide.imageUrl}
                            alt=""
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {slide.title || 'Untitled Slide'}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                            <span>{slide.highlight || slide.badge}</span>
                            <span>•</span>
                            <span className="text-amber-400 font-medium">
                              {slide.actionType === 'direct_purchase'
                                ? 'Buy Now'
                                : slide.actionType === 'product_url'
                                ? 'Product URL'
                                : slide.actionType === 'checkout'
                                ? 'Checkout'
                                : 'Category'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        {idx > 0 && (
                          <button
                            onClick={(e) => handleMoveSlide(idx, 'up', e)}
                            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-700"
                            title="Move Up"
                          >
                            <MoveUp className="w-3 h-3" />
                          </button>
                        )}
                        {idx < slideList.length - 1 && (
                          <button
                            onClick={(e) => handleMoveSlide(idx, 'down', e)}
                            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-700"
                            title="Move Down"
                          >
                            <MoveDown className="w-3 h-3" />
                          </button>
                        )}
                        {slideList.length > 1 && (
                          <button
                            onClick={(e) => handleDeleteSlide(slide.id, e)}
                            className="p-1 text-rose-400 hover:text-rose-200 rounded hover:bg-rose-950"
                            title="Delete Slide"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Presets Drawer */}
            <div className="mt-4 pt-3 border-t border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Apply Ready-Made Preset
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {SLIDER_DESIGN_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleApplyPreset(preset)}
                    className="text-left bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 p-1.5 rounded text-[11px] transition-colors cursor-pointer"
                  >
                    <span className="font-bold block truncate text-slate-200">{preset.name}</span>
                    <span className="text-[9px] text-amber-400 block">{preset.highlight}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Center/Right: Current Slide Editor & Live Preview (9 cols) */}
          <div className="lg:col-span-9 p-4 sm:p-6 space-y-6">
            {/* 1. Live Interactive Banner Preview */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Real-Time Banner Preview</span>
                </span>
                <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-0.5 rounded text-[11px]">
                  <button
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      previewDevice === 'desktop' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400'
                    }`}
                  >
                    Desktop (16:9)
                  </button>
                  <button
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      previewDevice === 'mobile' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400'
                    }`}
                  >
                    Mobile Aspect
                  </button>
                </div>
              </div>

              {/* Preview Container */}
              <div
                className={`relative rounded-xl overflow-hidden border border-slate-700 shadow-2xl transition-all ${
                  previewDevice === 'mobile' ? 'max-w-md mx-auto aspect-[4/3]' : 'w-full aspect-[21/9] min-h-[220px]'
                }`}
              >
                {/* Background Image with Object-Cover */}
                <img
                  src={currentSlide?.imageUrl}
                  alt={currentSlide?.title}
                  className="absolute inset-0 w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />

                {/* Dark Gradient Overlay */}
                <div
                  className={`absolute inset-0 bg-gradient-to-r ${currentSlide?.bgGradient || 'from-slate-950 via-slate-900 to-indigo-950'} opacity-90`}
                />

                {/* Banner Content Layout */}
                <div className="relative h-full p-4 sm:p-6 flex flex-col justify-center max-w-2xl">
                  {/* Top Badge */}
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-block bg-amber-500 text-slate-950 text-[10px] sm:text-xs font-black px-2.5 py-0.5 rounded tracking-wider uppercase shadow-xs">
                      {currentSlide?.badge || 'OFFICIAL CATALOG'}
                    </span>
                    {currentSlide?.highlight && (
                      <span className={`text-[11px] sm:text-xs font-bold ${currentSlide?.accentColor || 'text-amber-400'}`}>
                        {currentSlide.highlight}
                      </span>
                    )}
                  </div>

                  {/* Headline */}
                  <h3 className="text-base sm:text-2xl lg:text-3xl font-black text-white leading-tight mb-2 drop-shadow-md line-clamp-2">
                    {currentSlide?.title || 'Slide Title'}
                  </h3>

                  {/* Subtitle */}
                  <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 mb-4 drop-shadow">
                    {currentSlide?.subtitle || 'Subtitle / Description text goes here.'}
                  </p>

                  {/* Interactive Button */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className="bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs sm:text-sm font-black px-4 py-2 rounded-md shadow-lg flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
                    >
                      <span>{currentSlide?.ctaText || 'Shop Now'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {/* Action badge reminder */}
                    <span className="text-[11px] text-slate-400 bg-slate-950/70 border border-slate-800 px-2 py-1 rounded">
                      {currentSlide?.actionType === 'direct_purchase' && '⚡ Triggers Instant Buy Now'}
                      {currentSlide?.actionType === 'product_url' && `🔗 Links to: ${currentSlide.productUrl || 'Product'}`}
                      {currentSlide?.actionType === 'checkout' && '🛒 Opens Checkout Prompt'}
                      {currentSlide?.actionType === 'category' && `📂 Filters: ${currentSlide.category}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. THE CORE REQUEST: "where to put product url or purchase" */}
            <div className="bg-slate-950 border-2 border-amber-500/60 rounded-xl p-4 sm:p-5 shadow-lg relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center font-black">
                  <LinkIcon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white flex items-center gap-2">
                    <span>Slide Destination: Where to Put Product URL or Purchase</span>
                    <span className="text-[10px] bg-amber-500 text-slate-950 font-bold px-1.5 py-0.2 rounded">
                      Required
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    Configure what happens when a customer clicks on this banner or its CTA button.
                  </p>
                </div>
              </div>

              {/* Action Type Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => updateCurrentSlide({ actionType: 'product_url' })}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                    currentSlide?.actionType === 'product_url'
                      ? 'bg-amber-500/20 border-amber-500 text-white font-bold shadow'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold mb-1 text-amber-400">
                    <LinkIcon className="w-3.5 h-3.5" />
                    <span>Product URL</span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    Links to product page or custom URL
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => updateCurrentSlide({ actionType: 'direct_purchase', directPurchase: true })}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                    currentSlide?.actionType === 'direct_purchase'
                      ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold shadow'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold mb-1 text-emerald-400">
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Direct Purchase</span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    Adds to cart &amp; opens instant Buy Now
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => updateCurrentSlide({ actionType: 'checkout' })}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                    currentSlide?.actionType === 'checkout'
                      ? 'bg-sky-500/20 border-sky-500 text-white font-bold shadow'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold mb-1 text-sky-400">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Instant Checkout</span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    Opens M-Pesa Express Checkout
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => updateCurrentSlide({ actionType: 'category' })}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                    currentSlide?.actionType === 'category'
                      ? 'bg-purple-500/20 border-purple-500 text-white font-bold shadow'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold mb-1 text-purple-400">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Category Catalog</span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    Filters store to selected category
                  </div>
                </button>
              </div>

              {/* Form Fields according to Action Type */}
              {currentSlide?.actionType === 'product_url' && (
                <div className="space-y-3 bg-slate-900/80 p-3.5 rounded-lg border border-slate-800">
                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      Product URL (or Relative Path)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <LinkIcon className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                        <input
                          id="slider-product-url-input"
                          type="text"
                          value={currentSlide.productUrl || ''}
                          onChange={(e) => updateCurrentSlide({ productUrl: e.target.value })}
                          placeholder="/product/prod-hp-290-g4 or https://..."
                          className="w-full bg-slate-950 border border-slate-700 rounded-md pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono"
                        />
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Tip: You can use product paths like <code className="text-amber-300">/product/prod-hp-290-g4</code> or select from the catalog below to auto-fill.
                    </span>
                  </div>

                  {/* Catalog Product Quick Auto-Fill */}
                  <div className="pt-2 border-t border-slate-800">
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Quick Auto-Fill From Store Catalog
                    </label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={productSearchQuery}
                        onChange={(e) => setProductSearchQuery(e.target.value)}
                        placeholder="Search product name or SKU to auto-fill..."
                        className="flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                      {filteredProducts.slice(0, 5).map((prod) => (
                        <div
                          key={prod.id}
                          className="flex items-center justify-between p-1.5 rounded bg-slate-950/60 hover:bg-slate-950 border border-slate-800/80 text-xs"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <img
                              src={prod.images[0]}
                              alt=""
                              className="w-6 h-6 object-cover rounded flex-shrink-0"
                            />
                            <span className="truncate text-slate-200">{prod.name}</span>
                            <span className="text-amber-400 font-bold flex-shrink-0">
                              {formatKSh(prod.price)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAutofillFromProduct(prod)}
                            className="bg-amber-500/20 hover:bg-amber-500 hover:text-slate-950 text-amber-300 text-[10px] font-bold px-2 py-1 rounded transition-colors flex-shrink-0 cursor-pointer"
                          >
                            Auto-fill Slide
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {currentSlide?.actionType === 'direct_purchase' && (
                <div className="space-y-3 bg-emerald-950/20 p-3.5 rounded-lg border border-emerald-900/50">
                  <label className="block text-xs font-bold text-emerald-300 mb-1">
                    Select Target Product for 1-Click Purchase / Lipa na M-Pesa
                  </label>
                  <select
                    id="slider-direct-purchase-select"
                    value={currentSlide.productId || ''}
                    onChange={(e) => {
                      const selected = products.find((p) => p.id === e.target.value);
                      if (selected) {
                        handleAutofillFromProduct(selected);
                        updateCurrentSlide({
                          actionType: 'direct_purchase',
                          productId: selected.id,
                          productUrl: `/product/${selected.id}`,
                          directPurchase: true,
                        });
                      }
                    }}
                    className="w-full bg-slate-950 border border-emerald-700/60 rounded-md px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="">-- Choose Catalog Product to Purchase --</option>
                    {products.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.brand} {prod.name.substring(0, 60)}... ({formatKSh(prod.price)})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-emerald-200/80">
                    When a buyer clicks this banner or the CTA button, this product will be added to cart and the Lipa na M-Pesa order checkout modal will immediately pop up for instant payment.
                  </p>
                </div>
              )}

              {currentSlide?.actionType === 'category' && (
                <div className="space-y-2 bg-purple-950/20 p-3.5 rounded-lg border border-purple-900/50">
                  <label className="block text-xs font-bold text-purple-300 mb-1">
                    Select Target Store Category
                  </label>
                  <select
                    value={currentSlide.category || 'Laptops & Computers'}
                    onChange={(e) => updateCurrentSlide({ category: e.target.value as ProductCategory })}
                    className="w-full bg-slate-950 border border-purple-700/60 rounded-md px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    {categories.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* 3. Banner Artwork & Image Upload Studio */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                <span>Banner Artwork &amp; Image Upload</span>
              </span>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Upload from Computer */}
                <div className="border-2 border-dashed border-slate-700 hover:border-amber-500 rounded-lg p-4 text-center transition-colors bg-slate-900/50 flex flex-col items-center justify-center">
                  <Upload className="w-8 h-8 text-amber-400 mb-2" />
                  <span className="text-xs font-bold text-white block mb-1">
                    Upload Banner Image from Computer
                  </span>
                  <span className="text-[10px] text-slate-400 block mb-3">
                    Drag &amp; drop or click to upload PNG, JPG, or WebP. Auto-converts to high-res data URL.
                  </span>
                  <label className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-3 py-1.5 rounded cursor-pointer transition-colors shadow">
                    <span>Browse Image File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Direct Image URL */}
                <div className="space-y-3 bg-slate-900/50 p-3.5 rounded-lg border border-slate-800 flex flex-col justify-between">
                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      Or Paste Image Web URL
                    </label>
                    <input
                      type="text"
                      value={currentSlide?.imageUrl || ''}
                      onChange={(e) => updateCurrentSlide({ imageUrl: e.target.value })}
                      placeholder="https://... hosted image URL"
                      className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">Current Image:</span>
                    <div className="w-10 h-8 rounded overflow-hidden border border-slate-700">
                      <img
                        src={currentSlide?.imageUrl}
                        alt=""
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Gradient & Styling Choices */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                    <Palette className="w-3.5 h-3.5 text-amber-400" />
                    <span>Overlay Gradient Atmosphere</span>
                  </label>
                  <select
                    value={currentSlide?.bgGradient || GRADIENT_PRESETS[0].value}
                    onChange={(e) => updateCurrentSlide({ bgGradient: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {GRADIENT_PRESETS.map((grad) => (
                      <option key={grad.id} value={grad.value}>
                        {grad.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-amber-400" />
                    <span>Accent Highlight Color</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    {ACCENT_COLORS.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => updateCurrentSlide({ accentColor: col.value })}
                        style={{ backgroundColor: col.hex }}
                        className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                          currentSlide?.accentColor === col.value
                            ? 'border-white scale-110 shadow-lg'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                        title={col.label}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Slide Headlines & Copywriting */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                Slide Headline, Subtitle &amp; Button Text
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Badge / Tagline (Upper pill)
                  </label>
                  <input
                    type="text"
                    value={currentSlide?.badge || ''}
                    onChange={(e) => updateCurrentSlide({ badge: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Price / Deal Highlight (e.g. "From KSh 48,500")
                  </label>
                  <input
                    type="text"
                    value={currentSlide?.highlight || ''}
                    onChange={(e) => updateCurrentSlide({ highlight: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Main Headline (Big Bold Title)
                </label>
                <input
                  type="text"
                  value={currentSlide?.title || ''}
                  onChange={(e) => updateCurrentSlide({ title: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Subheadline / Short Description
                </label>
                <textarea
                  rows={2}
                  value={currentSlide?.subtitle || ''}
                  onChange={(e) => updateCurrentSlide({ subtitle: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  CTA Button Label
                </label>
                <input
                  type="text"
                  value={currentSlide?.ctaText || ''}
                  onChange={(e) => updateCurrentSlide({ ctaText: e.target.value })}
                  className="w-full sm:w-1/2 bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-950 border-t border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between flex-shrink-0">
          <div className="text-xs text-slate-400">
            {errorMsg && (
              <span className="text-rose-400 font-bold">{errorMsg}</span>
            )}
            {isSavedMessage && (
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Check className="w-4 h-4" />
                <span>Slider changes saved successfully to Rohal storefront!</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="save-sliders-btn"
              onClick={handleSave}
              className="px-5 py-2 text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg shadow-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save &amp; Publish Sliders</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
