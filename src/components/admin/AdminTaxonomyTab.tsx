import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Tag,
  FolderPlus,
  HelpCircle,
} from 'lucide-react';
import { TaxonomyConfig, CategoryMeta } from '../../types';

interface AdminTaxonomyTabProps {
  taxonomy: TaxonomyConfig;
  onSave: (updated: TaxonomyConfig) => void;
  isSaving?: boolean;
}

const AVAILABLE_ICONS = [
  'Laptop',
  'Smartphone',
  'Store',
  'HardDrive',
  'ShieldCheck',
  'Zap',
  'Tv',
  'Package',
  'Cpu',
  'Wifi',
  'Printer',
  'Headphones',
];

export const AdminTaxonomyTab: React.FC<AdminTaxonomyTabProps> = ({
  taxonomy,
  onSave,
  isSaving = false,
}) => {
  const [categories, setCategories] = useState<CategoryMeta[]>(taxonomy.categories || []);
  const [brands, setBrands] = useState<string[]>(taxonomy.brands || []);

  // Category add/edit state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('Laptop');
  const [catDesc, setCatDesc] = useState('');
  const [catSubcats, setCatSubcats] = useState('');

  // Brand add state
  const [newBrandInput, setNewBrandInput] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [taxError, setTaxError] = useState<string | null>(null);
  const [pendingDeleteCatId, setPendingDeleteCatId] = useState<string | null>(null);

  const startEditCategory = (cat: CategoryMeta) => {
    setEditingCatId(cat.id);
    setCatName(cat.label || cat.id);
    setCatIcon(cat.icon || 'Laptop');
    setCatDesc(cat.description || '');
    setCatSubcats((cat.subcategories || []).join(', '));
  };

  const cancelEdit = () => {
    setEditingCatId(null);
    setCatName('');
    setCatDesc('');
    setCatSubcats('');
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    const subcategoryList = catSubcats
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingCatId) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === editingCatId
            ? {
                ...c,
                label: catName.trim(),
                icon: catIcon,
                description: catDesc.trim(),
                subcategories: subcategoryList,
              }
            : c
        )
      );
    } else {
      const newCat: CategoryMeta = {
        id: catName.trim(),
        label: catName.trim(),
        icon: catIcon,
        description: catDesc.trim() || `${catName.trim()} in Kenya`,
        subcategories: subcategoryList.length > 0 ? subcategoryList : ['General'],
        itemCount: 0,
      };
      setCategories((prev) => [...prev, newCat]);
    }

    cancelEdit();
  };

  const handleDeleteCategory = (id: string) => {
    if (categories.length <= 1) {
      setTaxError('At least one catalog category must remain active.');
      setTimeout(() => setTaxError(null), 4000);
      return;
    }
    setTaxError(null);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setPendingDeleteCatId(null);
  };

  const handleAddBrand = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newBrandInput.trim();
    if (!clean) return;
    if (brands.some((b) => b.toLowerCase() === clean.toLowerCase())) {
      setTaxError(`Brand "${clean}" already exists.`);
      setTimeout(() => setTaxError(null), 4000);
      return;
    }
    setTaxError(null);
    setBrands((prev) => [...prev, clean].sort((a, b) => a.localeCompare(b)));
    setNewBrandInput('');
  };

  const handleRemoveBrand = (brandToRemove: string) => {
    setBrands((prev) => prev.filter((b) => b !== brandToRemove));
  };

  const handleCommitAll = () => {
    onSave({
      categories,
      brands,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div id="admin-taxonomy-tab" className="space-y-6 animate-fade-in text-slate-800">
      {/* Overview Banner */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <Layers className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <h3 className="font-bold text-slate-900 text-sm">
            Administrative Catalog Taxonomy (Categories &amp; Brands)
          </h3>
          <p className="text-gray-600">
            Dynamically configure the categories and brand filters available in the customer storefront, product entry modals, search filters, and navigation header without touching codebase files.
          </p>
        </div>
      </div>

      {/* Save Trigger Floating Bar */}
      <div className="flex items-center justify-between bg-slate-900 text-white px-4 py-3 rounded-lg shadow-sm">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold text-amber-400">{categories.length} Categories</span>
          <span>•</span>
          <span className="font-bold text-sky-400">{brands.length} Brands</span>
        </div>
        <button
          type="button"
          onClick={handleCommitAll}
          disabled={isSaving}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-1.5 rounded text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {saveSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-950" />
              <span>Taxonomy Saved!</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Taxonomy'}</span>
            </>
          )}
        </button>
      </div>

      {taxError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between">
          <span>{taxError}</span>
          <button type="button" onClick={() => setTaxError(null)} className="text-rose-500 hover:text-rose-800 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Categories Section */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-amber-600" />
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
              Product Categories ({categories.length})
            </h4>
          </div>
          {!editingCatId && (
            <button
              type="button"
              onClick={() => {
                setEditingCatId('NEW');
                setCatName('');
                setCatIcon('Package');
                setCatDesc('');
                setCatSubcats('');
              }}
              className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Add Category</span>
            </button>
          )}
        </div>

        {/* Add / Edit Form */}
        {editingCatId && (
          <div className="bg-amber-50/50 border border-amber-300 rounded-lg p-3.5 space-y-3">
            <div className="flex items-center justify-between border-b border-amber-200 pb-2">
              <span className="font-bold text-xs text-amber-950">
                {editingCatId === 'NEW' ? 'Create New Category' : `Editing "${catName}"`}
              </span>
              <button
                type="button"
                onClick={cancelEdit}
                className="text-gray-500 hover:text-slate-900 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-gray-700 font-bold mb-1">Category Name *</label>
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Gaming & Consoles"
                  className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Lucide Icon</label>
                <select
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                >
                  {AVAILABLE_ICONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-gray-700 font-bold mb-1">Short Description / Subtitle</label>
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="e.g. PlayStation 5, Xbox Series X, Gaming Laptops & Headsets"
                  className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-gray-700 font-bold mb-1">
                  Subcategories (comma-separated)
                </label>
                <input
                  type="text"
                  value={catSubcats}
                  onChange={(e) => setCatSubcats(e.target.value)}
                  placeholder="e.g. Consoles, Wireless Controllers, VR Headsets, Games"
                  className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={cancelEdit}
                className="px-3 py-1 text-xs text-gray-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCategory}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-3 py-1 rounded text-xs transition-colors"
              >
                {editingCatId === 'NEW' ? 'Create Category' : 'Update Category'}
              </button>
            </div>
          </div>
        )}

        {/* Existing Categories Table/Cards */}
        <div className="divide-y divide-gray-100 border border-gray-100 rounded-lg overflow-hidden">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-3 bg-white hover:bg-gray-50 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-xs">{cat.label || cat.id}</span>
                  <span className="bg-gray-100 text-gray-600 text-[10px] px-1.5 py-0.2 rounded font-mono">
                    Icon: {cat.icon}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500">{cat.description}</p>
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {(cat.subcategories || []).map((sub) => (
                    <span
                      key={sub}
                      className="bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.2 rounded"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => startEditCategory(cat)}
                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  title="Edit Category"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                {pendingDeleteCatId === cat.id ? (
                  <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteCatId(null)}
                      className="bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (categories.length <= 1) {
                        setTaxError('At least one catalog category must remain active.');
                        setTimeout(() => setTaxError(null), 4000);
                        return;
                      }
                      setPendingDeleteCatId(cat.id);
                    }}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                    title="Delete Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Brands Section */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-sky-600" />
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
              Official Brands &amp; Manufacturers ({brands.length})
            </h4>
          </div>
        </div>

        {/* Add Brand Input */}
        <form onSubmit={handleAddBrand} className="flex gap-2">
          <input
            type="text"
            value={newBrandInput}
            onChange={(e) => setNewBrandInput(e.target.value)}
            placeholder="Add new brand (e.g. Sony, Acer, Asus, Brother, Hikvision)..."
            className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
          />
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Brand</span>
          </button>
        </form>

        {/* Brands Chips */}
        <div className="flex flex-wrap gap-2 pt-1">
          {brands.map((brand) => (
            <span
              key={brand}
              className="bg-slate-100 text-slate-800 border border-slate-200 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 group hover:bg-rose-50 hover:border-rose-200 hover:text-rose-900 transition-colors"
            >
              <span>{brand}</span>
              <button
                type="button"
                onClick={() => handleRemoveBrand(brand)}
                className="text-gray-400 group-hover:text-rose-600 transition-colors cursor-pointer"
                title={`Remove ${brand}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
