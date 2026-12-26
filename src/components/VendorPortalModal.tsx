import React, { useState, useEffect } from 'react';
import {
  Store,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
  DollarSign,
  Package,
  ShoppingBag,
  Percent,
  MapPin,
  Phone,
  Mail,
  ShieldAlert,
  Building2,
  Trash2,
  Edit2,
  ExternalLink,
} from 'lucide-react';
import { VendorStore, Product, ProductCategory, Order } from '../types';
import { formatKSh } from '../utils/formatters';
import { KENYAN_COUNTIES } from '../data/catalog';
import { getSubcountiesForCounty } from '../data/kenyaLocations';

interface VendorPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendors: VendorStore[];
  onRegisterVendor: (newVendor: Omit<VendorStore, 'id' | 'createdAt' | 'status' | 'totalProducts' | 'totalSalesRevenue' | 'totalCommissionPaid' | 'netPayoutPending'>) => void;
  onAddVendorProduct: (vendorId: string, product: Omit<Product, 'id'>) => void;
  onDeleteVendorProduct?: (productId: string) => void;
  products: Product[];
  orders: Order[];
}

export const VendorPortalModal: React.FC<VendorPortalModalProps> = ({
  isOpen,
  onClose,
  vendors = [],
  onRegisterVendor,
  onAddVendorProduct,
  onDeleteVendorProduct,
  products = [],
  orders = [],
}) => {
  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    vendors.length > 0 ? vendors[0].id : ''
  );
  const [activeTab, setActiveTab] = useState<'dashboard' | 'add_product' | 'my_products' | 'register'>(
    vendors.length > 0 ? 'dashboard' : 'register'
  );

  // Registration form state
  const [regStoreName, setRegStoreName] = useState('');
  const [regOwnerName, setRegOwnerName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCounty, setRegCounty] = useState('');
  const [regSubcounty, setRegSubcounty] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regDescription, setRegDescription] = useState('');
  const [regSuccessMessage, setRegSuccessMessage] = useState<string | null>(null);

  // Add Product form state
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('POS Systems & Retail');
  const [prodSubcategory, setProdSubcategory] = useState('Receipt Printers');
  const [prodPrice, setProdPrice] = useState<number>(0);
  const [prodOriginalPrice, setProdOriginalPrice] = useState<number>(0);
  const [prodStock, setProdStock] = useState<number>(1);
  const [prodCondition, setProdCondition] = useState<'Brand New' | 'Certified Refurbished' | 'Open Box'>('Brand New');
  const [prodWarranty, setProdWarranty] = useState('12 Months Warranty');
  const [prodDescription, setProdDescription] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodSuccessMessage, setProdSuccessMessage] = useState<string | null>(null);
  const [pendingDeleteProductId, setPendingDeleteProductId] = useState<string | null>(null);

  // Keep selectedVendorId and activeTab aligned with real vendors state
  useEffect(() => {
    if (vendors.length === 0) {
      setSelectedVendorId('');
      if (isOpen && activeTab !== 'register') {
        setActiveTab('register');
      }
      return;
    }
    if (!vendors.some((v) => v.id === selectedVendorId)) {
      setSelectedVendorId(vendors[0].id);
    }
  }, [vendors, selectedVendorId, isOpen, activeTab]);

  if (!isOpen) return null;

  const currentVendor = vendors.find((v) => v.id === selectedVendorId);
  const isVendorActive = Boolean(currentVendor && currentVendor.status === 'active');
  const vendorProducts = currentVendor ? products.filter((p) => p.vendorId === currentVendor.id) : [];

  // Compute vendor sales and commissions from real orders
  let vendorTotalUnits = 0;
  let vendorGrossSales = 0;
  const vendorOrders: { order: Order; itemsCount: number; grossAmount: number; commissionAmount: number; netPayout: number }[] = [];

  orders.forEach((ord) => {
    const matchingItems = (ord.items || []).filter((it) => it.product?.vendorId === currentVendor?.id);
    if (matchingItems.length > 0) {
      const gross = matchingItems.reduce((sum, it) => sum + (it.product.price * it.quantity), 0);
      const units = matchingItems.reduce((sum, it) => sum + it.quantity, 0);
      const commRate = currentVendor?.commissionRatePercent || 10;
      const commission = Math.round(gross * (commRate / 100));
      const net = gross - commission;

      vendorTotalUnits += units;
      vendorGrossSales += gross;
      vendorOrders.push({
        order: ord,
        itemsCount: units,
        grossAmount: gross,
        commissionAmount: commission,
        netPayout: net,
      });
    }
  });

  const commRate = currentVendor?.commissionRatePercent || 10;
  const totalCommission = Math.round(vendorGrossSales * (commRate / 100));
  const netEarnings = vendorGrossSales - totalCommission;

  const availableSubcounties = getSubcountiesForCounty(regCounty);

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regStoreName.trim() || !regOwnerName.trim() || !regEmail.trim() || !regPhone.trim() || !regCounty || !regSubcounty || !regAddress.trim()) return;

    onRegisterVendor({
      storeName: regStoreName.trim(),
      slug: regStoreName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
      ownerName: regOwnerName.trim(),
      ownerEmail: regEmail.trim(),
      ownerPhone: regPhone.trim(),
      county: regCounty,
      subcounty: regSubcounty,
      storeAddress: regAddress.trim(),
      description: regDescription.trim(),
      commissionRatePercent: 10, // Default 10% standard rate
      isVerified: false,
    });

    setRegSuccessMessage(`Store "${regStoreName}" registered! Your account is currently PENDING APPROVAL. An administrator or authorized staff member will verify your business details to activate product uploads.`);
    setRegStoreName('');
    setRegOwnerName('');
    setRegEmail('');
    setRegPhone('');
    setRegCounty('');
    setRegSubcounty('');
    setRegAddress('');
    setRegDescription('');
    setTimeout(() => setRegSuccessMessage(null), 8000);
  };

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentVendor || !isVendorActive) return;
    if (!prodName.trim() || !prodBrand.trim() || prodPrice <= 0) return;

    const newProdSku = `ROH-${prodBrand.trim().toUpperCase().slice(0, 3)}-${Date.now().toString().slice(-4)}`;

    onAddVendorProduct(currentVendor.id, {
      name: prodName.trim(),
      brand: prodBrand.trim(),
      category: prodCategory,
      subcategory: prodSubcategory,
      price: prodPrice,
      originalPrice: prodOriginalPrice > prodPrice ? prodOriginalPrice : undefined,
      discountPercent: prodOriginalPrice > prodPrice ? Math.round(((prodOriginalPrice - prodPrice) / prodOriginalPrice) * 100) : 0,
      rating: 0,
      reviewsCount: 0,
      inStock: prodStock > 0,
      stockUnits: prodStock,
      soldUnits: 0,
      condition: prodCondition,
      images: prodImageUrl.trim() ? [prodImageUrl.trim()] : [],
      description: prodDescription.trim() || `${prodName.trim()} offered by ${currentVendor.storeName}.`,
      specs: {},
      warranty: prodWarranty,
      sku: newProdSku,
      tags: [prodCategory, prodBrand.trim(), currentVendor.storeName],
      vendorId: currentVendor.id,
      vendorName: currentVendor.storeName,
      vendorLocation: `${currentVendor.storeAddress}, ${currentVendor.subcounty}`,
      isVendorApproved: true,
    });

    setProdSuccessMessage(`Product "${prodName}" added to the live Rohal Marketplace under ${currentVendor.storeName}!`);
    setProdName('');
    setProdBrand('');
    setProdDescription('');
    setProdImageUrl('');
    setTimeout(() => setProdSuccessMessage(null), 4000);
    setActiveTab('my_products');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto animate-fade-in">
      <div
        className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 my-auto flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 p-4 sm:p-5 text-white flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center shadow-md">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight">Rohal Multi-Vendor Partner Portal</h2>
                {currentVendor && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                      currentVendor.status === 'active'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                    }`}
                  >
                    {currentVendor.status === 'active' ? 'Active & Approved' : 'Pending Activation'}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400">
                Independent merchant storefronts, product uploads, commissions &amp; order payouts
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Vendor Selector & Action Tabs Bar */}
        <div className="bg-slate-50 border-b border-slate-200 p-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 text-xs flex-shrink-0">
          <div className="flex items-center gap-2">
            <label className="font-bold text-slate-700 whitespace-nowrap flex items-center gap-1">
              <Store className="w-3.5 h-3.5 text-amber-600" />
              <span>{vendors.length > 0 ? 'Select Store:' : 'Merchant Stores:'}</span>
            </label>
            {vendors.length > 0 ? (
              <select
                value={selectedVendorId}
                onChange={(e) => setSelectedVendorId(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.storeName} ({v.status === 'active' ? 'Active' : 'Pending Activation'})
                  </option>
                ))}
              </select>
            ) : (
              <span className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500">
                No registered reseller stores
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Overview &amp; Earnings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('my_products')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                activeTab === 'my_products'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              My Products ({vendorProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('add_product')}
              disabled={!isVendorActive}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                activeTab === 'add_product'
                  ? 'bg-amber-600 text-white'
                  : 'bg-white text-amber-700 border border-amber-300 hover:bg-amber-50'
              }`}
              title={!isVendorActive ? 'Account must be activated by administrator before adding products' : 'Add new product'}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50'
              }`}
            >
              Register New Store
            </button>
          </div>
        </div>

        {/* Scrollable Main Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Status Alert Banner if Pending Activation */}
          {currentVendor && !isVendorActive && activeTab !== 'register' && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 text-amber-900 flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <h4 className="font-extrabold text-sm text-amber-950">
                  Account Activation Pending Authorization
                </h4>
                <p className="leading-relaxed">
                  Your vendor store <strong>{currentVendor.storeName}</strong> has been submitted. As required by marketplace safety guidelines, an <strong>administrator or authorized staff member</strong> must verify your credentials and activate your store before you can add products to the public storefront.
                </p>
                <p className="text-[11px] text-amber-800 font-semibold pt-1">
                  Staff can activate this store immediately in the <strong>Admin Bar &gt; Settings &gt; Vendors &amp; Commission</strong> tab.
                </p>
              </div>
            </div>
          )}

          {/* TAB 1: DASHBOARD & COMMISSIONS */}
          {activeTab === 'dashboard' && !currentVendor && (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-600 space-y-3">
              <Store className="w-10 h-10 mx-auto text-slate-300" />
              <h4 className="font-extrabold text-sm text-slate-900">No Reseller Accounts Registered</h4>
              <p className="max-w-md mx-auto leading-relaxed">
                There are currently no registered vendor storefronts. Apply to become a verified Rohal Marketplace merchant to list products and track commissions.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('register')}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Register New Store</span>
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && currentVendor && (
            <div className="space-y-5">
              {/* Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
                  <span className="text-gray-500 font-bold uppercase text-[10px] block">Active Products</span>
                  <span className="text-xl font-black text-slate-900 mt-0.5 block">{vendorProducts.length}</span>
                  <span className="text-[10px] text-slate-500">Live on Rohal Catalog</span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
                  <span className="text-gray-500 font-bold uppercase text-[10px] block">Gross Sales</span>
                  <span className="text-xl font-black text-slate-900 mt-0.5 block">{formatKSh(vendorGrossSales)}</span>
                  <span className="text-[10px] text-slate-500">{vendorTotalUnits} units sold</span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 shadow-xs">
                  <span className="text-amber-800 font-bold uppercase text-[10px] block flex items-center justify-between">
                    <span>Store Commission</span>
                    <span className="bg-amber-200 text-amber-900 px-1 py-0.2 rounded font-black">{commRate}%</span>
                  </span>
                  <span className="text-xl font-black text-amber-900 mt-0.5 block">{formatKSh(totalCommission)}</span>
                  <span className="text-[10px] text-amber-700">Platform operational fee</span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 shadow-xs">
                  <span className="text-emerald-800 font-bold uppercase text-[10px] block">Net Vendor Payout</span>
                  <span className="text-xl font-black text-emerald-900 mt-0.5 block">{formatKSh(netEarnings)}</span>
                  <span className="text-[10px] text-emerald-700 font-semibold">Payable via M-Pesa</span>
                </div>
              </div>

              {/* Vendor Profile Summary */}
              {currentVendor && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
                  <h4 className="font-extrabold text-slate-900 uppercase tracking-wide text-xs flex items-center gap-2">
                    <Store className="w-4 h-4 text-amber-600" />
                    <span>Store Profile &amp; Location Details</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-slate-700">
                    <p><strong>Owner:</strong> {currentVendor.ownerName}</p>
                    <p><strong>Email:</strong> {currentVendor.ownerEmail}</p>
                    <p><strong>Phone:</strong> {currentVendor.ownerPhone}</p>
                    <p><strong>County:</strong> {currentVendor.county}</p>
                    <p><strong>Subcounty:</strong> {currentVendor.subcounty}</p>
                    <p><strong>Dispatch Address:</strong> {currentVendor.storeAddress}</p>
                  </div>
                  <p className="text-[11px] text-slate-500 italic pt-1">{currentVendor.description}</p>
                </div>
              )}

              {/* Order Sales for this Vendor */}
              <div className="space-y-2">
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wide">
                  Recent Customer Orders for {currentVendor?.storeName}
                </h4>
                {vendorOrders.length === 0 ? (
                  <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-xs text-gray-500">
                    <ShoppingBag className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                    <p>No orders recorded for this store yet. Once customers purchase your items, line items and commission payouts appear here.</p>
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-xl overflow-hidden bg-white text-xs">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                          <th className="p-2.5 font-bold">Order #</th>
                          <th className="p-2.5 font-bold">Customer</th>
                          <th className="p-2.5 font-bold">Destination</th>
                          <th className="p-2.5 font-bold text-center">Units</th>
                          <th className="p-2.5 font-bold text-right">Gross (KSh)</th>
                          <th className="p-2.5 font-bold text-right">Commission ({commRate}%)</th>
                          <th className="p-2.5 font-bold text-right">Net Payout</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {vendorOrders.map(({ order, itemsCount, grossAmount, commissionAmount, netPayout }) => (
                          <tr key={order.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-mono font-bold text-slate-900">{order.orderNumber}</td>
                            <td className="p-2.5">{order.customer.fullName}</td>
                            <td className="p-2.5 text-gray-500">{order.customer.subcounty || order.customer.county}</td>
                            <td className="p-2.5 text-center font-bold">{itemsCount}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatKSh(grossAmount)}</td>
                            <td className="p-2.5 text-right font-mono text-amber-700">-{formatKSh(commissionAmount)}</td>
                            <td className="p-2.5 text-right font-mono font-black text-emerald-700">{formatKSh(netPayout)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MY PRODUCTS */}
          {activeTab === 'my_products' && !currentVendor && (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-600 space-y-3">
              <Package className="w-10 h-10 mx-auto text-slate-300" />
              <h4 className="font-extrabold text-sm text-slate-900">Select or Register a Store</h4>
              <p className="max-w-md mx-auto leading-relaxed">
                Register a merchant store first before managing product listings.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('register')}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Register New Store</span>
              </button>
            </div>
          )}

          {activeTab === 'my_products' && currentVendor && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wide">
                  Products Managed by {currentVendor.storeName}
                </h4>
                {isVendorActive && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('add_product')}
                    className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Product</span>
                  </button>
                )}
              </div>

              {vendorProducts.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-xs text-gray-500 space-y-2">
                  <Package className="w-8 h-8 mx-auto text-gray-300" />
                  <p>You have not added any products under this store yet.</p>
                  {isVendorActive ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('add_product')}
                      className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-4 py-2 rounded-lg font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Upload Your First Product</span>
                    </button>
                  ) : (
                    <p className="text-amber-700 font-semibold">Product additions will unlock once an administrator approves your account.</p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {vendorProducts.map((p) => (
                    <div key={p.id} className="bg-white border border-gray-200 rounded-xl p-3 shadow-xs flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold text-gray-500 uppercase">{p.category}</span>
                          <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                            {p.inStock ? `${p.stockUnits} In Stock` : 'Out of Stock'}
                          </span>
                        </div>
                        <h5 className="font-bold text-slate-900 text-xs line-clamp-2 mb-1">{p.name}</h5>
                        <div className="flex items-baseline gap-2 mb-2">
                          <span className="text-sm font-black text-slate-900">{formatKSh(p.price)}</span>
                          {p.originalPrice && (
                            <span className="text-xs text-gray-400 line-through">{formatKSh(p.originalPrice)}</span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 line-clamp-2">{p.description}</p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
                        <span className="text-[10px] font-mono text-gray-400">{p.sku}</span>
                        {onDeleteVendorProduct && (
                          pendingDeleteProductId === p.id ? (
                            <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteVendorProduct(p.id);
                                  setPendingDeleteProductId(null);
                                }}
                                className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteProductId(null)}
                                className="bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteProductId(p.id)}
                              className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ADD PRODUCT */}
          {activeTab === 'add_product' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                  Add New Product to {currentVendor?.storeName}
                </h4>
                <p className="text-xs text-gray-500">
                  Products are instantly visible on the customer storefront with attribution to your vendor store.
                </p>
              </div>

              {prodSuccessMessage && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-3 rounded-lg text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{prodSuccessMessage}</span>
                </div>
              )}

              <form onSubmit={handleAddProductSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Product Title *</label>
                    <input
                      type="text"
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="Enter full product title and model"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Brand Name *</label>
                    <input
                      type="text"
                      required
                      value={prodBrand}
                      onChange={(e) => setProdBrand(e.target.value)}
                      placeholder="Enter manufacturer or brand name"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Category *</label>
                    <select
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    >
                      <option value="POS Systems & Retail">POS Systems &amp; Retail</option>
                      <option value="Laptops & Computers">Laptops &amp; Computers</option>
                      <option value="Computer Accessories">Computer Accessories</option>
                      <option value="Smartphones & Tablets">Smartphones &amp; Tablets</option>
                      <option value="Networking & CCTV">Networking &amp; CCTV</option>
                      <option value="Power & UPS">Power &amp; UPS</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Selling Price (KSh) *</label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={prodPrice || ''}
                      placeholder="Enter selling price"
                      onChange={(e) => setProdPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Original Price (KSh, optional for discount badge)</label>
                    <input
                      type="number"
                      min={0}
                      value={prodOriginalPrice || ''}
                      placeholder="Optional previous price"
                      onChange={(e) => setProdOriginalPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Stock Units Available *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={prodStock}
                      onChange={(e) => setProdStock(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Condition *</label>
                    <select
                      value={prodCondition}
                      onChange={(e) => setProdCondition(e.target.value as any)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    >
                      <option value="Brand New">Brand New</option>
                      <option value="Certified Refurbished">Certified Refurbished</option>
                      <option value="Open Box">Open Box</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Product Image URL</label>
                    <input
                      type="url"
                      value={prodImageUrl}
                      onChange={(e) => setProdImageUrl(e.target.value)}
                      placeholder="https://... hosted picture link"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Product Description</label>
                    <textarea
                      rows={3}
                      value={prodDescription}
                      onChange={(e) => setProdDescription(e.target.value)}
                      placeholder="Describe features, ports, specifications and applications..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveTab('my_products')}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Publish Product to Store</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: REGISTER NEW VENDOR STORE */}
          {activeTab === 'register' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="font-extrabold text-slate-900 text-sm uppercase tracking-wide">
                  Register as a Merchant on Rohal Marketplace
                </h4>
                <p className="text-xs text-gray-500">
                  Join Kenya's premier tech marketplace. Accounts require administrator review before product uploads are activated.
                </p>
              </div>

              {regSuccessMessage && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-4 rounded-xl text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-950">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    <span>Registration Application Received!</span>
                  </div>
                  <p className="leading-relaxed">{regSuccessMessage}</p>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Store / Business Name *</label>
                    <input
                      type="text"
                      required
                      value={regStoreName}
                      onChange={(e) => setRegStoreName(e.target.value)}
                      placeholder="Enter your business or store name"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Owner / Manager Full Name *</label>
                    <input
                      type="text"
                      required
                      value={regOwnerName}
                      onChange={(e) => setRegOwnerName(e.target.value)}
                      placeholder="Enter owner or manager full name"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Business Email Address *</label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="business@yourdomain.co.ke"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Official Phone (Kenyan format) *</label>
                    <input
                      type="text"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="e.g. +254 7XX XXX XXX"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">County *</label>
                    <select
                      required
                      value={regCounty}
                      onChange={(e) => {
                        const newCounty = e.target.value;
                        setRegCounty(newCounty);
                        const subs = getSubcountiesForCounty(newCounty);
                        setRegSubcounty(subs[0] || '');
                      }}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">-- Select County (47 Counties) --</option>
                      {KENYAN_COUNTIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Subcounty / Town *</label>
                    <select
                      required
                      disabled={!regCounty}
                      value={regSubcounty}
                      onChange={(e) => setRegSubcounty(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <option value="">
                        {!regCounty ? '-- First Select County --' : '-- Select Subcounty / Town --'}
                      </option>
                      {availableSubcounties.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Physical Store / Office Address *</label>
                    <input
                      type="text"
                      required
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder="Building name, floor, shop number, street / town"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Store Description &amp; Product Specialization</label>
                    <textarea
                      rows={3}
                      value={regDescription}
                      onChange={(e) => setRegDescription(e.target.value)}
                      placeholder="Describe what tech products, accessories, hardware or software your store sells..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-[11px] text-slate-600 leading-relaxed">
                  <strong>Terms &amp; Commission Notice:</strong> Stores operate under a standardized marketplace commission model (typically 8% - 12% on completed sales). Accounts must be reviewed and activated by store staff before products appear on the public marketplace.
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Submit Store for Administrator Review</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 text-center text-gray-500 text-[11px] flex-shrink-0">
          Rohal Technologies Multi-Vendor Platform • Eldoret, Kenya • Verified Merchants Only
        </div>
      </div>
    </div>
  );
};
