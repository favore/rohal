import React, { useState } from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  Check,
  Search,
  Star,
  ChevronDown,
  ChevronUp,
  X,
  Truck,
  ShieldCheck,
  CheckSquare,
  Square,
} from 'lucide-react';
import { FilterState, ProductCategory } from '../types';
import { CATEGORIES_METADATA } from '../data/catalog';
import { formatKSh } from '../utils/formatters';

interface FilterSidebarProps {
  filterState: FilterState;
  onFilterChange: (updates: Partial<FilterState>) => void;
  onResetFilters: () => void;
  availableBrands: { name: string; count: number }[];
  priceBounds: { min: number; max: number };
  totalResults: number;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  expressBadgeLabel?: string;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filterState,
  onFilterChange,
  onResetFilters,
  availableBrands,
  priceBounds,
  totalResults,
  isOpenMobile,
  onCloseMobile,
  expressBadgeLabel,
}) => {
  const [brandSearch, setBrandSearch] = useState('');
  const [openSections, setOpenSections] = useState({
    category: true,
    price: true,
    brand: true,
    condition: true,
    specs: true,
    rating: true,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const safeAvailableBrands = Array.isArray(availableBrands) ? availableBrands : [];
  const filteredBrands = safeAvailableBrands.filter((b) =>
    b.name.toLowerCase().includes(brandSearch.toLowerCase())
  );

  const toggleBrand = (brandName: string) => {
    const current = Array.isArray(filterState.brands) ? filterState.brands : [];
    if (current.includes(brandName)) {
      onFilterChange({ brands: current.filter((b) => b !== brandName) });
    } else {
      onFilterChange({ brands: [...current, brandName] });
    }
  };

  const toggleCondition = (condition: string) => {
    const current = Array.isArray(filterState.conditions) ? filterState.conditions : [];
    if (current.includes(condition)) {
      onFilterChange({ conditions: current.filter((c) => c !== condition) });
    } else {
      onFilterChange({ conditions: [...current, condition] });
    }
  };

  const toggleRam = (ramOption: string) => {
    const current = Array.isArray(filterState.ram) ? filterState.ram : [];
    if (current.includes(ramOption)) {
      onFilterChange({ ram: current.filter((r) => r !== ramOption) });
    } else {
      onFilterChange({ ram: [...current, ramOption] });
    }
  };

  const activeFiltersCount =
    (filterState.category !== 'All' ? 1 : 0) +
    (filterState.subcategories?.length || 0) +
    (filterState.brands?.length || 0) +
    (filterState.conditions?.length || 0) +
    (filterState.ram?.length || 0) +
    (filterState.storage?.length || 0) +
    (filterState.minPrice > priceBounds.min || filterState.maxPrice < priceBounds.max ? 1 : 0) +
    (filterState.minRating > 0 ? 1 : 0) +
    (filterState.inStockOnly ? 1 : 0) +
    (filterState.expressOnly ? 1 : 0) +
    (filterState.onSaleOnly ? 1 : 0);

  const content = (
    <div className="space-y-4 text-xs">
      {/* Filter Header */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-slate-700" />
          <span className="font-extrabold text-slate-900 text-sm">Filters</span>
          {activeFiltersCount > 0 && (
            <span className="bg-[#e61e2b] text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
              {activeFiltersCount}
            </span>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <button
            onClick={onResetFilters}
            className="text-[11px] text-red-600 hover:text-red-700 font-bold flex items-center gap-1 hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Clear All</span>
          </button>
        )}
      </div>

      {/* Quick Toggles: Express, In Stock, Deals */}
      <div className="p-3 bg-blue-50/40 rounded-lg border border-blue-100/80 space-y-2">
        <label className="flex items-center justify-between cursor-pointer group">
          <span className="flex items-center gap-2 text-slate-800 font-semibold">
            <span className="bg-sky-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded">
              EXPRESS
            </span>
            <span>{expressBadgeLabel || 'Rohal Express'}</span>
          </span>
          <input
            type="checkbox"
            checked={filterState.expressOnly}
            onChange={(e) => onFilterChange({ expressOnly: e.target.checked })}
            className="w-4 h-4 accent-[#0052cc] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer group">
          <span className="flex items-center gap-2 text-slate-800 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>In Stock Units Only</span>
          </span>
          <input
            type="checkbox"
            checked={filterState.inStockOnly}
            onChange={(e) => onFilterChange({ inStockOnly: e.target.checked })}
            className="w-4 h-4 accent-[#0052cc] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer group">
          <span className="flex items-center gap-2 text-slate-800 font-semibold">
            <span className="text-[#e61e2b] font-black text-xs">%</span>
            <span>Discounted / Flash Deals</span>
          </span>
          <input
            type="checkbox"
            checked={filterState.onSaleOnly}
            onChange={(e) => onFilterChange({ onSaleOnly: e.target.checked })}
            className="w-4 h-4 accent-[#0052cc] rounded cursor-pointer"
          />
        </label>
      </div>

      {/* Categories & Subcategories */}
      <div className="border-b border-gray-100 pb-3">
        <button
          onClick={() => toggleSection('category')}
          className="w-full flex items-center justify-between py-1 text-slate-900 font-bold uppercase tracking-wider text-[11px]"
        >
          <span>Category</span>
          {openSections.category ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {openSections.category && (
          <div className="mt-2 space-y-1">
            <button
              onClick={() => onFilterChange({ category: 'All', subcategories: [] })}
              className={`w-full text-left px-2 py-1.5 rounded transition-colors flex items-center justify-between ${
                filterState.category === 'All'
                  ? 'bg-blue-100/70 text-blue-900 font-bold'
                  : 'text-slate-600 hover:bg-gray-100'
              }`}
            >
              <span>All Tech Categories</span>
              {filterState.category === 'All' && <Check className="w-3 h-3 text-[#0052cc]" />}
            </button>

            {CATEGORIES_METADATA.map((cat) => {
              const isSelected = filterState.category === cat.id;
              return (
                <div key={cat.id}>
                  <button
                    onClick={() => onFilterChange({ category: cat.id as ProductCategory, subcategories: [] })}
                    className={`w-full text-left px-2 py-1.5 rounded transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'bg-blue-100/70 text-blue-900 font-bold'
                        : 'text-slate-600 hover:bg-gray-100'
                    }`}
                  >
                    <span className="truncate">{cat.label}</span>
                    <span className="text-[10px] text-gray-400 font-normal">({cat.itemCount})</span>
                  </button>

                  {/* Subcategories if category is active */}
                  {isSelected && (cat.subcategories?.length || 0) > 0 && (
                    <div className="pl-4 pr-1 py-1 space-y-1">
                      {(cat.subcategories || []).map((sub) => {
                        const isSubActive = (filterState.subcategories || []).includes(sub);
                        return (
                          <button
                            key={sub}
                            onClick={() => {
                              const currentSubs = Array.isArray(filterState.subcategories) ? filterState.subcategories : [];
                              if (isSubActive) {
                                onFilterChange({
                                  subcategories: currentSubs.filter((s) => s !== sub),
                                });
                              } else {
                                onFilterChange({
                                  subcategories: [...currentSubs, sub],
                                });
                              }
                            }}
                            className={`w-full text-left text-[11px] py-1 px-2 rounded flex items-center justify-between ${
                              isSubActive
                                ? 'bg-blue-100 text-blue-950 font-bold'
                                : 'text-slate-500 hover:text-slate-900 hover:bg-gray-50'
                            }`}
                          >
                            <span>{sub}</span>
                            {isSubActive && <Check className="w-3 h-3 text-[#0052cc]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Price Range Slider & Inputs */}
      <div className="border-b border-gray-100 pb-3">
        <button
          onClick={() => toggleSection('price')}
          className="w-full flex items-center justify-between py-1 text-slate-900 font-bold uppercase tracking-wider text-[11px]"
        >
          <span>Price (KSh)</span>
          {openSections.price ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {openSections.price && (
          <div className="mt-2 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1">
                <label className="text-[10px] text-gray-500">Min</label>
                <input
                  type="number"
                  value={filterState.minPrice}
                  onChange={(e) =>
                    onFilterChange({ minPrice: Math.max(priceBounds.min, Number(e.target.value)) })
                  }
                  className="w-full px-2 py-1 text-xs border border-gray-300 rounded font-semibold focus:outline-none focus:border-[#0052cc]"
                />
              </div>
              <span className="text-gray-400 mt-3">-</span>
              <div className="flex-1">
                <label className="text-[10px] text-gray-500">Max</label>
                <input
                  type="number"
                  value={filterState.maxPrice}
                  onChange={(e) =>
                    onFilterChange({ maxPrice: Math.min(priceBounds.max, Number(e.target.value)) })
                  }
                  className="w-full px-2 py-1 text-xs border border-gray-300 rounded font-semibold focus:outline-none focus:border-[#0052cc]"
                />
              </div>
            </div>

            {/* Range Slider */}
            <div className="px-1">
              <input
                type="range"
                min={priceBounds.min}
                max={priceBounds.max}
                step={500}
                value={filterState.maxPrice}
                onChange={(e) => onFilterChange({ maxPrice: Number(e.target.value) })}
                className="w-full accent-[#0052cc] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                <span>{formatKSh(priceBounds.min)}</span>
                <span>{formatKSh(filterState.maxPrice)}</span>
              </div>
            </div>

            {/* Quick Price Range Chips */}
            <div className="flex flex-wrap gap-1 pt-1">
              <button
                onClick={() => onFilterChange({ minPrice: 0, maxPrice: 15000 })}
                className="text-[10px] px-2 py-1 bg-gray-100 hover:bg-amber-100 rounded text-slate-700 font-medium"
              >
                Under KSh 15k
              </button>
              <button
                onClick={() => onFilterChange({ minPrice: 15000, maxPrice: 45000 })}
                className="text-[10px] px-2 py-1 bg-gray-100 hover:bg-amber-100 rounded text-slate-700 font-medium"
              >
                15k - 45k
              </button>
              <button
                onClick={() => onFilterChange({ minPrice: 45000, maxPrice: 120000 })}
                className="text-[10px] px-2 py-1 bg-gray-100 hover:bg-amber-100 rounded text-slate-700 font-medium"
              >
                45k & Above
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Brand Filter */}
      <div className="border-b border-gray-100 pb-3">
        <button
          onClick={() => toggleSection('brand')}
          className="w-full flex items-center justify-between py-1 text-slate-900 font-bold uppercase tracking-wider text-[11px]"
        >
          <span>Brand ({safeAvailableBrands.length})</span>
          {openSections.brand ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {openSections.brand && (
          <div className="mt-2 space-y-2">
            {/* Brand Search Bar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-2" />
              <input
                type="text"
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
                placeholder="Search brand (e.g. HP, Dell)..."
                className="w-full pl-7 pr-2 py-1 text-[11px] border border-gray-200 rounded focus:outline-none focus:border-[#0052cc]"
              />
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
              {filteredBrands.map((b) => {
                const checked = filterState.brands.includes(b.name);
                return (
                  <label
                    key={b.name}
                    className="flex items-center justify-between py-1 px-1 rounded hover:bg-gray-50 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      {checked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-[#0052cc]" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-gray-300" />
                      )}
                      <span>{b.name}</span>
                    </span>
                    <span className="text-[10px] text-gray-400">({b.count})</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Condition (Brand New vs Certified Refurbished) */}
      <div className="border-b border-gray-100 pb-3">
        <button
          onClick={() => toggleSection('condition')}
          className="w-full flex items-center justify-between py-1 text-slate-900 font-bold uppercase tracking-wider text-[11px]"
        >
          <span>Item Condition</span>
          {openSections.condition ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {openSections.condition && (
          <div className="mt-2 space-y-1">
            {['Brand New', 'Certified Refurbished', 'Open Box'].map((cond) => {
              const checked = filterState.conditions.includes(cond);
              return (
                <label
                  key={cond}
                  onClick={() => toggleCondition(cond)}
                  className="flex items-center gap-2 py-1 px-1 rounded hover:bg-gray-50 cursor-pointer text-slate-700"
                >
                  {checked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#0052cc]" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-gray-300" />
                  )}
                  <span>{cond}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* RAM & Hardware Specifications */}
      <div className="border-b border-gray-100 pb-3">
        <button
          onClick={() => toggleSection('specs')}
          className="w-full flex items-center justify-between py-1 text-slate-900 font-bold uppercase tracking-wider text-[11px]"
        >
          <span>RAM Capacity</span>
          {openSections.specs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {openSections.specs && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {['4GB', '8GB', '16GB', '32GB'].map((ramOpt) => {
              const isActive = filterState.ram.includes(ramOpt);
              return (
                <button
                  key={ramOpt}
                  onClick={() => toggleRam(ramOpt)}
                  className={`py-1.5 px-2 rounded border text-center transition-all ${
                    isActive
                      ? 'border-[#0052cc] bg-blue-50 text-[#0052cc] font-extrabold shadow-xs'
                      : 'border-gray-200 text-slate-600 hover:border-gray-400'
                  }`}
                >
                  {ramOpt}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Rating Filter */}
      <div>
        <button
          onClick={() => toggleSection('rating')}
          className="w-full flex items-center justify-between py-1 text-slate-900 font-bold uppercase tracking-wider text-[11px]"
        >
          <span>Customer Rating</span>
          {openSections.rating ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {openSections.rating && (
          <div className="mt-2 space-y-1">
            {[4, 3, 2].map((stars) => {
              const isSelected = filterState.minRating === stars;
              return (
                <button
                  key={stars}
                  onClick={() => onFilterChange({ minRating: isSelected ? 0 : stars })}
                  className={`w-full flex items-center justify-between py-1 px-1.5 rounded transition-colors ${
                    isSelected ? 'bg-amber-100 font-bold' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < stars ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                        }`}
                      />
                    ))}
                    <span className="text-[11px] text-slate-700 ml-1">& Up</span>
                  </div>
                  {isSelected && <Check className="w-3 h-3 text-[#0052cc]" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden md:block w-64 bg-white rounded-lg border border-gray-200 p-4 shadow-sm h-fit sticky top-28">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 md:hidden bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div className="w-4/5 max-w-sm bg-white h-full p-4 overflow-y-auto shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 mb-3 border-b">
                <span className="font-bold text-base text-slate-900">Filter Products</span>
                <button
                  onClick={onCloseMobile}
                  className="p-1 rounded-full text-gray-500 hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {content}
            </div>
            <div className="pt-4 border-t mt-4 sticky bottom-0 bg-white">
              <button
                onClick={onCloseMobile}
                className="w-full bg-[#0052cc] hover:bg-[#0747a6] text-white py-2.5 rounded font-bold text-sm shadow-sm cursor-pointer"
              >
                Show Results ({totalResults})
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
