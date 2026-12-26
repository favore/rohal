import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Table,
  RefreshCw,
  FileText,
  Info,
  Check,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { Product, ProductCategory } from '../types';
import { formatKSh } from '../utils/formatters';

interface AdminProductCsvImporterProps {
  onImport: (products: Product[]) => void;
  onCancel: () => void;
}

interface ParsedRowResult {
  product: Product;
  rowNumber: number;
  status: 'valid' | 'warning' | 'error';
  messages: string[];
}

const VALID_CATEGORIES: ProductCategory[] = [
  'Laptops & Computers',
  'Smartphones & Tablets',
  'POS Systems & Retail',
  'Computer Accessories',
  'Networking & CCTV',
  'Power & UPS',
  'Audio & Appliances',
];

const CSV_TEMPLATE_HEADER = `title,brand,category,subcategory,price,original_price,stock,sku,condition,warranty,processor,ram,storage,screen_size,os,description,tags,image_url\n`;

export const AdminProductCsvImporter: React.FC<AdminProductCsvImporterProps> = ({
  onImport,
  onCancel,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRowResult[]>([]);
  const [rawText, setRawText] = useState('');
  const [showRawInput, setShowRawInput] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importProgress, setImportProgress] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'valid' | 'warning' | 'error'>('all');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // RFC-4180 Compliant CSV String Splitter
  const parseCSVToRows = (text: string): string[][] => {
    const cleanText = text.replace(/^\uFEFF/, '').trim();
    if (!cleanText) return [];

    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = '';
    let insideQuotes = false;

    for (let i = 0; i < cleanText.length; i++) {
      const char = cleanText[i];
      const nextChar = cleanText[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          // Escaped quote: "" -> "
          currentCell += '"';
          i++; // Skip the second quote
        } else {
          // Toggle inside quotes
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if ((char === '\r' || char === '\n') && !insideQuotes) {
        if (char === '\r' && nextChar === '\n') {
          i++; // skip \n in CRLF
        }
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }

    if (currentCell || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
      }
    }

    return rows;
  };

  const processCsvData = (csvString: string) => {
    setIsProcessing(true);
    setImportError(null);
    try {
      const rawRows = parseCSVToRows(csvString);
      if (rawRows.length < 2) {
        setImportError('CSV file must contain at least a header row and one data row.');
        setIsProcessing(false);
        return;
      }

      // Map headers
      const headers = rawRows[0].map((h) => h.toLowerCase().trim().replace(/[\s_-]+/g, ''));
      const dataRows = rawRows.slice(1);

      const findHeaderIndex = (...possibleNames: string[]): number => {
        return headers.findIndex((h) =>
          possibleNames.some((name) => h === name.toLowerCase().replace(/[\s_-]+/g, ''))
        );
      };

      const titleIdx = findHeaderIndex('title', 'name', 'productname', 'itemname', 'product');
      const brandIdx = findHeaderIndex('brand', 'make', 'manufacturer');
      const categoryIdx = findHeaderIndex('category', 'cat', 'department');
      const subcategoryIdx = findHeaderIndex('subcategory', 'subcat', 'type');
      const priceIdx = findHeaderIndex('price', 'unitprice', 'sellingprice', 'amount', 'cost');
      const originalPriceIdx = findHeaderIndex('originalprice', 'compareatprice', 'regularprice', 'msrp');
      const stockIdx = findHeaderIndex('stock', 'stockunits', 'quantity', 'qty', 'inventory');
      const skuIdx = findHeaderIndex('sku', 'barcode', 'partnumber', 'modelnumber');
      const conditionIdx = findHeaderIndex('condition', 'grade', 'state');
      const warrantyIdx = findHeaderIndex('warranty', 'guarantee');
      const descriptionIdx = findHeaderIndex('description', 'desc', 'details');
      const imageIdx = findHeaderIndex('imageurl', 'image', 'images', 'photo', 'picture');
      const tagsIdx = findHeaderIndex('tags', 'keywords');
      const processorIdx = findHeaderIndex('processor', 'cpu');
      const ramIdx = findHeaderIndex('ram', 'memory');
      const storageIdx = findHeaderIndex('storage', 'hdd', 'ssd', 'rom');
      const screenSizeIdx = findHeaderIndex('screensize', 'display', 'screen');
      const osIdx = findHeaderIndex('os', 'operatingsystem');

      const results: ParsedRowResult[] = [];

      dataRows.forEach((row, rowIdx) => {
        const rowNumber = rowIdx + 2; // account for 1-based index and header row
        const messages: string[] = [];
        let status: 'valid' | 'warning' | 'error' = 'valid';

        const rawTitle = titleIdx >= 0 ? row[titleIdx] : '';
        if (!rawTitle) {
          status = 'error';
          messages.push('Missing required product title/name.');
        }

        const rawPrice = priceIdx >= 0 ? row[priceIdx] : '';
        const parsedPrice = parseFloat(rawPrice.replace(/[^0-9.]/g, ''));
        if (isNaN(parsedPrice) || parsedPrice <= 0) {
          status = 'error';
          messages.push(`Invalid price: "${rawPrice}". Must be a positive number.`);
        }

        const rawBrand = brandIdx >= 0 && row[brandIdx] ? row[brandIdx].trim() : '';
        if (!rawBrand) {
          status = 'error';
          messages.push('Missing required brand/manufacturer.');
        }

        const rawCat = categoryIdx >= 0 ? row[categoryIdx].trim() : '';
        const matchedCategory = VALID_CATEGORIES.find(
          (c) => c.toLowerCase() === rawCat.toLowerCase()
        );

        if (!matchedCategory) {
          status = 'error';
          messages.push(
            rawCat
              ? `Category "${rawCat}" is not a valid catalog category.`
              : 'Missing required category.'
          );
        }

        const rawOrigPrice = originalPriceIdx >= 0 ? row[originalPriceIdx] : '';
        const parsedOrigPrice = rawOrigPrice ? parseFloat(rawOrigPrice.replace(/[^0-9.]/g, '')) : undefined;

        const rawStock = stockIdx >= 0 ? row[stockIdx] : '0';
        const parsedStock = Math.max(0, parseInt(rawStock.replace(/[^0-9]/g, ''), 10) || 0);

        const rawSku = skuIdx >= 0 && row[skuIdx]
          ? row[skuIdx].trim()
          : `ROH-${(rawBrand || 'ITEM').substring(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

        const rawCondition = conditionIdx >= 0 ? row[conditionIdx] : 'Brand New';
        const normalizedCondition: Product['condition'] =
          rawCondition?.toLowerCase().includes('refurb')
            ? 'Certified Refurbished'
            : rawCondition?.toLowerCase().includes('open')
            ? 'Open Box'
            : 'Brand New';

        const rawWarranty = warrantyIdx >= 0 && row[warrantyIdx] ? row[warrantyIdx].trim() : '';
        const rawDesc = descriptionIdx >= 0 && row[descriptionIdx] ? row[descriptionIdx].trim() : '';
        const rawImage = imageIdx >= 0 && row[imageIdx] ? row[imageIdx].trim() : '';

        const rawTags = tagsIdx >= 0 && row[tagsIdx]
          ? row[tagsIdx].split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
          : [];

        const finalProduct: Product = {
          id: `prod-csv-${Date.now()}-${rowIdx}`,
          name: rawTitle,
          brand: rawBrand,
          category: matchedCategory || 'Laptops & Computers',
          subcategory: subcategoryIdx >= 0 && row[subcategoryIdx] ? row[subcategoryIdx].trim() : '',
          price: parsedPrice || 0,
          originalPrice: parsedOrigPrice && parsedOrigPrice > (parsedPrice || 0) ? parsedOrigPrice : undefined,
          discountPercent:
            parsedOrigPrice && parsedOrigPrice > (parsedPrice || 0)
              ? Math.round(((parsedOrigPrice - (parsedPrice || 0)) / parsedOrigPrice) * 100)
              : undefined,
          rating: 0,
          reviewsCount: 0,
          inStock: parsedStock > 0,
          stockUnits: parsedStock,
          soldUnits: 0,
          condition: normalizedCondition,
          isOfficialStore: true,
          isExpressDelivery: true,
          isFlashSale: false,
          images: rawImage ? [rawImage] : [],
          description: rawDesc,
          specs: {
            processor: processorIdx >= 0 ? row[processorIdx] : undefined,
            ram: ramIdx >= 0 ? row[ramIdx] : undefined,
            storage: storageIdx >= 0 ? row[storageIdx] : undefined,
            screenSize: screenSizeIdx >= 0 ? row[screenSizeIdx] : undefined,
            os: osIdx >= 0 ? row[osIdx] : undefined,
            warranty: rawWarranty || undefined,
          },
          warranty: rawWarranty,
          sku: rawSku,
          tags: rawTags,
        };

        results.push({
          product: finalProduct,
          rowNumber,
          status,
          messages,
        });
      });

      setParsedRows(results);
    } catch (err: any) {
      setImportError(`Error parsing CSV: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportError(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setRawText(content);
        processCsvData(content);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    setImportError(null);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type === 'text/csv' || file.name.endsWith('.csv'))) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) {
          setRawText(content);
          processCsvData(content);
        }
      };
      reader.readAsText(file);
    } else {
      setImportError('Please drop a valid .csv file.');
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE_HEADER], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'rohal_catalog_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeleteRow = (index: number) => {
    setParsedRows(parsedRows.filter((_, idx) => idx !== index));
  };

  const handleConfirmImport = () => {
    setImportError(null);
    const validRows = parsedRows.filter((r) => r.status !== 'error');
    if (validRows.length === 0) {
      setImportError('No valid products to import. Please fix or remove CSV rows with errors.');
      return;
    }

    setImportProgress(true);
    try {
      onImport(validRows.map((r) => r.product));
    } finally {
      setImportProgress(false);
    }
  };

  const validCount = parsedRows.filter((r) => r.status === 'valid').length;
  const warningCount = parsedRows.filter((r) => r.status === 'warning').length;
  const errorCount = parsedRows.filter((r) => r.status === 'error').length;
  const totalStock = parsedRows.reduce((acc, r) => acc + (r.product.stockUnits || 0), 0);
  const totalValue = parsedRows.reduce((acc, r) => acc + (r.product.price * (r.product.stockUnits || 1)), 0);

  const filteredRows = parsedRows.filter((row) => {
    if (statusFilter === 'all') return true;
    return row.status === statusFilter;
  });

  return (
    <div className="space-y-6 text-xs">
      {/* Importer Intro Header */}
      <div className="bg-slate-900 text-white p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm text-white">
              Bulk Catalog CSV Import Tool
            </span>
            <span className="bg-[#0052cc] text-white text-[10px] font-black px-2 py-0.5 rounded">
              Admin Fast-Track
            </span>
          </div>
          <p className="text-slate-300 text-[11px] max-w-xl">
            Upload a spreadsheet with your Kenyan inventory. Automatically parses product names, brands, categories, prices, SKUs, and hardware specifications.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Download blank CSV header template"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV Template</span>
          </button>
        </div>
      </div>

      {/* Inline Validation / Import Error Banner */}
      {importError && (
        <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-rose-900 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span className="font-semibold">{importError}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="text-rose-700 hover:text-rose-900 font-bold px-2 py-0.5 rounded bg-rose-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Drag & Drop File Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
          dragOver
            ? 'border-[#0052cc] bg-blue-50/50 scale-[1.01]'
            : 'border-gray-300 hover:border-[#0052cc] hover:bg-slate-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="w-12 h-12 rounded-full bg-blue-50 text-[#0052cc] flex items-center justify-center mx-auto mb-3">
          <Upload className="w-6 h-6" />
        </div>
        <p className="font-bold text-slate-800 text-sm mb-1">
          {fileName ? (
            <span className="text-emerald-700 flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>Loaded File: {fileName}</span>
            </span>
          ) : (
            'Drop your CSV file here, or click to browse'
          )}
        </p>
        <p className="text-[11px] text-gray-500">
          Supports .CSV files with comma or quoted values (RFC-4180). UTF-8 encoded.
        </p>
      </div>

      {/* Optional Direct Paste Box */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <button
            type="button"
            onClick={() => setShowRawInput(!showRawInput)}
            className="text-[11px] font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#0052cc]" />
            <span>{showRawInput ? 'Hide Raw CSV Paste Box' : 'Or Paste Raw CSV Text Directly...'}</span>
          </button>
        </div>
        {showRawInput && (
          <div className="space-y-2">
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste raw CSV content here (including header row)..."
              rows={5}
              className="w-full font-mono text-[11px] p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#0052cc]"
            />
            <button
              type="button"
              onClick={() => processCsvData(rawText)}
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              Parse Pasted CSV Text
            </button>
          </div>
        )}
      </div>

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="p-4 text-center text-slate-600 flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-[#0052cc]" />
          <span>Parsing and validating catalog records...</span>
        </div>
      )}

      {/* Parsed Preview Table & Statistics */}
      {parsedRows.length > 0 && (
        <div className="space-y-3">
          {/* Summary Metrics Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3 bg-slate-100 rounded-xl border border-gray-200">
            <div>
              <span className="text-[10px] text-gray-500 font-bold block uppercase">Total Rows</span>
              <span className="text-sm font-black text-slate-900">{parsedRows.length}</span>
            </div>
            <div>
              <span className="text-[10px] text-emerald-700 font-bold block uppercase">Ready to Import</span>
              <span className="text-sm font-black text-emerald-600">{validCount + warningCount}</span>
            </div>
            <div>
              <span className="text-[10px] text-rose-700 font-bold block uppercase">Errors</span>
              <span className="text-sm font-black text-rose-600">{errorCount}</span>
            </div>
            <div>
              <span className="text-[10px] text-gray-500 font-bold block uppercase">Stock Units</span>
              <span className="text-sm font-black text-slate-800">{totalStock} Units</span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="text-[10px] text-gray-500 font-bold block uppercase">Catalog Value</span>
              <span className="text-sm font-black text-[#0052cc]">{formatKSh(totalValue)}</span>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-gray-500">Filter Preview:</span>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All ({parsedRows.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('valid')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                  statusFilter === 'valid'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                Valid ({validCount})
              </button>
              {warningCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('warning')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                    statusFilter === 'warning'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  Warnings ({warningCount})
                </button>
              )}
              {errorCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('error')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                    statusFilter === 'error'
                      ? 'bg-rose-700 text-white'
                      : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                  }`}
                >
                  Errors ({errorCount})
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setParsedRows([]);
                setFileName(null);
                setRawText('');
              }}
              className="text-[11px] font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Parsed Data</span>
            </button>
          </div>

          {/* Table of Parsed Products */}
          <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs">
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-900 text-white z-10">
                  <tr>
                    <th className="py-2 px-3 font-bold w-14">Status</th>
                    <th className="py-2 px-3 font-bold w-24">SKU</th>
                    <th className="py-2 px-3 font-bold">Product Title &amp; Category</th>
                    <th className="py-2 px-3 font-bold w-24 text-right">Price</th>
                    <th className="py-2 px-3 font-bold w-16 text-center">Stock</th>
                    <th className="py-2 px-3 font-bold w-12 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRows.map((row, idx) => (
                    <tr
                      key={row.product.id || idx}
                      className={`hover:bg-slate-50 transition-colors ${
                        row.status === 'error'
                          ? 'bg-rose-50/50'
                          : row.status === 'warning'
                          ? 'bg-amber-50/40'
                          : ''
                      }`}
                    >
                      <td className="py-2 px-3 align-top">
                        {row.status === 'valid' ? (
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800"
                            title="Validated ready to import"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Valid</span>
                          </span>
                        ) : row.status === 'warning' ? (
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800"
                            title={row.messages.join(' ')}
                          >
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                            <span>Warning</span>
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800"
                            title={row.messages.join(' ')}
                          >
                            <AlertCircle className="w-3 h-3 text-rose-600" />
                            <span>Error</span>
                          </span>
                        )}
                      </td>

                      <td className="py-2 px-3 align-top font-mono text-[11px] text-slate-700">
                        {row.product.sku || 'N/A'}
                      </td>

                      <td className="py-2 px-3 align-top space-y-0.5">
                        <p className="font-bold text-slate-900 line-clamp-1">
                          {row.product.name}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500">
                          <span className="font-semibold text-slate-700">{row.product.brand}</span>
                          <span>• {row.product.category}</span>
                          <span>• {row.product.condition}</span>
                        </div>
                        {row.messages.length > 0 && (
                          <p className="text-[10px] text-amber-800 font-medium">
                            {row.messages.join(' ')}
                          </p>
                        )}
                      </td>

                      <td className="py-2 px-3 align-top text-right font-mono font-bold text-slate-900">
                        {formatKSh(row.product.price)}
                      </td>

                      <td className="py-2 px-3 align-top text-center font-bold text-slate-800">
                        {row.product.stockUnits}
                      </td>

                      <td className="py-2 px-3 align-top text-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(idx)}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          title="Exclude this product from import"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="pt-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Matching SKUs or Product Titles in the database will be safely updated with new pricing/stock.
          </span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="admin-confirm-csv-import-btn"
            type="button"
            disabled={parsedRows.length === 0 || parsedRows.every((r) => r.status === 'error') || importProgress}
            onClick={handleConfirmImport}
            className="flex-1 sm:flex-none px-5 py-2 rounded-lg text-xs font-black text-white bg-[#0052cc] hover:bg-[#0747a6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {importProgress ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Importing Products...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>
                  Import {validCount + warningCount} Valid Product{validCount + warningCount !== 1 ? 's' : ''} to Catalog
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
