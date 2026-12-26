import React, { useState } from 'react';
import {
  Package,
  Plus,
  FileSpreadsheet,
  Download,
  Search,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Tag,
  DollarSign,
  Trash2,
  RefreshCw,
  Database,
  Edit2,
  Check,
  X,
} from 'lucide-react';
import { Product } from '../types';
import { formatKSh } from '../utils/formatters';

interface AdminProductsTabProps {
  products: Product[];
  bulkCsvEnabled?: boolean;
  onOpenUploadProducts?: () => void;
  onOpenAddProduct?: () => void;
  onSelectProductToEdit?: (product: Product) => void;
  onDeleteProduct?: (id: string) => void;
  onSeedFromWordPress?: () => void;
  onUpdateProductPrice?: (productId: string, newPrice: number) => void;
}

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  products = [],
  bulkCsvEnabled = true,
  onOpenUploadProducts,
  onOpenAddProduct,
  onSelectProductToEdit,
  onDeleteProduct,
  onSeedFromWordPress,
  onUpdateProductPrice,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [newPriceValue, setNewPriceValue] = useState<number>(0);
  const [isSavingPrice, setIsSavingPrice] = useState<boolean>(false);
  const [priceSuccessMsg, setPriceSuccessMsg] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const totalProducts = products.length;
  const inStockCount = products.filter((p) => p.inStock).length;
  const outOfStockCount = totalProducts - inStockCount;
  const totalValue = products.reduce((acc, p) => acc + p.price * (p.stockUnits || 1), 0);

  const categories = Array.from(new Set(products.map((p) => p.category)));

  const handleStartEditingPrice = (prod: Product) => {
    setEditingPriceId(prod.id);
    setNewPriceValue(prod.price);
  };

  const handleSavePrice = async (prod: Product) => {
    if (newPriceValue <= 0) return;
    setIsSavingPrice(true);
    try {
      onUpdateProductPrice?.(prod.id, newPriceValue);
      setPriceSuccessMsg(
        `Price updated for ${prod.name.substring(0, 32)}... to ${formatKSh(newPriceValue)}`
      );
      setTimeout(() => setPriceSuccessMsg(null), 3500);
    } finally {
      setIsSavingPrice(false);
      setEditingPriceId(null);
    }
  };

  const filtered = products.filter((p) => {
    const matchesCat = filterCategory === 'all' || p.category === filterCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const handleDownloadSampleCsv = () => {
    const headers = [
      'name',
      'brand',
      'category',
      'subcategory',
      'price',
      'originalPrice',
      'discountPercent',
      'commission',
      'stockUnits',
      'sku',
      'condition',
      'isOfficialStore',
      'isExpressDelivery',
      'processor',
      'ram',
      'storage',
      'screenSize',
      'os',
      'warranty',
      'imageUrl',
      'description',
      'tags',
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + headers.join(',') + '\n';

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'rohal_products_catalog_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* WordPress CMS Database Engine Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl p-4 sm:p-5 shadow-md border border-blue-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-white text-lg shadow-inner shrink-0">
            W
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-extrabold text-white">Storefront Products Database</h3>
              <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                Standalone &amp; Cloud Synced
              </span>
            </div>
            <p className="text-xs text-blue-200/80 mt-1 max-w-2xl leading-relaxed">
              Products are persistently stored in your browser catalog and synchronized with Cloud Firestore so changes update live across all cPanel storefront sessions.
            </p>
          </div>
        </div>
        {onSeedFromWordPress && (
          <button
            type="button"
            onClick={onSeedFromWordPress}
            className="shrink-0 bg-blue-600/90 hover:bg-blue-600 text-white font-bold text-xs px-3.5 py-2 rounded-lg border border-blue-400/40 shadow transition-all flex items-center gap-1.5 cursor-pointer hover:shadow-blue-900/40"
            title="Sync and refresh catalog database"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Catalog Database</span>
          </button>
        )}
      </div>

      {/* Top Banner: Quick Action Cards (Upload Products & Add Product) */}
      <div className={`grid grid-cols-1 ${bulkCsvEnabled ? 'sm:grid-cols-2' : ''} gap-4`}>
        {/* Card 1: Bulk CSV Importer */}
        {bulkCsvEnabled && (
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 text-white rounded-xl p-4 sm:p-5 shadow-md flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-base font-bold text-white">Bulk Upload Products (CSV)</h3>
            </div>
            <p className="text-xs text-amber-100 leading-relaxed mb-4">
              Upload multiple laptops, POS hardware, or computer accessories in batch using
              standard RFC-4180 CSV files. Auto-generates SKUs and validates specs.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2 pt-2 border-t border-white/20">
            <button
              type="button"
              onClick={onOpenUploadProducts}
              className="bg-slate-950 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              <span>Launch CSV Importer</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Download sample CSV format with headers"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sample CSV</span>
            </button>
          </div>
        </div>
        )}

        {/* Card 2: Add Single Product */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-900 text-white rounded-xl p-4 sm:p-5 shadow-md flex flex-col justify-between border border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
                <Plus className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-base font-bold text-white">Add Single Product</h3>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed mb-4">
              Create a new tech product with custom RAM/SSD variants, pricing, high-resolution
              images, technical specs, and Kenyan KRA e-TIMS tax configuration.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Product</span>
            </button>
          </div>
        </div>
      </div>

      {/* Catalog Metrics Row (Mobile Responsive) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
        <div className="bg-white rounded-lg border border-gray-200 p-3 shadow-xs">
          <span className="text-[11px] text-gray-500 block">Total Catalog Items</span>
          <span className="text-lg font-black text-slate-900">{totalProducts}</span>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 shadow-xs">
          <span className="text-[11px] text-emerald-600 block">In Stock &amp; Active</span>
          <span className="text-lg font-black text-emerald-700">{inStockCount}</span>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 shadow-xs">
          <span className="text-[11px] text-rose-500 block">Out of Stock</span>
          <span className="text-lg font-black text-rose-600">{outOfStockCount}</span>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 shadow-xs">
          <span className="text-[11px] text-amber-600 block">Estimated Inventory Value</span>
          <span className="text-xs sm:text-sm font-black text-slate-900 truncate block">
            {formatKSh(totalValue)}
          </span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products by SKU, name, brand..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white text-slate-800"
            >
              <option value="all">All Categories ({totalProducts})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {priceSuccessMsg && (
          <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{priceSuccessMsg}</span>
          </div>
        )}

        {/* Products List Table (Mobile Responsive) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 border-b border-gray-200">
                <th className="py-2.5 px-3 font-bold">Product &amp; SKU</th>
                <th className="py-2.5 px-3 font-bold">Category</th>
                <th className="py-2.5 px-3 font-bold">Price</th>
                <th className="py-2.5 px-3 font-bold">Stock</th>
                <th className="py-2.5 px-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.slice(0, 15).map((prod) => (
                <tr key={prod.id} className="hover:bg-gray-50/80 transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded border border-gray-200 overflow-hidden bg-gray-50 flex-shrink-0">
                        <img
                          src={prod.images[0]}
                          alt={prod.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="min-w-0 max-w-xs sm:max-w-md">
                        <p className="font-bold text-slate-900 truncate">{prod.name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-bold">
                            {prod.sku}
                          </span>
                          <span className="text-[10px] text-gray-500 font-medium">
                            {prod.condition}
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-gray-600 whitespace-nowrap">{prod.category}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {editingPriceId === prod.id ? (
                      <div className="flex items-center gap-1 bg-amber-50 p-1 rounded-lg border border-amber-300">
                        <span className="text-[10px] text-gray-500 font-bold">KSh</span>
                        <input
                          type="number"
                          min="1"
                          autoFocus
                          value={newPriceValue}
                          onChange={(e) => setNewPriceValue(Number(e.target.value))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSavePrice(prod);
                            if (e.key === 'Escape') setEditingPriceId(null);
                          }}
                          className="w-24 px-1.5 py-0.5 text-xs font-black border border-amber-400 rounded bg-white text-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isSavingPrice}
                          onClick={() => handleSavePrice(prod)}
                          className="p-1 text-white bg-emerald-600 hover:bg-emerald-700 rounded transition-colors cursor-pointer"
                          title="Save new price"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPriceId(null)}
                          className="p-1 text-gray-500 hover:text-slate-800 rounded transition-colors cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 group">
                        <span className="font-extrabold text-slate-900">{formatKSh(prod.price)}</span>
                        <button
                          type="button"
                          onClick={() => handleStartEditingPrice(prod)}
                          className="p-1 text-amber-700 hover:text-amber-900 hover:bg-amber-100 rounded transition-all cursor-pointer opacity-70 group-hover:opacity-100"
                          title="Quick edit price"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {prod.inStock ? (
                      <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[11px] font-bold">
                        {prod.stockUnits || 1} in stock
                      </span>
                    ) : (
                      <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full text-[11px] font-bold">
                        Out of stock
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartEditingPrice(prod)}
                        className="px-2 py-1 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-300 transition-colors cursor-pointer flex items-center gap-1"
                        title="Quickly change selling price"
                      >
                        <DollarSign className="w-3 h-3 text-emerald-600" />
                        <span>Price</span>
                      </button>
                      {onSelectProductToEdit && (
                        <button
                          type="button"
                          onClick={() => onSelectProductToEdit(prod)}
                          className="px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200 transition-colors cursor-pointer"
                          title="Modify full product details, specs, and pricing"
                        >
                          Edit
                        </button>
                      )}
                      {onDeleteProduct && (
                        pendingDeleteId === prod.id ? (
                          <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(prod.id);
                                setPendingDeleteId(null);
                              }}
                              className="text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-700 px-1.5 py-0.5 rounded cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="text-[10px] font-bold text-slate-600 hover:text-slate-900 px-1 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(prod.id)}
                            className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            title="Delete product permanently from catalog"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length > 15 && (
          <p className="text-center text-[11px] text-gray-500 mt-3 pt-2 border-t border-gray-100">
            Showing first 15 of {filtered.length} products matching filter. Use search for specific
            items.
          </p>
        )}
      </div>
    </div>
  );
};
