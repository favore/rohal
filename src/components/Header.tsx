import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  ShoppingCart,
  User,
  HelpCircle,
  PhoneCall,
  MapPin,
  ChevronDown,
  ShieldCheck,
  Truck,
  Heart,
  Package,
  Layers,
  Sparkles,
  X,
  ExternalLink,
  Smartphone,
  Palette,
  Lock,
  LogOut,
  Scale,
  Laptop,
  Store,
  HardDrive,
  Zap,
  Tv,
  Check,
  ChevronRight,
  Barcode,
  Sliders,
  Puzzle,
  FileSpreadsheet,
  PlusCircle,
} from 'lucide-react';
import { ProductCategory, Product, CartItem, StaffUser, SystemSettings } from '../types';
import { formatKSh, DEFAULT_PRODUCT_THUMB } from '../utils/formatters';
import { STORE_CONTACT, CATEGORIES_METADATA } from '../data/catalog';

interface HeaderProps {
  systemSettings?: SystemSettings;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: ProductCategory;
  onCategorySelect: (cat: ProductCategory) => void;
  cartItems: CartItem[];
  wishlistIds: string[];
  compareCount?: number;
  onOpenCompare?: () => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenOrderTracking: () => void;
  onOpenServicesModal: () => void;
  onOpenWordPressCMS?: () => void;
  onOpenMpesaApi?: () => void;
  onOpenAdminSettings?: () => void;
  onOpenUploadProducts?: () => void;
  onOpenAddProduct?: () => void;
  onOpenPlugins?: () => void;
  activeThemeName?: string;
  topNoticeText?: string;
  topNoticeEnabled?: boolean;
  onOpenCheckout?: () => void;
  products: Product[];
  onSelectProduct: (p: Product) => void;
  staffUser?: StaffUser | null;
  onOpenStaffLogin: () => void;
  onLogoutStaff?: () => void;
  loyaltyPointsBalance?: number;
  onOpenLoyaltyModal?: () => void;
  siteUrl?: string;
  onOpenVendorPortal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  systemSettings,
  searchQuery = '',
  onSearchChange,
  selectedCategory,
  onCategorySelect,
  cartItems = [],
  wishlistIds = [],
  compareCount = 0,
  onOpenCompare,
  onOpenCart,
  onOpenWishlist,
  onOpenOrderTracking,
  onOpenServicesModal,
  onOpenWordPressCMS,
  onOpenMpesaApi,
  onOpenAdminSettings,
  onOpenUploadProducts,
  onOpenAddProduct,
  onOpenPlugins,
  siteUrl = 'https://rohal.co.ke',
  activeThemeName = 'Jumia Kenya Marketplace Theme',
  topNoticeText,
  topNoticeEnabled = true,
  onOpenCheckout,
  products = [],
  onSelectProduct,
  staffUser = null,
  onOpenStaffLogin,
  onLogoutStaff,
  loyaltyPointsBalance = 0,
  onOpenLoyaltyModal,
  onOpenVendorPortal,
}) => {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [helpDropdownOpen, setHelpDropdownOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);

  const getCategoryIcon = (id: string, isSelected: boolean) => {
    const iconClass = `w-4 h-4 ${isSelected ? 'text-[#0052cc]' : 'text-slate-600'}`;
    switch (id) {
      case 'Laptops & Computers':
        return <Laptop className={iconClass} />;
      case 'Smartphones & Tablets':
        return <Smartphone className={iconClass} />;
      case 'POS Systems & Retail':
        return <Store className={iconClass} />;
      case 'Computer Accessories':
        return <HardDrive className={iconClass} />;
      case 'Networking & CCTV':
        return <ShieldCheck className={iconClass} />;
      case 'Power & UPS':
        return <Zap className={iconClass} />;
      case 'Audio & Appliances':
        return <Tv className={iconClass} />;
      default:
        return <Layers className={iconClass} />;
    }
  };

  const safeCartItems = Array.isArray(cartItems) ? cartItems : [];
  const safeWishlistIds = Array.isArray(wishlistIds) ? wishlistIds : [];
  const safeProducts = Array.isArray(products) ? products : [];
  const safeQuery = typeof searchQuery === 'string' ? searchQuery : '';

  const cartTotalCount = safeCartItems.reduce((acc, item) => acc + (item?.quantity || 1), 0);
  const cartSubtotal = safeCartItems.reduce((acc, item) => acc + (item?.product?.price || 0) * (item?.quantity || 1), 0);

  // Specific lookup for product SKUs (Stock Keeping Units) and general fields
  const trimmedQuery = safeQuery.trim().toLowerCase();
  const cleanQuery = trimmedQuery.replace(/[^a-z0-9]/gi, '');

  const searchResultsWithScores = useMemo(() => {
    if (trimmedQuery.length < 2) return [];

    const scored = safeProducts.map((product) => {
      if (!product) return { product, score: 0, isExactSku: false, isSkuMatch: false };

      const sku = (product.sku || '').toLowerCase().trim();
      const cleanSku = sku.replace(/[^a-z0-9]/gi, '');
      const name = (product.name || '').toLowerCase();
      const brand = (product.brand || '').toLowerCase();
      const category = (product.category || '').toLowerCase();
      const subcategory = (product.subcategory || '').toLowerCase();
      const tags = (product.tags || []).map((t) => t.toLowerCase());
      const description = (product.description || '').toLowerCase();
      const processor = (product.specs?.processor || '').toLowerCase();
      const ram = (product.specs?.ram || '').toLowerCase();
      const storage = (product.specs?.storage || '').toLowerCase();

      let score = 0;
      let isExactSku = false;
      let isSkuMatch = false;

      // 1. Exact SKU match (highest priority lookup for precise identification)
      if (sku && (sku === trimmedQuery || (cleanQuery.length >= 2 && cleanSku === cleanQuery))) {
        score += 2500;
        isExactSku = true;
        isSkuMatch = true;
      }
      // 2. SKU starts with query
      else if (sku && (sku.startsWith(trimmedQuery) || (cleanQuery.length >= 2 && cleanSku.startsWith(cleanQuery)))) {
        score += 1000;
        isSkuMatch = true;
      }
      // 3. SKU contains query / partial code match
      else if (sku && (sku.includes(trimmedQuery) || (cleanQuery.length >= 2 && cleanSku.includes(cleanQuery)))) {
        score += 500;
        isSkuMatch = true;
      }

      // 4. Brand starts with or matches (e.g. "hp", "de" for Dell, "le" for Lenovo, "ep" for Epson)
      if (brand === trimmedQuery) {
        score += 600;
      } else if (brand.startsWith(trimmedQuery)) {
        score += 450;
      } else if (brand.includes(trimmedQuery)) {
        score += 200;
      }

      // 5. Name starts with or matches
      if (name === trimmedQuery) {
        score += 500;
      } else if (name.startsWith(trimmedQuery)) {
        score += 350;
      } else if (name.includes(trimmedQuery)) {
        score += 250;
      }

      // 6. Name contains word starting with query (e.g. "EliteBook", "Latitude")
      const words = name.split(/\s+/);
      if (words.some((w) => w.startsWith(trimmedQuery))) {
        score += 180;
      }

      // 7. Category / Subcategory
      if (category.startsWith(trimmedQuery) || subcategory.startsWith(trimmedQuery)) {
        score += 150;
      } else if (category.includes(trimmedQuery) || subcategory.includes(trimmedQuery)) {
        score += 90;
      }

      // 8. Specs (Processor, RAM, Storage e.g. "i5", "i7", "ssd", "ram", "16gb")
      if (processor.includes(trimmedQuery) || ram.includes(trimmedQuery) || storage.includes(trimmedQuery)) {
        score += 120;
      }

      // 9. Tags
      if (tags.some((t) => t === trimmedQuery || t.startsWith(trimmedQuery))) {
        score += 100;
      } else if (tags.some((t) => t.includes(trimmedQuery))) {
        score += 50;
      }

      // 10. Description
      if (description.includes(trimmedQuery)) {
        score += 30;
      }

      return { product, score, isExactSku, isSkuMatch };
    });

    return scored
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);
  }, [safeProducts, trimmedQuery, cleanQuery]);

  const searchSuggestions = searchResultsWithScores.slice(0, 8);
  const exactSkuItem = searchResultsWithScores.find((r) => r.isExactSku);

  const handleSearchSubmit = (forceQuery?: string) => {
    const q = (typeof forceQuery === 'string' ? forceQuery : safeQuery).trim();
    if (exactSkuItem && !forceQuery) {
      onSelectProduct(exactSkuItem.product);
      setIsSearchFocused(false);
      return;
    }
    if (q) {
      onSearchChange(q);
      setIsSearchFocused(false);
      // Smoothly scroll down to the product catalog grid so user immediately sees the results
      const el = document.getElementById('main-catalog-grid');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    // If empty query, focus the input so user can type
    const input = document.getElementById('global-search-input');
    if (input) {
      input.focus();
      setIsSearchFocused(true);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearchSubmit();
    }
  };

  // Close dropdowns on outside click and escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target as Node)) {
        setCategoryMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsSearchFocused(false);
        setCategoryMenuOpen(false);
        setAccountDropdownOpen(false);
        setHelpDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <header id="main-header" className="sticky top-0 z-40 w-full bg-white shadow-sm">
      {/* Top Banner (Jumia style micro-bar) */}
      <div className="bg-[#1e293b] text-gray-200 text-xs py-1.5 px-4 border-b border-gray-700">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            {topNoticeEnabled &&
            topNoticeText &&
            !topNoticeText.includes('Free Pickup at Rohal Store Eldoret') &&
            !topNoticeText.includes('Tarita Centre') ? (
              <span className="flex items-center gap-1.5 text-amber-300 font-medium truncate max-w-md">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span className="truncate">{topNoticeText}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-amber-400 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Rohal Flash Tech Deals: Quality Hardware &amp; Countrywide Express Delivery</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {onOpenLoyaltyModal && (
              <button
                type="button"
                onClick={onOpenLoyaltyModal}
                className="flex items-center gap-1.5 text-amber-300 hover:text-amber-200 text-xs font-semibold cursor-pointer bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 px-2 py-0.5 rounded-full transition-colors"
                title="Rohal Loyalty Rewards: Earn 1 point per KSh 100 spent"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Rewards: <strong className="text-white font-mono">{loyaltyPointsBalance} pts</strong></span>
              </button>
            )}

            {staffUser ? (
              <div className="flex items-center gap-2">
                <span className="bg-amber-500/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-amber-400" />
                  <span>Staff: {(staffUser?.name || 'Staff').split(' ')[0]}</span>
                </span>
                {onLogoutStaff && (
                  <button
                    type="button"
                    onClick={onLogoutStaff}
                    className="bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-extrabold px-2 py-0.5 rounded cursor-pointer flex items-center gap-1 shadow-xs transition-colors"
                    title="Log Out of Staff Console"
                  >
                    <LogOut className="w-2.5 h-2.5" />
                    <span>Log Out</span>
                  </button>
                )}
              </div>
            ) : null}

            <a
              href={`tel:${(systemSettings?.phone1 || STORE_CONTACT.phone1).replace(/\s+/g, '')}`}
              className="flex items-center gap-1 hover:text-amber-400 transition-colors"
            >
              <PhoneCall className="w-3 h-3 text-amber-400" />
              <span className="font-semibold text-white hidden sm:inline">Call: {systemSettings?.phone1 || STORE_CONTACT.phone1}</span>
            </a>
            <span className="text-gray-600">|</span>
            <button
              id="header-b2b-btn"
              onClick={onOpenServicesModal}
              className="hover:text-amber-400 transition-colors font-medium text-amber-300"
            >
              POS & ICT
            </button>
            <span className="hidden sm:inline text-gray-600">|</span>
            <button
              id="header-track-order-btn"
              onClick={onOpenOrderTracking}
              className="hidden sm:flex items-center gap-1 hover:text-white transition-colors"
            >
              <Package className="w-3 h-3 text-sky-400" />
              <span>Track Order</span>
            </button>
            {onOpenVendorPortal && (
              <>
                <span className="hidden sm:inline text-gray-600">|</span>
                <button
                  id="header-vendor-portal-btn"
                  onClick={onOpenVendorPortal}
                  className="flex items-center gap-1.5 text-amber-300 hover:text-white transition-colors font-bold text-xs bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded cursor-pointer border border-amber-400/20"
                  title="Sell on Rohal Online Multi-Vendor Marketplace"
                >
                  <Store className="w-3.5 h-3.5 text-amber-400" />
                  <span>Sell on Rohal</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div
        className="max-w-7xl mx-auto px-4 py-3 sm:py-3.5"
        style={systemSettings?.headerBgColor ? { backgroundColor: systemSettings.headerBgColor } : undefined}
      >
        <div className="flex items-center justify-between gap-3 md:gap-6">
          {/* Logo */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                onCategorySelect('All');
                onSearchChange('');
              }}
              className="flex items-center gap-2 group"
              id="header-brand-logo"
            >
              {!logoError ? (
                <img
                  src={systemSettings?.logoUrl || './rohal-logo.jpg'}
                  alt={systemSettings?.storeName || 'Rohal Online Solution Technologies'}
                  className="h-10 sm:h-12 w-auto max-w-[210px] object-contain transition-transform group-hover:scale-[1.02]"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 relative flex-shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 100 100" className="w-10 h-10" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="28" cy="38" r="4.5" fill="#e61e2b" />
                      <circle cx="36" cy="30" r="6" fill="#e61e2b" />
                      <circle cx="45" cy="42" r="8" fill="#e61e2b" />
                      <circle cx="30" cy="50" r="3.5" fill="#e61e2b" />
                      <path d="M15 48 H72 L62 76 H25 Z" fill="#0052cc" />
                      <path d="M72 48 L80 32 H92" stroke="#0052cc" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M25 76 H70" stroke="#0052cc" strokeWidth="6" strokeLinecap="round" />
                      <circle cx="30" cy="85" r="5" stroke="#0052cc" strokeWidth="4" fill="white" />
                      <circle cx="65" cy="85" r="5" stroke="#0052cc" strokeWidth="4" fill="white" />
                    </svg>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xl sm:text-2xl font-black tracking-tight text-[#0052cc] leading-none">
                      ROHAL
                    </span>
                    <span className="text-[10px] font-black tracking-widest text-[#e61e2b] leading-tight uppercase">
                      ONLINE SOLUTION
                    </span>
                    <span className="text-[9px] font-extrabold tracking-widest text-slate-800 leading-tight uppercase">
                      TECHNOLOGIES
                    </span>
                  </div>
                </div>
              )}
            </a>
          </div>

          {/* Search Bar (Prominent search with live suggestions and SKU lookup) */}
          <div ref={searchContainerRef} className="relative flex-1 max-w-3xl lg:max-w-4xl xl:max-w-5xl">
            <div className="flex items-stretch w-full h-11 sm:h-12 rounded-lg border-2 border-[#0052cc] bg-white overflow-hidden shadow-xs focus-within:ring-2 focus-within:ring-blue-300 focus-within:border-[#0747a6] transition-all">
              <div className="relative flex-1 flex items-center min-w-0">
                <Search className="w-5 h-5 text-gray-400 ml-3.5 flex-shrink-0" />
                <input
                  id="global-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  onFocus={() => setIsSearchFocused(true)}
                  placeholder="Search laptops, POS, phones, SKUs (type 2-3 letters)..."
                  className="w-full px-3.5 py-2 text-sm sm:text-base text-slate-800 placeholder-gray-400 focus:outline-none bg-transparent"
                  autoComplete="off"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      const input = document.getElementById('global-search-input');
                      if (input) input.focus();
                    }}
                    className="p-1.5 mr-2 text-gray-400 hover:text-gray-600 cursor-pointer rounded-full hover:bg-gray-100 transition-colors"
                    title="Clear search query"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                id="search-submit-btn"
                type="button"
                onClick={() => handleSearchSubmit()}
                className="bg-[#0052cc] hover:bg-[#0747a6] active:bg-[#003d99] text-white min-w-[70px] sm:min-w-[85px] md:min-w-[95px] h-full px-3 sm:px-4 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 flex-shrink-0 cursor-pointer shadow-xs select-none"
                title="Search Rohal Catalog"
              >
                <Search className="w-3.5 h-3.5 stroke-[2.5] flex-shrink-0" />
                <span className="tracking-wide">SEARCH</span>
              </button>
            </div>

            {/* Live Autocomplete Dropdown with Instant 2-3 Letter Search Results & Specific SKU Lookup Support */}
            {isSearchFocused && safeQuery.trim().length >= 2 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border-2 border-blue-500/80 z-50 overflow-hidden animate-in fade-in duration-150">
                <div className="p-2.5 text-xs font-bold bg-slate-50 border-b border-gray-200 flex justify-between items-center">
                  <span className="flex items-center gap-1.5 text-slate-800 font-extrabold">
                    <Barcode className="w-4 h-4 text-[#0052cc]" />
                    <span>Instant Results for "{searchQuery}"</span>
                  </span>
                  <span className="text-[11px] font-mono bg-blue-100 text-blue-900 px-2.5 py-0.5 rounded-full font-bold">
                    {searchResultsWithScores.length} found
                  </span>
                </div>

                {/* Instant Exact SKU Match Alert Banner */}
                {exactSkuItem && (
                  <div
                    onClick={() => {
                      onSelectProduct(exactSkuItem.product);
                      setIsSearchFocused(false);
                    }}
                    className="bg-slate-900 text-white px-3.5 py-2.5 text-xs flex items-center justify-between border-b border-slate-800 cursor-pointer hover:bg-slate-850 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded bg-[#0052cc] flex items-center justify-center text-white font-black flex-shrink-0">
                        <Barcode className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-white">
                          <span>Exact SKU Matched:</span>
                          <span className="font-mono bg-slate-800 text-blue-300 px-1.5 py-0.2 rounded border border-slate-700">
                            {exactSkuItem.product.sku}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400">
                          Instant hardware identification code match. Press Enter or click to view item.
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950/70 border border-emerald-700/60 px-2 py-0.5 rounded flex-shrink-0">
                      Exact SKU Found
                    </span>
                  </div>
                )}

                {searchSuggestions.length > 0 ? (
                  <>
                    <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                      {searchSuggestions.filter((item) => item && item.product).map(({ product, isExactSku, isSkuMatch }) => (
                        <div
                          key={product.id}
                          onClick={() => {
                            onSelectProduct(product);
                            setIsSearchFocused(false);
                          }}
                          className={`p-2.5 hover:bg-blue-50/60 cursor-pointer flex items-center gap-3 transition-colors ${
                            isExactSku ? 'bg-blue-50/50' : isSkuMatch ? 'bg-slate-50/60' : ''
                          }`}
                        >
                          <img
                            src={product.images?.[0] || DEFAULT_PRODUCT_THUMB}
                            alt={product.name || 'Product'}
                            className="w-12 h-12 object-cover rounded border border-gray-200 flex-shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">{product.name || 'Product'}</p>

                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span className="text-xs font-extrabold text-[#0052cc] tabular-nums">
                                {formatKSh(product.price)}
                              </span>
                              {product.originalPrice && (
                                <span className="text-[11px] text-gray-400 line-through">
                                  {formatKSh(product.originalPrice)}
                                </span>
                              )}

                              {/* Product SKU Pill */}
                              {product.sku && (
                                <span
                                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded flex items-center gap-1 ${
                                    isSkuMatch
                                      ? 'bg-slate-900 text-blue-300 font-bold border border-slate-700 ring-1 ring-blue-400/40'
                                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                                  }`}
                                  title={`Stock Keeping Unit (SKU): ${product.sku}`}
                                >
                                  <Barcode className="w-3 h-3 flex-shrink-0 text-[#0052cc]" />
                                  <span>SKU: {product.sku}</span>
                                </span>
                              )}

                              {/* Real-time stock status */}
                              {typeof product.stockUnits === 'number' && (
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                                    product.stockUnits > 0 ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
                                  }`}
                                >
                                  {product.stockUnits > 0 ? `${product.stockUnits} in stock` : 'Out of stock'}
                                </span>
                              )}

                              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                                {product.condition}
                              </span>
                            </div>
                          </div>

                          <div className="flex-shrink-0 text-slate-400 hover:text-[#0052cc]">
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="p-2.5 bg-gradient-to-r from-gray-50 to-blue-50/50 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-gray-500">
                        Showing top <strong className="text-slate-800">{Math.min(searchSuggestions.length, 8)}</strong> of{' '}
                        <strong className="text-[#0052cc]">{searchResultsWithScores.length}</strong> matching products
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSearchSubmit()}
                        className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-3.5 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      >
                        <span>View All {searchResultsWithScores.length} Results in Store</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-5 text-center text-xs text-gray-500 space-y-1">
                    <p className="font-bold text-slate-800 text-sm">No products found for "{searchQuery}"</p>
                    <p className="text-[11px] text-gray-400">
                      Try searching with 2 or 3 letters like <span className="font-semibold text-slate-700">HP</span>, <span className="font-semibold text-slate-700">Dell</span>, <span className="font-semibold text-slate-700">POS</span>, <span className="font-semibold text-slate-700">Core</span>, <span className="font-semibold text-slate-700">Ram</span>, or SKU code.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* User Nav Actions (Account, Help, Wishlist, Cart) */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Direct Staff Log Out Button in Main Navigation (Always visible when logged in) */}
            {staffUser && onLogoutStaff && (
              <button
                type="button"
                id="header-nav-logout-btn"
                onClick={onLogoutStaff}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black transition-all cursor-pointer shadow-xs whitespace-nowrap"
                title="Log Out Staff Account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Log Out</span>
              </button>
            )}

            {/* Account Menu */}
            <div className="relative">
              <button
                id="header-account-btn"
                onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:bg-gray-100 transition-colors text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <User className="w-5 h-5 text-slate-700" />
                <span className="hidden lg:inline">Account</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-500 hidden sm:inline" />
              </button>

              {accountDropdownOpen && (
                <>
                  {/* Backdrop to close dropdown on click outside */}
                  <div
                    className="fixed inset-0 z-40 bg-transparent"
                    onClick={() => setAccountDropdownOpen(false)}
                  />

                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-50 animate-in fade-in duration-150 max-h-[82vh] overflow-y-auto">
                    {staffUser ? (
                      <div className="px-3.5 py-2.5 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs truncate">
                            <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="truncate">{staffUser?.name || 'Staff Member'}</span>
                          </div>
                          <p className="text-[10px] text-gray-300 mt-0.5 truncate">{staffUser?.roleTitle || 'Authorized'}</p>
                        </div>
                        {onLogoutStaff && (
                          <button
                            type="button"
                            id="header-dropdown-logout-top-btn"
                            onClick={() => {
                              onLogoutStaff();
                              setAccountDropdownOpen(false);
                            }}
                            className="bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 rounded-md text-[11px] font-black flex items-center gap-1 shadow-sm transition-colors cursor-pointer flex-shrink-0"
                            title="Log Out & Exit Staff Mode"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>Log Out</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-xs text-gray-500">Welcome to Rohal Online</p>
                        <p className="text-xs font-semibold text-slate-800 mt-0.5">Customer Portal</p>
                      </div>
                    )}

                  {onOpenLoyaltyModal && (
                    <button
                      onClick={() => {
                        onOpenLoyaltyModal();
                        setAccountDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-amber-50 hover:text-amber-800 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span className="font-semibold">Loyalty Rewards</span>
                      </div>
                      <span className="bg-amber-100 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-300 font-mono">
                        {loyaltyPointsBalance} pts
                      </span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      onOpenOrderTracking();
                      setAccountDropdownOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-amber-50 hover:text-amber-700 flex items-center gap-2"
                  >
                    <Package className="w-4 h-4 text-amber-500" />
                    <span>My Orders &amp; Tracking</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenWishlist();
                      setAccountDropdownOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-amber-50 hover:text-amber-700 flex items-center gap-2"
                  >
                    <Heart className="w-4 h-4 text-rose-500" />
                    <span>Saved Items ({safeWishlistIds.length})</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenServicesModal();
                      setAccountDropdownOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-amber-50 hover:text-amber-700 flex items-center gap-2"
                  >
                    <Layers className="w-4 h-4 text-blue-500" />
                    <span>POS / IT Consultancy Inquiry</span>
                  </button>

                  {onOpenVendorPortal && (
                    <button
                      onClick={() => {
                        onOpenVendorPortal();
                        setAccountDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-amber-700 hover:bg-amber-50 hover:text-amber-800 flex items-center gap-2 font-bold border-t border-gray-100"
                    >
                      <Store className="w-4 h-4 text-amber-500" />
                      <span>Sell on Rohal (Vendor Portal)</span>
                    </button>
                  )}

                  {/* Administrative Options (ONLY visible when authenticated as staff) */}
                  {staffUser && (
                    <>
                      <div className="px-3 pt-2 pb-1 border-t border-gray-100">
                        <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-600">
                          Store Administration
                        </span>
                      </div>

                      {onOpenAdminSettings && (
                        <button
                          onClick={() => {
                            onOpenAdminSettings();
                            setAccountDropdownOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-slate-800 hover:bg-amber-50 hover:text-amber-800 flex items-center gap-2 font-bold"
                        >
                          <Sliders className="w-4 h-4 text-amber-500" />
                          <span>Store &amp; System Settings</span>
                        </button>
                      )}

                      {onOpenUploadProducts && (
                        <button
                          onClick={() => {
                            onOpenUploadProducts();
                            setAccountDropdownOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-emerald-800 hover:bg-emerald-50 flex items-center gap-2 font-bold"
                        >
                          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                          <span>Upload Products (Bulk CSV)</span>
                        </button>
                      )}

                      {onOpenAddProduct && (
                        <button
                          onClick={() => {
                            onOpenAddProduct();
                            setAccountDropdownOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-blue-800 hover:bg-blue-50 flex items-center gap-2 font-bold"
                        >
                          <PlusCircle className="w-4 h-4 text-blue-600" />
                          <span>+ Add New Product</span>
                        </button>
                      )}

                      {onOpenPlugins && (
                        <button
                          onClick={() => {
                            onOpenPlugins();
                            setAccountDropdownOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-sky-800 hover:bg-sky-50 flex items-center justify-between font-bold cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Puzzle className="w-4 h-4 text-sky-600" />
                            <span>WordPress Plugins Hub</span>
                          </div>
                          <span className="text-[10px] bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded font-mono">Hub</span>
                        </button>
                      )}
                    </>
                  )}

                  {staffUser && onOpenWordPressCMS && (
                    <button
                      onClick={() => {
                        onOpenWordPressCMS();
                        setAccountDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-indigo-700 hover:bg-indigo-50 flex items-center justify-between font-bold cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Palette className="w-4 h-4 text-indigo-600" />
                        <span>WordPress CMS &amp; Themes</span>
                      </div>
                      <span className="text-[10px] bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded font-mono">CMS</span>
                    </button>
                  )}

                  {staffUser && onOpenMpesaApi && (
                    <button
                      onClick={() => {
                        onOpenMpesaApi();
                        setAccountDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 font-medium cursor-pointer"
                    >
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                      <span>Safaricom M-Pesa API Dials</span>
                    </button>
                  )}

                  {/* Direct WordPress wp-admin link */}
                  <a
                    href={`${siteUrl.replace(/\/+$/, '')}/wp-admin`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setAccountDropdownOpen(false)}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center justify-between font-medium cursor-pointer border-t border-gray-100"
                    title="Open WordPress Admin Dashboard (/wp-admin)"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-blue-600 text-white font-black text-[9px] flex items-center justify-center flex-shrink-0">
                        W
                      </div>
                      <span>WordPress Admin</span>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono flex items-center gap-1">
                      /wp-admin
                      <ExternalLink className="w-3 h-3 text-gray-400" />
                    </span>
                  </a>

                  {/* Staff Portal / Sign Out button */}
                  {staffUser ? (
                    <div className="p-2 border-t border-gray-100 bg-rose-50/70 sticky bottom-0 z-10 shadow-xs">
                      <button
                        type="button"
                        id="header-dropdown-logout-bottom-btn"
                        onClick={() => {
                          if (onLogoutStaff) onLogoutStaff();
                          setAccountDropdownOpen(false);
                        }}
                        className="w-full text-center px-4 py-2 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-lg flex items-center justify-center gap-2 font-black cursor-pointer shadow-xs transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Log Out &amp; Lock Console</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        onOpenStaffLogin();
                        setAccountDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-slate-800 hover:bg-amber-50 hover:text-amber-900 flex items-center justify-between border-t border-gray-100 font-bold cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        <span>WordPress &amp; Staff Login</span>
                      </div>
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-mono">Sign In</span>
                    </button>
                  )}
                </div>
              </>
            )}
            </div>

            {/* Help Menu */}
            <div className="relative hidden md:block">
              <button
                id="header-help-btn"
                onClick={() => setHelpDropdownOpen(!helpDropdownOpen)}
                onBlur={() => setTimeout(() => setHelpDropdownOpen(false), 200)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:bg-gray-100 transition-colors text-slate-700 text-xs sm:text-sm font-semibold"
              >
                <HelpCircle className="w-5 h-5 text-slate-700" />
                <span>Help</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
              </button>

              {helpDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                  <div className="px-4 py-2 text-xs font-bold text-gray-500 border-b border-gray-100 uppercase">
                    Customer Support
                  </div>
                  <a
                    href={`tel:${STORE_CONTACT.phone1.replace(/\s+/g, '')}`}
                    className="px-4 py-1.5 text-xs text-slate-700 hover:bg-blue-50 hover:text-[#0052cc] flex items-center justify-between group transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <PhoneCall className="w-3.5 h-3.5 text-[#0052cc]" />
                      <span>{STORE_CONTACT.phone1}</span>
                    </span>
                    <span className="text-[10px] text-gray-400 group-hover:text-[#0052cc] font-semibold">Primary</span>
                  </a>
                  <a
                    href={`tel:${STORE_CONTACT.phone2.replace(/\s+/g, '')}`}
                    className="px-4 py-1.5 text-xs text-slate-700 hover:bg-blue-50 hover:text-[#0052cc] flex items-center justify-between group transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <PhoneCall className="w-3.5 h-3.5 text-[#0052cc]" />
                      <span>{STORE_CONTACT.phone2}</span>
                    </span>
                    <span className="text-[10px] text-gray-400 group-hover:text-[#0052cc] font-semibold">Support</span>
                  </a>
                  {STORE_CONTACT.phone3 && (
                    <a
                      href={`tel:${STORE_CONTACT.phone3.replace(/\s+/g, '')}`}
                      className="px-4 py-1.5 text-xs text-slate-700 hover:bg-blue-50 hover:text-[#0052cc] flex items-center justify-between group transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <PhoneCall className="w-3.5 h-3.5 text-[#0052cc]" />
                        <span>{STORE_CONTACT.phone3}</span>
                      </span>
                      <span className="text-[10px] text-gray-400 group-hover:text-[#0052cc] font-semibold">Uganda</span>
                    </a>
                  )}
                  <a
                    href={STORE_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 text-xs text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 font-medium border-t border-gray-100"
                  >
                    <ExternalLink className="w-4 h-4 text-emerald-500" />
                    <span>Chat on WhatsApp</span>
                  </a>
                  <div className="px-4 py-2 text-[11px] text-gray-500 border-t border-gray-100">
                    <p className="font-semibold text-slate-700">Store Hours:</p>
                    <p>{STORE_CONTACT.hours}</p>
                    <p className="mt-1 text-slate-600">{STORE_CONTACT.address}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Compare Button */}
            {onOpenCompare && (
              <button
                id="header-compare-btn"
                onClick={onOpenCompare}
                className={`relative p-2 rounded transition-colors ${
                  compareCount > 0
                    ? 'bg-amber-100 text-slate-900 font-bold'
                    : 'hover:bg-gray-100 text-slate-700'
                }`}
                title="Product Specifications Comparison (up to 3)"
              >
                <Scale className="w-5 h-5" />
                {compareCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 font-black text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                    {compareCount}
                  </span>
                )}
              </button>
            )}

            {/* Wishlist Button */}
            <button
              id="header-wishlist-btn"
              onClick={onOpenWishlist}
              className="relative p-2 rounded hover:bg-gray-100 text-slate-700 transition-colors"
              title="Saved Items"
            >
              <Heart className="w-5 h-5" />
              {safeWishlistIds.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {safeWishlistIds.length}
                </span>
              )}
            </button>

            {/* Cart Button (with red item counter badge) */}
            <button
              id="header-cart-btn"
              onClick={onOpenCart}
              className="flex items-center gap-2 bg-[#0052cc] hover:bg-[#0747a6] text-white px-3 sm:px-4 py-2 rounded-lg font-bold text-xs sm:text-sm shadow-sm transition-all"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-white" />
                {cartTotalCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#e61e2b] text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-white shadow-xs">
                    {cartTotalCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline">Cart</span>
              {cartTotalCount > 0 && (
                <span className="hidden lg:inline text-xs font-semibold bg-white/20 px-1.5 py-0.5 rounded">
                  {formatKSh(cartSubtotal)}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-header Navigation Bar */}
      <div className="bg-slate-900 text-white text-xs font-semibold border-t border-slate-800 relative z-30">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5 py-2">
            {/* All Categories Dropdown Trigger & Menu */}
            <div ref={categoryDropdownRef} className="relative flex-shrink-0">
              <button
                id="nav-all-categories-btn"
                type="button"
                onClick={() => setCategoryMenuOpen((prev) => !prev)}
                className={`px-3.5 py-1.5 rounded transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer select-none font-bold ${
                  categoryMenuOpen || selectedCategory === 'All'
                    ? 'bg-[#0052cc] text-white shadow-xs'
                    : 'bg-slate-800 text-gray-200 hover:bg-slate-700'
                }`}
                aria-expanded={categoryMenuOpen}
                aria-haspopup="true"
                title="Browse All Product Categories"
              >
                <Layers className="w-3.5 h-3.5 text-blue-200" />
                <span>All Categories</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    categoryMenuOpen ? 'rotate-180 text-white' : 'text-gray-300'
                  }`}
                />
              </button>

              {/* Dropdown Menu for Different Categories */}
              {categoryMenuOpen && (
                <div
                  id="nav-all-categories-dropdown"
                  className="absolute top-full left-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-slate-800 overflow-hidden"
                >
                  {/* Dropdown Header */}
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block">
                        Departments &amp; Categories
                      </span>
                      <span className="text-[10px] text-gray-500">
                        Select a department to filter products
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onCategorySelect('All');
                        onSearchChange('');
                        setCategoryMenuOpen(false);
                      }}
                      className="text-[10px] text-blue-700 hover:text-blue-800 font-bold bg-blue-100 hover:bg-blue-200 px-2 py-0.5 rounded transition-colors"
                    >
                      View All
                    </button>
                  </div>

                  {/* All Inventory Item */}
                  <button
                    type="button"
                    onClick={() => {
                      onCategorySelect('All');
                      onSearchChange('');
                      setCategoryMenuOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 flex items-center justify-between transition-colors border-b border-gray-100 ${
                      selectedCategory === 'All'
                        ? 'bg-blue-50/90 text-blue-900 font-bold border-l-4 border-[#0052cc]'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center text-[#0052cc] flex-shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold">All Tech Products</span>
                          <span className="text-[9px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                            Entire Catalog
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500">
                          Browse all computing, phones, retail POS &amp; accessories
                        </p>
                      </div>
                    </div>
                    {selectedCategory === 'All' ? (
                      <Check className="w-4 h-4 text-[#0052cc] flex-shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                    )}
                  </button>

                  {/* Categories List */}
                  <div className="max-h-[60vh] overflow-y-auto divide-y divide-gray-50 py-1">
                    {CATEGORIES_METADATA.map((cat) => {
                      const isSelected = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            onCategorySelect(cat.id as ProductCategory);
                            onSearchChange('');
                            setCategoryMenuOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 flex items-start justify-between transition-colors group ${
                            isSelected
                              ? 'bg-blue-50/90 text-blue-900 font-bold border-l-4 border-[#0052cc]'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 pr-2">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                                isSelected ? 'bg-blue-100 text-[#0052cc]' : 'bg-slate-100 text-slate-600 group-hover:bg-blue-50 group-hover:text-[#0052cc]'
                              }`}
                            >
                              {getCategoryIcon(cat.id, isSelected)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-800 group-hover:text-[#0052cc] truncate">
                                  {cat.label}
                                </span>
                                {cat.id === 'POS Systems & Retail' && (
                                  <span className="text-[9px] bg-[#e61e2b] text-white font-extrabold px-1 rounded">
                                    HOT
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-gray-500 truncate mt-0.5">
                                {cat.description}
                              </p>
                              {cat.subcategories && cat.subcategories.length > 0 && (
                                <div className="flex items-center gap-1 mt-1 flex-wrap">
                                  {cat.subcategories.slice(0, 3).map((sub) => (
                                    <span
                                      key={sub}
                                      className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded"
                                    >
                                      {sub}
                                    </span>
                                  ))}
                                  {cat.subcategories.length > 3 && (
                                    <span className="text-[9px] text-gray-400">
                                      +{cat.subcategories.length - 3}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 flex-shrink-0 pt-1">
                            <span className="text-[10px] text-gray-400 font-normal">
                              ({cat.itemCount})
                            </span>
                            {isSelected ? (
                              <Check className="w-4 h-4 text-[#0052cc]" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#0052cc] group-hover:translate-x-0.5 transition-transform" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dropdown Footer CTA */}
                  <div className="px-4 py-2.5 bg-slate-50 border-t border-gray-100 flex items-center justify-between text-[11px]">
                    <span className="text-gray-500">Need customized hardware?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenServicesModal();
                        setCategoryMenuOpen(false);
                      }}
                      className="text-[#0052cc] hover:text-[#0747a6] font-bold hover:underline"
                    >
                      Request POS/IT Consultation &rarr;
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Categories Pills */}
            <div className="flex items-center gap-1 overflow-x-auto py-0.5 scrollbar-none pl-1">
              <button
                id="nav-laptops-btn"
                onClick={() => {
                  onCategorySelect('Laptops & Computers');
                  onSearchChange('');
                }}
                className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                  selectedCategory === 'Laptops & Computers'
                    ? 'bg-[#0052cc] text-white font-bold'
                    : 'hover:bg-slate-800 text-gray-200'
                }`}
              >
                Laptops &amp; Desktops
              </button>

              <button
                id="nav-phones-btn"
                onClick={() => {
                  onCategorySelect('Smartphones & Tablets');
                  onSearchChange('');
                }}
                className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                  selectedCategory === 'Smartphones & Tablets'
                    ? 'bg-[#0052cc] text-white font-bold'
                    : 'hover:bg-slate-800 text-gray-200'
                }`}
              >
                Smartphones &amp; Tablets
              </button>

              <button
                id="nav-pos-btn"
                onClick={() => {
                  onCategorySelect('POS Systems & Retail');
                  onSearchChange('');
                }}
                className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap flex items-center gap-1 ${
                  selectedCategory === 'POS Systems & Retail'
                    ? 'bg-[#0052cc] text-white font-bold'
                    : 'text-blue-300 hover:bg-slate-800'
                }`}
              >
                <span>POS Systems &amp; Software</span>
                <span className="text-[9px] bg-[#e61e2b] text-white font-extrabold px-1 rounded">HOT</span>
              </button>

              <button
                id="nav-accessories-btn"
                onClick={() => {
                  onCategorySelect('Computer Accessories');
                  onSearchChange('');
                }}
                className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                  selectedCategory === 'Computer Accessories'
                    ? 'bg-[#0052cc] text-white font-bold'
                    : 'hover:bg-slate-800 text-gray-200'
                }`}
              >
                Monitors &amp; Storage
              </button>

              <button
                id="nav-cctv-btn"
                onClick={() => {
                  onCategorySelect('Networking & CCTV');
                  onSearchChange('');
                }}
                className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                  selectedCategory === 'Networking & CCTV'
                    ? 'bg-[#0052cc] text-white font-bold'
                    : 'hover:bg-slate-800 text-gray-200'
                }`}
              >
                Networking &amp; CCTV
              </button>

              <button
                id="nav-power-btn"
                onClick={() => {
                  onCategorySelect('Power & UPS');
                  onSearchChange('');
                }}
                className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                  selectedCategory === 'Power & UPS'
                    ? 'bg-[#0052cc] text-white font-bold'
                    : 'hover:bg-slate-800 text-gray-200'
                }`}
              >
                UPS &amp; Power
              </button>

              <button
                id="nav-appliances-btn"
                onClick={() => {
                  onCategorySelect('Audio & Appliances');
                  onSearchChange('');
                }}
                className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                  selectedCategory === 'Audio & Appliances'
                    ? 'bg-[#0052cc] text-white font-bold'
                    : 'hover:bg-slate-800 text-gray-200'
                }`}
              >
                TVs &amp; Appliances
              </button>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-4 text-gray-400 text-[11px] flex-shrink-0">
            <span className="flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-amber-400" />
              <span>Same-Day Eldoret Delivery</span>
            </span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>100% Genuine Tech</span>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
