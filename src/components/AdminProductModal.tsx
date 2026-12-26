import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Plus,
  Trash2,
  Package,
  Layers,
  Percent,
  DollarSign,
  Scale,
  Sparkles,
  Save,
  Check,
  HelpCircle,
  FileSpreadsheet,
  Upload,
  Image as ImageIcon,
  RefreshCw,
  AlertCircle,
  QrCode,
  Barcode,
  Printer,
  Download,
} from 'lucide-react';
import { Product, ProductCategory, ProductVariable } from '../types';
import { formatKSh } from '../utils/formatters';
import { AdminProductCsvImporter } from './AdminProductCsvImporter';
import { BarcodePluginConfig } from '../utils/pluginBridge';
import {
  BarcodeFormat,
  generateDefaultSku,
  generateProductBarcodeImage,
  printProductBarcodeLabel,
} from '../utils/barcodeGenerator';

interface AdminProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct?: (id: string) => void;
  onBulkImportProducts?: (products: Product[]) => void;
  editingProduct?: Product | null;
  initialProduct?: Product | null;
  defaultTab?: 'form' | 'csv';
  barcodeConfig?: BarcodePluginConfig;
}

const CATEGORIES: ProductCategory[] = [
  'Laptops & Computers',
  'Smartphones & Tablets',
  'POS Systems & Retail',
  'Computer Accessories',
  'Networking & CCTV',
  'Power & UPS',
  'Audio & Appliances',
];

export const AdminProductModal: React.FC<AdminProductModalProps> = ({
  isOpen,
  onClose,
  onSaveProduct,
  onDeleteProduct,
  onBulkImportProducts,
  editingProduct,
  initialProduct,
  defaultTab = 'form',
  barcodeConfig,
}) => {
  const currentProduct = editingProduct || initialProduct || null;
  const isEdit = !!currentProduct;
  const [activeTab, setActiveTab] = useState<'form' | 'csv'>(defaultTab);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
    }
    setConfirmDelete(false);
  }, [defaultTab, isOpen]);

  // Form State
  const [name, setName] = useState(currentProduct?.name || '');
  const [brand, setBrand] = useState(currentProduct?.brand || '');
  const [category, setCategory] = useState<ProductCategory>(
    currentProduct?.category || 'Laptops & Computers'
  );
  const [subcategory, setSubcategory] = useState(currentProduct?.subcategory || '');
  const [condition, setCondition] = useState<Product['condition']>(
    currentProduct?.condition || 'Brand New'
  );
  const [price, setPrice] = useState<number>(currentProduct?.price ?? 0);
  const [originalPrice, setOriginalPrice] = useState<number | undefined>(
    currentProduct?.originalPrice
  );
  const [discountPercent, setDiscountPercent] = useState<number | undefined>(
    currentProduct?.discountPercent ?? 0
  );
  const [commission, setCommission] = useState<number>(
    currentProduct?.commission ?? 0
  );
  const [stockUnits, setStockUnits] = useState<number>(currentProduct?.stockUnits ?? 0);
  const [sku, setSku] = useState(currentProduct?.sku || '');
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>(
    currentProduct?.barcodeFormat || barcodeConfig?.defaultFormat || 'qr'
  );
  const [barcodeDataUrl, setBarcodeDataUrl] = useState<string>(
    currentProduct?.barcodeDataUrl || ''
  );
  const [isGeneratingBarcode, setIsGeneratingBarcode] = useState(false);
  const [warranty, setWarranty] = useState(currentProduct?.warranty || '');
  const [isOfficialStore, setIsOfficialStore] = useState(currentProduct?.isOfficialStore ?? true);
  const [isExpressDelivery, setIsExpressDelivery] = useState(
    currentProduct?.isExpressDelivery ?? true
  );
  const [description, setDescription] = useState(currentProduct?.description || '');
  // Uploaded product images state (supports multiple uploaded files or URLs)
  const [productImages, setProductImages] = useState<string[]>(() =>
    currentProduct?.images && currentProduct.images.length > 0 ? currentProduct.images : []
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tags, setTags] = useState(currentProduct?.tags?.join(', ') || '');

  // Specs state
  const [processor, setProcessor] = useState(currentProduct?.specs?.processor || '');
  const [ram, setRam] = useState(currentProduct?.specs?.ram || '');
  const [storage, setStorage] = useState(currentProduct?.specs?.storage || '');
  const [screenSize, setScreenSize] = useState(currentProduct?.specs?.screenSize || '');
  const [os, setOs] = useState(currentProduct?.specs?.os || '');
  const [graphics, setGraphics] = useState(currentProduct?.specs?.graphics || '');
  const [battery, setBattery] = useState(currentProduct?.specs?.battery || '');
  const [connectivity, setConnectivity] = useState(currentProduct?.specs?.connectivity || '');

  // Variables state (e.g. RAM options, Storage options, Color)
  const [variables, setVariables] = useState<ProductVariable[]>(currentProduct?.variables || []);

  // Sync or reset state when modal opens or currentProduct changes
  useEffect(() => {
    if (!isOpen) return;
    if (currentProduct) {
      setActiveTab('form');
      setName(currentProduct.name || '');
      setBrand(currentProduct.brand || '');
      setCategory(currentProduct.category || 'Laptops & Computers');
      setSubcategory(currentProduct.subcategory || '');
      setCondition(currentProduct.condition || 'Brand New');
      setPrice(currentProduct.price ?? 0);
      setOriginalPrice(currentProduct.originalPrice);
      setDiscountPercent(currentProduct.discountPercent ?? 0);
      setCommission(currentProduct.commission ?? 0);
      setStockUnits(currentProduct.stockUnits ?? 0);
      setSku(currentProduct.sku || '');
      setBarcodeFormat(currentProduct.barcodeFormat || barcodeConfig?.defaultFormat || 'qr');
      setBarcodeDataUrl(currentProduct.barcodeDataUrl || '');
      setWarranty(currentProduct.warranty || '');
      setIsOfficialStore(currentProduct.isOfficialStore ?? true);
      setIsExpressDelivery(currentProduct.isExpressDelivery ?? true);
      setDescription(currentProduct.description || '');
      setProductImages(
        currentProduct.images && currentProduct.images.length > 0 ? currentProduct.images : []
      );
      setTags(currentProduct.tags?.join(', ') || '');
      setProcessor(currentProduct.specs?.processor || '');
      setRam(currentProduct.specs?.ram || '');
      setStorage(currentProduct.specs?.storage || '');
      setScreenSize(currentProduct.specs?.screenSize || '');
      setOs(currentProduct.specs?.os || '');
      setGraphics(currentProduct.specs?.graphics || '');
      setBattery(currentProduct.specs?.battery || '');
      setConnectivity(currentProduct.specs?.connectivity || '');
      setVariables(currentProduct.variables || []);
    } else {
      setName('');
      setBrand('');
      setCategory('Laptops & Computers');
      setSubcategory('');
      setCondition('Brand New');
      setPrice(0);
      setOriginalPrice(undefined);
      setDiscountPercent(0);
      setCommission(0);
      setStockUnits(0);
      setSku('');
      setBarcodeFormat(barcodeConfig?.defaultFormat || 'qr');
      setBarcodeDataUrl('');
      setWarranty('');
      setIsOfficialStore(true);
      setIsExpressDelivery(true);
      setDescription('');
      setProductImages([]);
      setTags('');
      setProcessor('');
      setRam('');
      setStorage('');
      setScreenSize('');
      setOs('');
      setGraphics('');
      setBattery('');
      setConnectivity('');
      setVariables([]);
    }
  }, [currentProduct, isOpen, barcodeConfig?.defaultFormat]);

  // Automatically generate/refresh QR code or Code 128 barcode whenever SKU or format changes
  useEffect(() => {
    if (!isOpen) return;
    const cleanSku = sku.trim();
    if (!cleanSku) {
      setBarcodeDataUrl('');
      return;
    }
    let cancelled = false;
    setIsGeneratingBarcode(true);
    generateProductBarcodeImage(cleanSku, barcodeFormat)
      .then((url) => {
        if (!cancelled) {
          setBarcodeDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBarcodeDataUrl('');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsGeneratingBarcode(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [sku, barcodeFormat, isOpen]);

  const handleManualGenerateBarcode = async (targetFormat?: BarcodeFormat) => {
    const activeFmt = targetFormat || barcodeFormat;
    if (targetFormat) {
      setBarcodeFormat(targetFormat);
    }
    let activeSku = sku.trim();
    if (!activeSku) {
      activeSku = generateDefaultSku(brand, category);
      setSku(activeSku);
    }
    setIsGeneratingBarcode(true);
    try {
      const url = await generateProductBarcodeImage(activeSku, activeFmt);
      setBarcodeDataUrl(url);
    } finally {
      setIsGeneratingBarcode(false);
    }
  };

  // Client-side image processor: downscale and convert to optimized data URLs
  const processImageFile = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error(`"${file.name}" is not an image file.`));
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        // If file is large (> 600KB), downscale on an offscreen canvas to max 1200px
        if (file.size > 600 * 1024) {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_DIM = 1200;
            let width = img.width;
            let height = img.height;
            if (width > height) {
              if (width > MAX_DIM) {
                height = Math.round((height * MAX_DIM) / width);
                width = MAX_DIM;
              }
            } else {
              if (height > MAX_DIM) {
                width = Math.round((width * MAX_DIM) / height);
                height = MAX_DIM;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL('image/jpeg', 0.85));
            } else {
              resolve(result);
            }
          };
          img.onerror = () => resolve(result);
          img.src = result;
        } else {
          resolve(result);
        }
      };
      reader.onerror = () => reject(new Error(`Failed to read "${file.name}"`));
      reader.readAsDataURL(file);
    });
  };

  const handleImageFiles = async (files: FileList | File[]) => {
    setUploadError(null);
    setIsProcessingImage(true);
    try {
      const fileList = Array.from(files);
      if (fileList.length === 0) return;
      const loaded = await Promise.all(fileList.map((f) => processImageFile(f)));
      setProductImages((prev) => [...prev, ...loaded]);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to process uploaded images.');
    } finally {
      setIsProcessingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setProductImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleMakeCoverImage = (indexToCover: number) => {
    setProductImages((prev) => {
      const target = prev[indexToCover];
      const rest = prev.filter((_, idx) => idx !== indexToCover);
      return [target, ...rest];
    });
  };

  const handleBulkImport = (products: Product[]) => {
    if (onBulkImportProducts) {
      onBulkImportProducts(products);
    } else {
      products.forEach((p) => onSaveProduct(p));
    }
    onClose();
  };

  // Auto-calculate discount when prices change
  const handlePriceChange = (newPrice: number) => {
    setPrice(newPrice);
    if (originalPrice && originalPrice > newPrice) {
      setDiscountPercent(Math.round(((originalPrice - newPrice) / originalPrice) * 100));
    }
  };

  const handleOriginalPriceChange = (newOrig: number) => {
    setOriginalPrice(newOrig);
    if (newOrig > price) {
      setDiscountPercent(Math.round(((newOrig - price) / newOrig) * 100));
    }
  };

  // Variable management helpers
  const handleAddVariable = () => {
    const newVar: ProductVariable = {
      id: `var-${Date.now()}`,
      name: 'Custom Variable (e.g. Storage)',
      options: [
        { label: '256GB SSD', priceModifier: 0 },
        { label: '512GB SSD (+KSh 3,000)', priceModifier: 3000 },
        { label: '1TB NVMe (+KSh 7,500)', priceModifier: 7500 },
      ],
    };
    setVariables([...variables, newVar]);
  };

  const handleRemoveVariable = (varId: string) => {
    setVariables(variables.filter((v) => v.id !== varId));
  };

  const handleUpdateVariableName = (varId: string, newName: string) => {
    setVariables(
      variables.map((v) => (v.id === varId ? { ...v, name: newName } : v))
    );
  };

  const handleAddOption = (varId: string) => {
    setVariables(
      variables.map((v) => {
        if (v.id === varId) {
          return {
            ...v,
            options: [
              ...v.options,
              { label: 'New Option', priceModifier: 1500 },
            ],
          };
        }
        return v;
      })
    );
  };

  const handleRemoveOption = (varId: string, optIndex: number) => {
    setVariables(
      variables.map((v) => {
        if (v.id === varId) {
          return {
            ...v,
            options: v.options.filter((_, i) => i !== optIndex),
          };
        }
        return v;
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      return;
    }

    const cleanSku = sku.trim();
    let finalBarcodeUrl = barcodeDataUrl;
    if (cleanSku && !finalBarcodeUrl) {
      try {
        finalBarcodeUrl = await generateProductBarcodeImage(cleanSku, barcodeFormat);
      } catch {
        // ignore generation error
      }
    }

    const savedProduct: Product = {
      id: editingProduct?.id || `prod-${Date.now()}`,
      name: name.trim(),
      brand: brand.trim(),
      category,
      subcategory: subcategory.trim() || 'General',
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      discountPercent: discountPercent ? Number(discountPercent) : undefined,
      commission: Number(commission) || 0,
      variables: variables.length > 0 ? variables : undefined,
      rating: editingProduct?.rating ?? 0,
      reviewsCount: editingProduct?.reviewsCount ?? 0,
      inStock: stockUnits > 0,
      stockUnits: Number(stockUnits),
      soldUnits: editingProduct?.soldUnits ?? 0,
      condition,
      isOfficialStore,
      isExpressDelivery,
      isFlashSale: editingProduct?.isFlashSale || false,
      images: productImages,
      description: description.trim(),
      specs: {
        processor: processor.trim(),
        ram: ram.trim(),
        storage: storage.trim(),
        screenSize: screenSize.trim(),
        os: os.trim(),
        graphics: graphics.trim(),
        battery: battery.trim(),
        connectivity: connectivity.trim(),
        warranty: warranty.trim(),
      },
      warranty: warranty.trim(),
      sku: cleanSku,
      barcodeDataUrl: finalBarcodeUrl || undefined,
      barcodeFormat: cleanSku ? barcodeFormat : undefined,
      tags: tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    };

    onSaveProduct(savedProduct);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col my-auto border border-gray-200">
        {/* Modal Header */}
        <div className="bg-slate-950 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#0052cc] flex items-center justify-center text-white font-black">
              {activeTab === 'csv' ? <FileSpreadsheet className="w-4 h-4" /> : <Package className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {activeTab === 'csv'
                  ? 'Bulk Product Catalog CSV Importer'
                  : isEdit
                  ? 'Edit Product in Catalog'
                  : 'Add New Product to Rohal Catalog'}
              </h2>
              <p className="text-[11px] text-gray-400">
                {activeTab === 'csv'
                  ? 'Upload spreadsheets or CSV data to batch insert or update Kenyan hardware inventory'
                  : 'Configure variables, comparison specs, discount rates, and sales commissions'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (Single Product Form vs Bulk CSV Importer) */}
        <div className="bg-slate-900 border-b border-slate-800 px-5 flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            id="tab-single-product-form"
            onClick={() => setActiveTab('form')}
            className={`py-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'form'
                ? 'border-[#0052cc] text-[#0052cc]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>{isEdit ? 'Edit Product Form' : 'Single Product Form'}</span>
          </button>

          <button
            type="button"
            id="tab-bulk-csv-importer"
            onClick={() => setActiveTab('csv')}
            className={`py-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'csv'
                ? 'border-[#0052cc] text-[#0052cc]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Bulk CSV Catalog Import</span>
            <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-1.5 py-0.2 rounded font-mono font-bold">
              Bulk Tool
            </span>
          </button>
        </div>

        {/* Modal Body */}
        {activeTab === 'csv' ? (
          <div className="p-5 sm:p-6 overflow-y-auto flex-1">
            <AdminProductCsvImporter
              onImport={handleBulkImport}
              onCancel={onClose}
            />
          </div>
        ) : (
          /* Modal Form */
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 text-xs">
          {/* Section 1: Basic Identifiers */}
          <div className="space-y-3">
            <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5 border-b pb-1.5">
              <Package className="w-3.5 h-3.5 text-[#0052cc]" />
              <span>1. Product General Information</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-gray-600 font-bold mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. HP EliteBook 840 G8 Core i7 16GB RAM 512GB SSD..."
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Brand Name *</label>
                <input
                  type="text"
                  required
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="HP, Dell, Lenovo, Apple, Epson..."
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-gray-600 font-bold mb-1">Primary Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full px-2.5 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none bg-white"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Subcategory</label>
                <input
                  type="text"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder="Laptops, POS, Printers, UPS..."
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as any)}
                  className="w-full px-2.5 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none bg-white"
                >
                  <option value="Brand New">Brand New (Boxed)</option>
                  <option value="Certified Refurbished">Certified Refurbished (A-Grade)</option>
                  <option value="Open Box">Open Box</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-gray-600 font-bold">SKU Code</label>
                  <button
                    type="button"
                    onClick={() => setSku(generateDefaultSku(brand, category))}
                    className="text-[10px] font-bold text-[#0052cc] hover:underline cursor-pointer"
                  >
                    Auto-Generate SKU
                  </button>
                </div>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. ROH-HP-LAT-001"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none font-mono"
                />
              </div>
            </div>

            {/* SKU Barcode & QR Code Generator Utility */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  {barcodeFormat === 'code128' ? (
                    <Barcode className="w-4 h-4 text-[#0052cc]" />
                  ) : (
                    <QrCode className="w-4 h-4 text-[#0052cc]" />
                  )}
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-[11px] uppercase tracking-wider">
                      Product SKU Barcode &amp; QR Code Generator
                    </h4>
                    <p className="text-[10px] text-gray-500">
                      Generates a scannable inventory label from the SKU for product detail display and shelf printing.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleManualGenerateBarcode('qr')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                      barcodeFormat === 'qr'
                        ? 'bg-[#0052cc] text-white border-[#0052cc]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <QrCode className="w-3 h-3" />
                    <span>QR Code</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualGenerateBarcode('code128')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                      barcodeFormat === 'code128'
                        ? 'bg-[#0052cc] text-white border-[#0052cc]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Barcode className="w-3 h-3" />
                    <span>Barcode (Code 128)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualGenerateBarcode()}
                    className="px-2.5 py-1 rounded text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isGeneratingBarcode ? 'animate-spin' : ''}`} />
                    <span>{sku.trim() ? 'Regenerate' : 'Generate SKU & Code'}</span>
                  </button>
                </div>
              </div>

              {barcodeDataUrl ? (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-slate-200 rounded-lg p-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white border border-slate-200 rounded-lg flex items-center justify-center shadow-2xs">
                      <img
                        id="admin-product-barcode-preview"
                        src={barcodeDataUrl}
                        alt={`SKU ${barcodeFormat === 'code128' ? 'Barcode' : 'QR Code'} for ${sku}`}
                        className={barcodeFormat === 'code128' ? 'h-16 w-auto max-w-[240px]' : 'w-24 h-24 object-contain'}
                      />
                    </div>
                    <div className="space-y-1 text-[11px]">
                      <div className="font-bold text-slate-900">
                        {name.trim() || 'Product Label Preview'}
                      </div>
                      <div className="font-mono text-xs font-bold text-[#0052cc]">
                        SKU: {sku.trim()}
                      </div>
                      <div className="text-gray-500">
                        Format: {barcodeFormat === 'code128' ? 'Code 128 Linear Barcode' : 'ISO QR Code'}
                        {price > 0 ? ` • ${formatKSh(price)}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() =>
                        printProductBarcodeLabel({
                          sku: sku.trim(),
                          productName: name.trim() || 'Rohal Catalog Product',
                          priceText: price > 0 ? formatKSh(price) : undefined,
                          dataUrl: barcodeDataUrl,
                          format: barcodeFormat,
                        })
                      }
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Label</span>
                    </button>
                    <a
                      href={barcodeDataUrl}
                      download={`${sku.trim() || 'product'}-${barcodeFormat}.png`}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-[11px] font-bold flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-dashed border-slate-300 rounded-lg p-3 text-center text-[11px] text-gray-500">
                  Enter a <strong>SKU Code</strong> above or click <strong>Generate SKU &amp; Code</strong> to create a scannable QR code or Code 128 barcode for this product.
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Pricing, Discount, Commission & Stock */}
          <div className="space-y-3 bg-amber-50/50 p-4 rounded-xl border border-amber-200">
            <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5 border-b border-amber-200 pb-1.5">
              <DollarSign className="w-3.5 h-3.5 text-amber-700" />
              <span>2. Commercial Pricing, Discount &amp; Agent Commission</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-slate-800 font-bold mb-1">Selling Price (KSh) *</label>
                <input
                  type="number"
                  required
                  value={price}
                  onChange={(e) => handlePriceChange(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded font-bold text-slate-900 focus:border-[#0052cc] focus:outline-none bg-white"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Original Price (KSh)</label>
                <input
                  type="number"
                  value={originalPrice || ''}
                  onChange={(e) => handleOriginalPriceChange(Number(e.target.value))}
                  placeholder="e.g. 52000"
                  className="w-full px-3 py-2 border border-gray-300 rounded text-gray-500 focus:border-[#0052cc] focus:outline-none bg-white"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Discount Tag (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={discountPercent || ''}
                    onChange={(e) => setDiscountPercent(Number(e.target.value))}
                    placeholder="Auto or custom"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none bg-white text-rose-600 font-bold"
                  />
                  <span className="absolute right-3 top-2 font-bold text-gray-400">%</span>
                </div>
              </div>

              <div>
                <label className="block text-amber-900 font-bold mb-1 flex items-center justify-between">
                  <span>Commission (KSh)</span>
                  <span className="text-[10px] text-amber-700 font-normal">Affiliate / Agent</span>
                </label>
                <input
                  type="number"
                  value={commission}
                  onChange={(e) => setCommission(Number(e.target.value))}
                  placeholder="e.g. 1500 KSh"
                  className="w-full px-3 py-2 border border-amber-300 rounded font-bold text-amber-900 focus:border-amber-500 focus:outline-none bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-gray-600 font-bold mb-1">Stock Units Available</label>
                <input
                  type="number"
                  value={stockUnits}
                  onChange={(e) => setStockUnits(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none bg-white font-bold"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Warranty Term</label>
                <input
                  type="text"
                  value={warranty}
                  onChange={(e) => setWarranty(e.target.value)}
                  placeholder="12 Months Warranty"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none bg-white"
                />
              </div>

              <div className="flex items-center gap-4 pt-4">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={isOfficialStore}
                    onChange={(e) => setIsOfficialStore(e.target.checked)}
                    className="rounded text-[#0052cc] focus:ring-0"
                  />
                  <span>Official Store Badge</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={isExpressDelivery}
                    onChange={(e) => setIsExpressDelivery(e.target.checked)}
                    className="rounded text-[#0052cc] focus:ring-0"
                  />
                  <span>Express Delivery</span>
                </label>
              </div>
            </div>
          </div>

          {/* Section 3: Product Variables & Variations */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between border-b border-gray-200 pb-1.5">
              <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                <span>3. Product Variables &amp; Variations (RAM, Storage, Color)</span>
              </h3>
              <button
                type="button"
                onClick={handleAddVariable}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Add Variable</span>
              </button>
            </div>

            {(variables?.length || 0) === 0 ? (
              <p className="text-gray-400 italic text-[11px]">
                No variables defined. Standard single-variant item. Click &ldquo;Add Variable&rdquo; to configure RAM, Storage or Color choices.
              </p>
            ) : (
              <div className="space-y-4">
                {(variables || []).map((variable) => (
                  <div
                    key={variable.id}
                    className="bg-white border border-gray-200 rounded-lg p-3 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1">
                        <span className="font-bold text-gray-500 text-[10px] uppercase">Variable Name:</span>
                        <input
                          type="text"
                          value={variable.name}
                          onChange={(e) => handleUpdateVariableName(variable.id, e.target.value)}
                          placeholder="e.g. RAM Capacity or Storage Size"
                          className="px-2 py-1 border border-gray-300 rounded text-xs font-bold text-slate-800 flex-1 max-w-xs"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddOption(variable.id)}
                          className="text-indigo-600 hover:text-indigo-800 text-[11px] font-bold flex items-center gap-0.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Option</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveVariable(variable.id)}
                          className="text-rose-500 hover:text-rose-700 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-gray-100">
                      {variable.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-1.5 bg-gray-50 p-1.5 rounded border border-gray-200"
                        >
                          <span className="text-[10px] text-gray-400 font-bold">{idx + 1}.</span>
                          <input
                            type="text"
                            value={opt.label}
                            onChange={(e) => {
                              const newLabel = e.target.value;
                              setVariables(
                                variables.map((v) => {
                                  if (v.id === variable.id) {
                                    const opts = [...v.options];
                                    opts[idx] = { ...opts[idx], label: newLabel };
                                    return { ...v, options: opts };
                                  }
                                  return v;
                                })
                              );
                            }}
                            placeholder="e.g. 16GB DDR4"
                            className="text-xs px-1.5 py-0.5 border border-gray-200 rounded flex-1 bg-white"
                          />
                          <input
                            type="number"
                            value={opt.priceModifier}
                            onChange={(e) => {
                              const newMod = Number(e.target.value);
                              setVariables(
                                variables.map((v) => {
                                  if (v.id === variable.id) {
                                    const opts = [...v.options];
                                    opts[idx] = { ...opts[idx], priceModifier: newMod };
                                    return { ...v, options: opts };
                                  }
                                  return v;
                                })
                              );
                            }}
                            placeholder="+KSh"
                            title="Price adjustment (+/- KSh)"
                            className="text-xs px-1 py-0.5 border border-gray-200 rounded w-16 bg-white font-mono"
                          />
                          {(variable.options?.length || 0) > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(variable.id, idx)}
                              className="text-gray-400 hover:text-rose-600"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 4: Comparison & Technical Specifications */}
          <div className="space-y-3">
            <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5 border-b pb-1.5">
              <Scale className="w-3.5 h-3.5 text-amber-600" />
              <span>4. Technical Specifications &amp; Comparison Matrix Parameters</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-gray-600 font-bold mb-1">Processor / CPU</label>
                <input
                  type="text"
                  value={processor}
                  onChange={(e) => setProcessor(e.target.value)}
                  placeholder="e.g. Intel Core i5-1135G7 (4.2 GHz)"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Installed RAM</label>
                <input
                  type="text"
                  value={ram}
                  onChange={(e) => setRam(e.target.value)}
                  placeholder="e.g. 16GB DDR4 3200MHz"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Storage Drive</label>
                <input
                  type="text"
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                  placeholder="e.g. 512GB PCIe NVMe M.2 SSD"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-gray-600 font-bold mb-1">Screen / Display Size</label>
                <input
                  type="text"
                  value={screenSize}
                  onChange={(e) => setScreenSize(e.target.value)}
                  placeholder="e.g. 15.6 Inch FHD (1920x1080)"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Operating System</label>
                <input
                  type="text"
                  value={os}
                  onChange={(e) => setOs(e.target.value)}
                  placeholder="e.g. Windows 11 Pro 64-Bit Licensed"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Graphics (GPU)</label>
                <input
                  type="text"
                  value={graphics}
                  onChange={(e) => setGraphics(e.target.value)}
                  placeholder="e.g. Intel Iris Xe or NVIDIA RTX 3050"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-600 font-bold mb-1">Battery / Power Rating</label>
                <input
                  type="text"
                  value={battery}
                  onChange={(e) => setBattery(e.target.value)}
                  placeholder="e.g. 3-Cell 45Wh or 220V AC Mains"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-bold mb-1">Ports &amp; Connectivity</label>
                <input
                  type="text"
                  value={connectivity}
                  onChange={(e) => setConnectivity(e.target.value)}
                  placeholder="e.g. 2x USB 3.0, HDMI, RJ-45, Wi-Fi 6"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 5: Image & Description */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b pb-1.5">
              <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-[#0052cc]" />
                <span>5. Product Images &amp; Media (File Upload)</span>
              </h3>
              <span className="text-[11px] font-semibold text-gray-500">
                {productImages.length} {productImages.length === 1 ? 'image' : 'images'}
              </span>
            </div>

            {/* Direct File Upload Drag-and-Drop Area */}
            <div className="space-y-2">
              <div
                id="product-image-dropzone"
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    handleImageFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-[#0052cc] bg-amber-50/80 scale-[1.01]'
                    : productImages.length > 0
                    ? 'border-emerald-300 bg-emerald-50/20 hover:bg-emerald-50/40'
                    : 'border-gray-300 hover:border-[#0052cc] bg-gray-50 hover:bg-amber-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp, image/gif, image/svg+xml"
                  multiple
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleImageFiles(e.target.files);
                    }
                  }}
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center gap-1.5">
                  <div className="w-11 h-11 rounded-full bg-amber-100 text-[#0052cc] flex items-center justify-center shadow-xs">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Click to upload photos from device or drag &amp; drop here
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Supports PNG, JPG, WebP, GIF, SVG (Multiple images supported, auto-optimized)
                    </p>
                  </div>
                  <button
                    type="button"
                    className="mt-1 bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-md text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 pointer-events-none"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                    <span>Select Files from Device</span>
                  </button>
                </div>
              </div>

              {isProcessingImage && (
                <div className="p-2.5 bg-blue-50 border border-blue-200 text-blue-800 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-blue-600 flex-shrink-0" />
                  <span>Processing and optimizing product image...</span>
                </div>
              )}

              {uploadError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Uploaded Photos Gallery Preview */}
              {productImages.length > 0 && (
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Uploaded Photos (First image is Cover / Catalog Photo)
                    </span>
                    <span className="text-[10px] text-gray-500">
                      Drag &amp; drop or use buttons to reorder cover image
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {productImages.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className={`group relative rounded-lg border-2 overflow-hidden bg-white shadow-xs transition-all ${
                          idx === 0
                            ? 'border-[#0052cc] ring-2 ring-amber-200 shadow-sm'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="aspect-square relative flex items-center justify-center bg-gray-100 overflow-hidden">
                          <img
                            src={imgUrl}
                            alt={`Uploaded product image ${idx + 1}`}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          {idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 bg-[#0052cc] text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs flex items-center gap-0.5 uppercase tracking-wider">
                              <Check className="w-2.5 h-2.5" />
                              Cover Photo
                            </span>
                          )}
                        </div>

                        {/* Card Footer Actions */}
                        <div className="p-1.5 bg-slate-900 text-white flex items-center justify-between text-[11px]">
                          {idx !== 0 ? (
                            <button
                              type="button"
                              onClick={() => handleMakeCoverImage(idx)}
                              className="text-[10px] text-amber-300 hover:text-amber-200 font-bold hover:underline"
                            >
                              Make Cover
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-400 font-bold">Main Photo</span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="text-rose-400 hover:text-rose-200 p-0.5 rounded transition-colors"
                            title="Remove photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Optional Web Image URL Input */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="text-xs text-gray-500 hover:text-slate-900 underline font-medium"
                >
                  {showUrlInput ? '− Hide web URL input' : '+ Or import from web image URL instead'}
                </button>
                {showUrlInput && (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://... hosted image link"
                      className="flex-1 px-3 py-1.5 border border-gray-300 rounded text-xs focus:border-[#0052cc] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (urlInput.trim()) {
                          setProductImages((prev) => [...prev, urlInput.trim()]);
                          setUrlInput('');
                        }
                      }}
                      className="bg-slate-800 hover:bg-slate-700 text-white text-xs px-3 py-1.5 rounded font-bold transition-colors"
                    >
                      Add URL
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-gray-600 font-bold mb-1">Product Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detailed description of features, warranty, and technical strengths..."
                className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none text-xs"
              />
            </div>

            <div>
              <label className="block text-gray-600 font-bold mb-1">Tags (Comma-separated)</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="laptop, hp, core i7, eldoret, office, official"
                className="w-full px-3 py-2 border border-gray-300 rounded focus:border-[#0052cc] focus:outline-none text-xs"
              />
            </div>
          </div>

          {/* Submit Action Bar */}
          <div className="pt-4 border-t border-gray-200 flex items-center justify-between gap-3">
            {isEdit && onDeleteProduct ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (currentProduct) {
                        onDeleteProduct(currentProduct.id);
                        onClose();
                      }
                    }}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Confirm Delete</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-slate-700 rounded text-xs font-semibold cursor-pointer"
                  >
                    Keep Product
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="px-3.5 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Product</span>
                </button>
              )
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-slate-900 hover:bg-gray-100 rounded transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-5 py-2 rounded text-xs font-bold transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isEdit ? 'Save Product Changes' : 'Publish Product to Catalog'}</span>
              </button>
            </div>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
