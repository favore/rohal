import React, { useState, useEffect } from 'react';
import {
  X,
  Sliders,
  Store,
  Truck,
  FileText,
  Save,
  Check,
  ShieldCheck,
  Search,
  Globe,
  Share2,
  Sparkles,
  ExternalLink,
  Eye,
  RefreshCw,
  Copy,
  Info,
  Mail,
  Users,
  Download,
  Tag,
  Puzzle,
  Package,
  FileSpreadsheet,
  Plus,
  Layers,
  Award,
  Megaphone,
  Wrench,
  Bell,
  Smartphone,
  LogOut,
  Server,
  Palette,
  Image,
  MessageCircle,
  Phone,
} from 'lucide-react';
import {
  SystemSettings,
  StaffUser,
  NewsletterSubscriber,
  Product,
  TaxonomyConfig,
  LoyaltyConfig,
  PromotionsConfig,
  StoreServiceItem,
  VendorStore,
  VendorStatus,
  Coupon,
  Order,
} from '../types';
import { applyDynamicMetaTags, auditSeoSettings } from '../utils/seo';
import {
  DEFAULT_EMAIL_NOTIFICATIONS_CONFIG,
  resolveEmailNotificationsConfig,
} from '../utils/orderEmailNotifications';
import { AdminPluginsTab } from './AdminPluginsTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminTaxonomyTab } from './admin/AdminTaxonomyTab';
import { AdminPromotionsTab } from './admin/AdminPromotionsTab';
import { AdminLoyaltyTab } from './admin/AdminLoyaltyTab';
import { AdminServicesTab } from './admin/AdminServicesTab';
import { AdminStaffTab } from './admin/AdminStaffTab';
import { AdminLogisticsTab } from './admin/AdminLogisticsTab';
import { AdminCpanelTab } from './admin/AdminCpanelTab';
import { AdminEmailNotificationsSection } from './admin/AdminEmailNotificationsSection';
import { AdminVendorsTab } from './admin/AdminVendorsTab';
import { AdminCouponsTab } from './admin/AdminCouponsTab';
import { AdminMpesaTab } from './admin/AdminMpesaTab';
import { DEFAULT_LOYALTY_CONFIG } from '../data/defaultConfig';

export type SettingsTab =
  | 'products'
  | 'vendors'
  | 'coupons'
  | 'taxonomy'
  | 'promotions'
  | 'loyalty'
  | 'services'
  | 'staff'
  | 'plugins'
  | 'mpesa'
  | 'seo'
  | 'store'
  | 'logistics'
  | 'cpanel'
  | 'tax'
  | 'marketing'
  | 'notifications'
  | 'operational';

export interface AdminSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings?: SystemSettings;
  initialSettings?: SystemSettings;
  onSaveSettings: (newSettings: SystemSettings) => void;
  staffUser?: StaffUser;
  staffToken?: string;
  orders?: Order[];
  newsletterSubscribers?: NewsletterSubscriber[];
  initialTab?: SettingsTab;
  onOpenUploadProducts?: () => void;
  vendors?: VendorStore[];
  onUpdateVendorStatus?: (vendorId: string, newStatus: VendorStatus, approvedBy?: string) => void;
  onUpdateVendorCommission?: (vendorId: string, commissionPercent: number) => void;
  onDeleteVendor?: (vendorId: string) => void;
  coupons?: Coupon[];
  onSaveCoupon?: (coupon: Coupon) => void;
  onDeleteCoupon?: (couponId: string) => void;
  onOpenAddProduct?: () => void;
  products?: Product[];
  onSelectProductToEdit?: (product: Product) => void;
  onDeleteProduct?: (id: string) => void;
  onSeedFromWordPress?: () => void;
  taxonomyConfig?: TaxonomyConfig;
  onSaveTaxonomy?: (taxonomy: TaxonomyConfig) => void;
  loyaltyConfig?: LoyaltyConfig;
  onSaveLoyalty?: (loyalty: LoyaltyConfig) => void;
  promotionsConfig?: PromotionsConfig;
  onSavePromotions?: (promotions: PromotionsConfig) => void;
  servicesList?: StoreServiceItem[];
  onSaveServices?: (services: StoreServiceItem[]) => void;
  staffList?: StaffUser[];
  onSaveStaff?: (user: Partial<StaffUser> & { password?: string }) => void;
  onDeleteStaff?: (id: string) => void;
  onApproveStaff?: (id: string) => void;
  onRejectStaff?: (id: string) => void;
  onUpdateStaffPassword?: (id: string, password: string) => void;
  onOpenMpesaApi?: () => void;
  onLogoutStaff?: () => void;
  onModerateReview?: (
    productId: string,
    reviewId: string,
    status: 'published' | 'pending' | 'rejected'
  ) => void;
  onDeleteReview?: (productId: string, reviewId: string) => void;
}

const SEO_PRESETS = [
  {
    name: 'Rohal Tech Standard (Laptops & Electronics)',
    title: 'Rohal Online - Kenya Tech, Laptops & POS Electronics',
    description:
      'A premier Kenyan e-commerce platform mirroring Rohal Technologies catalog with Jumia-inspired layout, advanced search filtering, Kenyan Shillings pricing, and Lipa na M-Pesa integration.',
    keywords:
      'laptops kenya, refurbished hp elitebook, dell latitude eldoret, mpesa electronics, jumia kenya laptops, pos machine kenya, cheap laptops nairobi',
    ogTitle: 'Rohal Online - Premium Laptops & Electronics Kenya',
    ogDescription:
      'Shop quality refurbished HP, Dell, Lenovo laptops, thermal receipt printers, and barcode scanners. Delivery across all 47 counties with Lipa na M-Pesa.',
  },
  {
    name: 'High-Conversion Deals & Refurbished Laptops',
    title: 'Buy Cheap Refurbished Laptops in Kenya | Rohal Online (M-Pesa)',
    description:
      'Get verified refurbished HP, Dell, ThinkPad laptops with 1-year warranty. Fast delivery to Nairobi, Eldoret, Kisumu, Mombasa. Pay securely via Lipa na M-Pesa.',
    keywords:
      'cheap laptops kenya, refurbished laptops eldoret, ex-uk laptops nairobi, buy laptop mpesa, best laptop deals kenya, hp elitebook core i5 i7',
    ogTitle: 'Best Refurbished Laptop Deals in Kenya - Rohal Online',
    ogDescription:
      'Verified refurbished HP, Dell, and Lenovo laptops with 1-year warranty. Doorstep and pickup station delivery across Kenya. Order with Lipa na M-Pesa.',
  },
  {
    name: 'Eldoret & Rift Valley Tech Headquarters',
    title: 'Rohal Technologies Eldoret - Tarita Centre 4th Floor | Tech & Electronics',
    description:
      'Visit Rohal Technologies at Tarita Centre, 4th Floor Rm 33, Eldoret or order online for prompt delivery across Eldoret, Kitale, Nakuru, and all 47 Kenyan counties.',
    keywords:
      'laptops eldoret, computer shop eldoret, tarita centre eldoret, rohal technologies eldoret, electronics eldoret town, laptop repair and sales rift valley',
    ogTitle: 'Rohal Technologies Eldoret - Computer & Electronics Store',
    ogDescription:
      'Tarita Centre 4th Floor Rm 33, Eldoret. Quality laptops, POS hardware, and accessories with doorstep and pickup station delivery.',
  },
  {
    name: 'Business POS Hardware & Retail Systems',
    title: 'POS Systems, Thermal Receipt Printers & Barcode Scanners Kenya | Rohal',
    description:
      'Complete point-of-sale hardware in Kenya: 58mm/80mm thermal receipt printers, 1D/2D wireless barcode scanners, cash drawers, and touch POS terminals for shops & restaurants.',
    keywords:
      'pos systems kenya, thermal receipt printer nairobi, barcode scanner eldoret, retail pos machine, restaurant pos kenya, cash drawer e-tims',
    ogTitle: 'POS Hardware & Retail Solutions Kenya - Rohal Technologies',
    ogDescription:
      'Equip your supermarket, chemist, or retail store with heavy-duty thermal receipt printers, wireless barcode scanners, and e-TIMS compliant POS systems.',
  },
];

export const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  initialSettings,
  onSaveSettings,
  staffUser,
  staffToken,
  orders = [],
  newsletterSubscribers = [],
  initialTab = 'products',
  onOpenUploadProducts,
  onOpenAddProduct,
  vendors = [],
  onUpdateVendorStatus,
  onUpdateVendorCommission,
  onDeleteVendor,
  coupons = [],
  onSaveCoupon,
  onDeleteCoupon,
  products = [],
  onSelectProductToEdit,
  onDeleteProduct,
  onSeedFromWordPress,
  taxonomyConfig,
  onSaveTaxonomy,
  loyaltyConfig,
  onSaveLoyalty,
  promotionsConfig,
  onSavePromotions,
  servicesList,
  onSaveServices,
  staffList,
  onSaveStaff,
  onDeleteStaff,
  onApproveStaff,
  onRejectStaff,
  onUpdateStaffPassword,
  onOpenMpesaApi,
  onLogoutStaff,
  onModerateReview,
  onDeleteReview,
}) => {
  const currentSettings = initialSettings || settings;

  const [formData, setFormData] = useState<SystemSettings>({
    storeName: 'Rohal Technologies Ltd',
    tagline: 'Premium Laptops, POS Systems & Electronics in Kenya',
    currency: 'KSh',
    phone1: '+254 735 576 324',
    phone2: '+254 791 972 139',
    phone3: '+256 744 067 141',
    email: 'info@rohal.co.ke',
    address: 'Tarita Centre, 4th Floor Rm 33, Eldoret, Kenya',
    workingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
    defaultPickupFee: 250,
    defaultDoorstepFee: 500,
    freeDeliveryThreshold: 50000,
    kraEtiMSNumber: 'P051849204Z',
    taxRatePercent: 16,
    enableCustomerOrderTracking: true,
    enableStockAlerts: true,
    enableOrderEmailNotifications: true,
    emailNotificationsConfig: DEFAULT_EMAIL_NOTIFICATIONS_CONFIG,
    seoTitle: 'Rohal Online - Kenya Tech, Laptops & POS Electronics',
    seoDescription:
      'A premier Kenyan e-commerce platform mirroring Rohal Technologies catalog with Jumia-inspired layout, advanced search filtering, Kenyan Shillings pricing, and Lipa na M-Pesa integration.',
    ogTitle: 'Rohal Online - Premium Laptops & Electronics Kenya',
    ogDescription:
      'Shop quality refurbished HP, Dell, Lenovo laptops, thermal receipt printers, and barcode scanners. Delivery across all 47 counties with Lipa na M-Pesa.',
    ogImage: '/rohal-logo.jpg',
    twitterCard: 'summary_large_image',
    canonicalUrl: 'https://rohal.co.ke',
    metaRobots: 'index, follow',
    ...currentSettings,
    metaKeywords:
      currentSettings?.metaKeywords ??
      currentSettings?.seoKeywords ??
      'laptops kenya, refurbished hp elitebook, dell latitude eldoret, mpesa electronics, jumia kenya laptops, pos machine kenya, cheap laptops nairobi',
    seoKeywords:
      currentSettings?.seoKeywords ??
      currentSettings?.metaKeywords ??
      'laptops kenya, refurbished hp elitebook, dell latitude eldoret, mpesa electronics, jumia kenya laptops, pos machine kenya, cheap laptops nairobi',
  });

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab || 'products');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [previewTab, setPreviewTab] = useState<'google' | 'social'>('google');
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (currentSettings) {
      setFormData((prev) => {
        const resolvedKeywords =
          currentSettings.metaKeywords ??
          currentSettings.seoKeywords ??
          prev.metaKeywords ??
          prev.seoKeywords;
        return {
          ...prev,
          ...currentSettings,
          seoTitle: currentSettings.seoTitle ?? prev.seoTitle,
          seoDescription: currentSettings.seoDescription ?? prev.seoDescription,
          seoKeywords: resolvedKeywords,
          metaKeywords: resolvedKeywords,
          ogTitle: currentSettings.ogTitle ?? prev.ogTitle,
          ogDescription: currentSettings.ogDescription ?? prev.ogDescription,
          ogImage: currentSettings.ogImage ?? prev.ogImage,
          canonicalUrl: currentSettings.canonicalUrl ?? prev.canonicalUrl,
        };
      });
    }
  }, [currentSettings]);

  if (!isOpen) return null;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    const resolvedKeywords = formData.metaKeywords ?? formData.seoKeywords ?? '';
    const updatedSettings: SystemSettings = {
      ...formData,
      metaKeywords: resolvedKeywords,
      seoKeywords: resolvedKeywords,
    };
    setFormData(updatedSettings);
    onSaveSettings(updatedSettings);
    // Dynamically apply to active document head immediately
    applyDynamicMetaTags(updatedSettings);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  const handleApplyPreset = (preset: (typeof SEO_PRESETS)[0]) => {
    setFormData((prev) => ({
      ...prev,
      seoTitle: preset.title,
      seoDescription: preset.description,
      seoKeywords: preset.keywords,
      metaKeywords: preset.keywords,
      ogTitle: preset.ogTitle,
      ogDescription: preset.ogDescription,
    }));
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNotification(label);
    setTimeout(() => setCopiedNotification(null), 1800);
  };

  const audit = auditSeoSettings(
    formData.seoTitle || '',
    formData.seoDescription || '',
    formData.metaKeywords ?? formData.seoKeywords ?? '',
    formData.ogImage
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col my-auto border border-gray-200">
        {/* Modal Top Bar */}
        <div className="bg-slate-950 text-white px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-black shadow-md flex-shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white">Rohal Admin Settings &amp; Manager</h2>
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] px-2 py-0.5 rounded font-mono font-bold">
                  v3.0 Live
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                Authorized: {staffUser?.name || 'Admin'} ({staffUser?.roleTitle || 'Chief Administrator'})
              </p>
            </div>
          </div>

          {/* Quick Action Buttons for High Accessibility */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (onOpenAddProduct) onOpenAddProduct();
                else setActiveTab('products');
              }}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
              title="Add New Single Product"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (onOpenUploadProducts) onOpenUploadProducts();
                else setActiveTab('products');
              }}
              className="bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
              title="Bulk CSV Product Upload"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Upload CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className="bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
              title="Automated Email Notifications for Order Status Changes"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Order Emails</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('plugins')}
              className="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
              title="Manage Plugins & Integrations"
            >
              <Puzzle className="w-3.5 h-3.5" />
              <span>Plugins</span>
            </button>

            {onLogoutStaff && (
              <button
                type="button"
                id="admin-modal-logout-btn"
                onClick={() => {
                  onClose();
                  onLogoutStaff();
                }}
                className="bg-rose-700 hover:bg-rose-800 text-white border border-rose-600 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                title="Log Out Staff Account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-1"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="bg-slate-900 px-3 sm:px-5 pt-2 flex items-center gap-1 border-b border-slate-800 overflow-x-auto flex-shrink-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'products'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-amber-500" />
            <span>Products</span>
            <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
              Catalog
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('vendors')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'vendors'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Store className="w-3.5 h-3.5 text-amber-400" />
            <span>Vendors &amp; Commission</span>
            {vendors.filter((v) => v.status === 'pending_approval').length > 0 && (
              <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-1.5 py-0.2 rounded-full">
                {vendors.filter((v) => v.status === 'pending_approval').length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('coupons')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'coupons'
                ? 'bg-white text-slate-900 border-emerald-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Tag className="w-3.5 h-3.5 text-emerald-400" />
            <span>Coupons &amp; Discounts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('taxonomy')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'taxonomy'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-amber-500" />
            <span>Categories &amp; Brands</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('promotions')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'promotions'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5 text-emerald-400" />
            <span>Promotions &amp; Vouchers</span>
          </button>

          <button
            type="button"
            id="admin-tab-loyalty-settings"
            onClick={() => setActiveTab('loyalty')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'loyalty'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>Loyalty Settings</span>
            <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
              Points
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('services')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'services'
                ? 'bg-white text-slate-900 border-[#0052cc] shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-indigo-400" />
            <span>Services &amp; Leads</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'staff'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-sky-400" />
            <span>Staff Accounts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('plugins')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'plugins'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Puzzle className="w-3.5 h-3.5 text-sky-400" />
            <span>Plugins</span>
            <span className="bg-sky-100 text-sky-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
              Hub
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('mpesa')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'mpesa'
                ? 'bg-white text-emerald-950 border-emerald-500 shadow-xs'
                : 'text-emerald-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
            title="Configure Safaricom Daraja Lipa na M-Pesa Consumer Key, Secret & Passkey"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span>M-Pesa Gateway</span>
            <span className="bg-emerald-900/80 text-emerald-300 border border-emerald-600 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
              Daraja
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('seo')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'seo'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Search className="w-3.5 h-3.5 text-amber-500" />
            <span>SEO &amp; Meta</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'store'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Store className="w-3.5 h-3.5 text-blue-400" />
            <span>Store, Logo &amp; Colors</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logistics')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'logistics'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Truck className="w-3.5 h-3.5 text-sky-400" />
            <span>Logistics &amp; 47 Counties</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cpanel')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'cpanel'
                ? 'bg-[#0052cc] text-white border-white shadow-xs font-black'
                : 'text-blue-300 hover:text-white hover:bg-slate-800 border-transparent bg-blue-500/10'
            }`}
          >
            <Server className="w-3.5 h-3.5 text-orange-400" />
            <span>cPanel &amp; Production Deploy</span>
            <span className="text-[9px] bg-emerald-500 text-slate-900 font-black px-1.5 py-0.2 rounded-full uppercase">
              Live
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tax')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'tax'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>KRA e-TIMS Tax</span>
          </button>

          <button
            id="admin-tab-marketing"
            type="button"
            onClick={() => setActiveTab('marketing')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'marketing'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-rose-400" />
            <span>Marketing</span>
            {newsletterSubscribers.length > 0 && (
              <span className="bg-rose-100 text-rose-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
                {newsletterSubscribers.length}
              </span>
            )}
          </button>

          <button
            id="admin-tab-notifications"
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'notifications'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <Bell className="w-3.5 h-3.5 text-emerald-400" />
            <span>Email Notifications</span>
            <span className="text-[10px] font-mono text-emerald-400 tabular-nums">
              {resolveEmailNotificationsConfig(formData).enabled ? 'On' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('operational')}
            className={`px-3 py-2 rounded-t-lg text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'operational'
                ? 'bg-white text-slate-900 border-amber-500 shadow-xs'
                : 'text-gray-300 hover:text-white hover:bg-slate-800 border-transparent'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
            <span>Controls</span>
          </button>
        </div>

        {/* Modal Body Container */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 text-xs">
          {savedSuccess && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-3 rounded-lg flex items-center gap-2.5 shadow-xs animate-in fade-in">
              <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <div>
                <p className="font-extrabold text-xs">Settings &amp; Meta Tags Saved Successfully!</p>
                <p className="text-[11px] text-emerald-700">
                  Updated browser document title, Open Graph properties, and meta tags dynamically in head.
                </p>
              </div>
            </div>
          )}

          {copiedNotification && (
            <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-3 py-1.5 rounded shadow-lg text-[11px] font-bold animate-in fade-in">
              {copiedNotification} copied to clipboard!
            </div>
          )}

          {/* ==================================================================== */}
          {/* TAB: UPLOAD & ADD PRODUCTS */}
          {/* ==================================================================== */}
          {activeTab === 'products' && (
            <AdminProductsTab
              products={products}
              onOpenUploadProducts={onOpenUploadProducts}
              onOpenAddProduct={onOpenAddProduct}
              onSelectProductToEdit={onSelectProductToEdit}
              onDeleteProduct={onDeleteProduct}
              onSeedFromWordPress={onSeedFromWordPress}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: VENDORS & MULTI-VENDOR COMMISSION */}
          {/* ==================================================================== */}
          {activeTab === 'vendors' && (
            <AdminVendorsTab
              vendors={vendors}
              onUpdateVendorStatus={onUpdateVendorStatus || (() => {})}
              onUpdateVendorCommission={onUpdateVendorCommission || (() => {})}
              onDeleteVendor={onDeleteVendor}
              staffUser={staffUser}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: COUPONS & STORE DISCOUNTS */}
          {/* ==================================================================== */}
          {activeTab === 'coupons' && (
            <AdminCouponsTab
              coupons={coupons}
              onSaveCoupon={onSaveCoupon || (() => {})}
              onDeleteCoupon={onDeleteCoupon || (() => {})}
              staffUser={staffUser}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: TAXONOMY (CATEGORIES & BRANDS) */}
          {/* ==================================================================== */}
          {activeTab === 'taxonomy' && taxonomyConfig && onSaveTaxonomy && (
            <AdminTaxonomyTab
              taxonomy={taxonomyConfig}
              onSave={onSaveTaxonomy}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: PROMOTIONS & VOUCHERS */}
          {/* ==================================================================== */}
          {activeTab === 'promotions' && promotionsConfig && onSavePromotions && (
            <AdminPromotionsTab
              promotions={promotionsConfig}
              onSave={onSavePromotions}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: LOYALTY SETTINGS / REWARDS PROGRAM */}
          {/* ==================================================================== */}
          {activeTab === 'loyalty' && (
            <AdminLoyaltyTab
              loyaltyConfig={loyaltyConfig || DEFAULT_LOYALTY_CONFIG}
              onSave={(updated) => {
                if (onSaveLoyalty) {
                  onSaveLoyalty(updated);
                }
              }}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: STORE SERVICES & COURSES */}
          {/* ==================================================================== */}
          {activeTab === 'services' && servicesList && onSaveServices && (
            <AdminServicesTab
              services={servicesList}
              onSave={onSaveServices}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: STAFF ACCOUNTS */}
          {/* ==================================================================== */}
          {activeTab === 'staff' && staffList && onSaveStaff && onDeleteStaff && (
            <AdminStaffTab
              staffList={staffList}
              onSaveStaff={onSaveStaff}
              onDeleteStaff={onDeleteStaff}
              onApproveStaff={onApproveStaff}
              onRejectStaff={onRejectStaff}
              onUpdateStaffPassword={onUpdateStaffPassword}
              currentStaffEmail={staffUser?.email}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: PLUGINS & INTEGRATIONS HUB */}
          {/* ==================================================================== */}
          {activeTab === 'plugins' && (
            <AdminPluginsTab
              onNotify={(msg) => setCopiedNotification(msg)}
              siteUrl={formData.canonicalUrl}
              products={products}
              onModerateReview={onModerateReview}
              onDeleteReview={onDeleteReview}
              systemSettings={formData}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: SAFARICOM DARAJA M-PESA GATEWAY */}
          {/* ==================================================================== */}
          {activeTab === 'mpesa' && (
            <AdminMpesaTab
              staffToken={staffToken}
              onOpenExternalModal={onOpenMpesaApi}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: SEO & DYNAMIC META TAG MANAGER */}
          {/* ==================================================================== */}
          {activeTab === 'seo' && (
            <div className="space-y-5">
              {/* Top Banner with Audit Score */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-4 rounded-xl border border-slate-700 shadow-md">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Search className="w-4 h-4 text-amber-400" />
                      <h3 className="font-extrabold text-sm text-white">Dynamic Meta Tag &amp; SEO Engine</h3>
                    </div>
                    <p className="text-[11px] text-gray-300 mt-1">
                      Configure page titles, descriptions, and Open Graph tags for search engines (Google, Bing) and
                      social shares (WhatsApp, Twitter/X, Facebook).
                    </p>
                  </div>

                  {/* SEO Health Score */}
                  <div className="bg-slate-950/80 px-4 py-2 rounded-lg border border-slate-700 flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-gray-400">SEO Health Score</div>
                      <div className="text-lg font-black text-amber-400">{audit.scorePercent}%</div>
                    </div>
                    <div className="w-9 h-9 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-400 font-black text-xs">
                      {audit.scorePercent >= 80 ? 'A+' : audit.scorePercent >= 60 ? 'B' : 'C'}
                    </div>
                  </div>
                </div>
              </div>

              {/* SERP Search Engine Snippet Preview Box */}
              <div className="bg-slate-50 border border-gray-300 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-slate-700" />
                    <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wide">
                      Live Search Engine &amp; Social Preview
                    </span>
                  </div>

                  <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-gray-200 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPreviewTab('google')}
                      className={`px-2.5 py-1 rounded font-bold cursor-pointer transition-colors ${
                        previewTab === 'google' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-gray-600 hover:text-slate-900'
                      }`}
                    >
                      Google SERP
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('social')}
                      className={`px-2.5 py-1 rounded font-bold cursor-pointer transition-colors ${
                        previewTab === 'social' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-gray-600 hover:text-slate-900'
                      }`}
                    >
                      Social Share (WhatsApp / FB)
                    </button>
                  </div>
                </div>

                {previewTab === 'google' ? (
                  /* Google SERP Search Preview Card */
                  <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-xs space-y-1.5 font-sans">
                    <div className="flex items-center gap-2 text-[12px] text-gray-700">
                      <div className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center text-[10px] text-white font-black">
                        R
                      </div>
                      <div className="truncate">
                        <span className="font-medium text-gray-800">
                          {formData.canonicalUrl || 'https://rohal.co.ke'}
                        </span>
                        <span className="text-gray-400"> › shop › laptops-kenya</span>
                      </div>
                    </div>

                    <h4 className="text-[17px] leading-snug font-semibold text-[#1a0dab] hover:underline cursor-pointer break-words">
                      {formData.seoTitle || `${formData.storeName} - ${formData.tagline}`}
                    </h4>

                    <p className="text-[13px] text-[#4d5156] leading-relaxed break-words">
                      {formData.seoDescription ||
                        'Buy quality refurbished laptops, thermal receipt printers and point of sale accessories in Kenya. Eldoret pickup and nationwide delivery.'}
                    </p>

                    {/* Sitelinks preview */}
                    <div className="pt-2 flex flex-wrap gap-2 text-[11px] text-[#1a0dab]">
                      <span className="bg-gray-50 border border-gray-200 px-2 py-0.5 rounded">
                        Refurbished HP EliteBooks
                      </span>
                      <span className="bg-gray-50 border border-gray-200 px-2 py-0.5 rounded">
                        Dell Latitude Laptops
                      </span>
                      <span className="bg-gray-50 border border-gray-200 px-2 py-0.5 rounded">
                        Lipa na M-Pesa Checkout
                      </span>
                      <span className="bg-gray-50 border border-gray-200 px-2 py-0.5 rounded">
                        Eldoret Pickup Station
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Social Share Card Preview (WhatsApp / Facebook / Twitter) */
                  <div className="bg-white rounded-lg border border-gray-300 shadow-xs overflow-hidden max-w-md">
                    {formData.ogImage ? (
                      <div className="h-44 bg-gray-100 overflow-hidden relative border-b border-gray-200">
                        <img
                          src={formData.ogImage}
                          alt="Open Graph Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        <span className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          rohal.co.ke
                        </span>
                      </div>
                    ) : null}
                    <div className="p-3 bg-[#f0f2f5] space-y-1">
                      <div className="text-[10px] uppercase font-bold text-gray-500">
                        {formData.storeName || 'Rohal Technologies'}
                      </div>
                      <div className="font-bold text-[13px] text-slate-900 leading-tight">
                        {formData.ogTitle || formData.seoTitle || formData.storeName}
                      </div>
                      <div className="text-[11px] text-gray-600 line-clamp-2 leading-relaxed">
                        {formData.ogDescription || formData.seoDescription}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick SEO Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-gray-700 font-extrabold flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Quick Pre-Engineered Kenyan SEO Presets</span>
                  </label>
                  <span className="text-[11px] text-gray-400">Click a preset to populate optimal tags</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SEO_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="text-left p-2.5 rounded-lg border border-gray-200 hover:border-amber-400 hover:bg-amber-50/40 transition-colors cursor-pointer group"
                    >
                      <div className="font-bold text-slate-900 group-hover:text-amber-700 text-xs flex items-center justify-between">
                        <span>{preset.name}</span>
                        <span className="text-[10px] bg-gray-100 group-hover:bg-amber-200 text-gray-700 px-1.5 py-0.5 rounded">
                          Apply
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">{preset.title}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Input 1: Page Title Tag */}
              <div className="space-y-1.5 bg-white p-4 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between">
                  <label className="text-slate-900 font-extrabold flex items-center gap-1 text-xs">
                    <span>1. Page Title Tag (`&lt;title&gt;` &amp; Primary Search Headline)</span>
                    <span className="text-rose-500 font-black">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                        audit.titleStatus === 'optimal'
                          ? 'bg-emerald-100 text-emerald-800'
                          : audit.titleStatus === 'short'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {(formData.seoTitle || '').length} / 60 chars ({audit.titleStatus})
                    </span>
                  </div>
                </div>

                <input
                  type="text"
                  value={formData.seoTitle || ''}
                  onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })}
                  placeholder="e.g. Rohal Online - Kenya Tech, Laptops & POS Electronics"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-1 focus:ring-amber-500 focus:outline-none text-xs font-semibold text-slate-900"
                />

                {/* Variable Injection Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                  <span className="text-gray-400 font-bold">Quick Insert:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        seoTitle: `${formData.seoTitle || ''} | Rohal Technologies`,
                      })
                    }
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-0.5 rounded cursor-pointer"
                  >
                    + Store Name
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        seoTitle: `${formData.seoTitle || ''} in Kenya`,
                      })
                    }
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-0.5 rounded cursor-pointer"
                  >
                    + "in Kenya"
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        seoTitle: `${formData.seoTitle || ''} | Lipa na M-Pesa`,
                      })
                    }
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-0.5 rounded cursor-pointer"
                  >
                    + "Lipa na M-Pesa"
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        seoTitle: `${formData.seoTitle || ''} - Eldoret Tarita Centre`,
                      })
                    }
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-0.5 rounded cursor-pointer"
                  >
                    + "Eldoret Tarita"
                  </button>
                </div>
              </div>

              {/* Input 2: Meta Description */}
              <div className="space-y-1.5 bg-white p-4 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between">
                  <label className="text-slate-900 font-extrabold flex items-center gap-1 text-xs">
                    <span>2. Meta Description Tag (`&lt;meta name="description"&gt;`)</span>
                    <span className="text-rose-500 font-black">*</span>
                  </label>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      audit.descStatus === 'optimal'
                        ? 'bg-emerald-100 text-emerald-800'
                        : audit.descStatus === 'short'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {(formData.seoDescription || '').length} / 160 chars ({audit.descStatus})
                  </span>
                </div>

                <textarea
                  rows={3}
                  value={formData.seoDescription || ''}
                  onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value })}
                  placeholder="Enter a compelling 120-160 character description including keywords like laptops, Kenya, M-Pesa, delivery, and Eldoret pickup..."
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:border-amber-500 focus:ring-1 focus:ring-amber-500 focus:outline-none text-xs leading-relaxed text-slate-900"
                />
                <p className="text-[11px] text-gray-500">
                  Google displays approximately 155-160 characters in search results. Make it action-oriented with a
                  clear call to action.
                </p>
              </div>

              {/* Input 3: Meta Keywords */}
              <div className="space-y-1.5 bg-white p-4 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between">
                  <label htmlFor="seo-meta-keywords" className="text-slate-900 font-extrabold text-xs">
                    3. Meta Keywords (`&lt;meta name="keywords"&gt;`)
                  </label>
                  <span className="text-[10px] font-mono text-gray-500">
                    {audit.keywordsCount} keyword tags
                  </span>
                </div>

                <input
                  id="seo-meta-keywords"
                  type="text"
                  value={formData.metaKeywords ?? formData.seoKeywords ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      metaKeywords: e.target.value,
                      seoKeywords: e.target.value,
                    })
                  }
                  placeholder="Comma-separated keywords (e.g. laptops kenya, refurbished hp, dell latitude, pos machines)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:outline-none text-xs font-medium text-slate-800"
                />

                {/* Quick Keyword Suggestions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                  <span className="text-gray-400 font-bold">Suggestions:</span>
                  {[
                    'laptops kenya',
                    'refurbished hp elitebook',
                    'dell latitude eldoret',
                    'mpesa electronics',
                    'pos machine kenya',
                    'jumia kenya laptops',
                  ].map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => {
                        const current = formData.metaKeywords ?? formData.seoKeywords ?? '';
                        if (!current.includes(kw)) {
                          const nextKeywords = current ? `${current}, ${kw}` : kw;
                          setFormData({
                            ...formData,
                            metaKeywords: nextKeywords,
                            seoKeywords: nextKeywords,
                          });
                        }
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded cursor-pointer"
                    >
                      + {kw}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input 4: Open Graph & Social Sharing */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between border-b border-gray-200 pb-1.5">
                  <h4 className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>4. Open Graph (og:title, og:description, og:image) for WhatsApp &amp; Facebook</span>
                  </h4>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        ogTitle: formData.seoTitle,
                        ogDescription: formData.seoDescription,
                      })
                    }
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Copy from SEO Title &amp; Description</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Open Graph Title (`og:title`)</label>
                    <input
                      type="text"
                      value={formData.ogTitle || ''}
                      onChange={(e) => setFormData({ ...formData, ogTitle: e.target.value })}
                      placeholder="Title when link is shared in WhatsApp or Facebook"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:outline-none bg-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">
                      Open Graph Image URL (`og:image`)
                    </label>
                    <input
                      type="url"
                      value={formData.ogImage || ''}
                      onChange={(e) => setFormData({ ...formData, ogImage: e.target.value })}
                      placeholder="https://rohal.co.ke/banner-1200x630.jpg"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:outline-none bg-white text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">
                    Open Graph Description (`og:description`)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.ogDescription || ''}
                    onChange={(e) => setFormData({ ...formData, ogDescription: e.target.value })}
                    placeholder="Brief teaser displayed on social preview cards..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-amber-500 focus:outline-none bg-white text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Twitter Card Format</label>
                    <select
                      value={formData.twitterCard || 'summary_large_image'}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          twitterCard: e.target.value as 'summary' | 'summary_large_image',
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-xs"
                    >
                      <option value="summary_large_image">Large Banner Card (summary_large_image)</option>
                      <option value="summary">Small Thumbnail Card (summary)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Canonical URL</label>
                    <input
                      type="url"
                      value={formData.canonicalUrl || 'https://rohal.co.ke'}
                      onChange={(e) => setFormData({ ...formData, canonicalUrl: e.target.value })}
                      placeholder="https://rohal.co.ke"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Robots Indexing</label>
                    <select
                      value={formData.metaRobots || 'index, follow'}
                      onChange={(e) => setFormData({ ...formData, metaRobots: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-xs font-mono"
                    >
                      <option value="index, follow">index, follow (Recommended)</option>
                      <option value="noindex, follow">noindex, follow (Staging mode)</option>
                      <option value="noindex, nofollow">noindex, nofollow (Private mode)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Dynamic DOM Notice */}
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center gap-2 text-[11px] text-amber-900">
                <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  <strong>Real-time Browser DOM Synchronization:</strong> Clicking &quot;Save System &amp; SEO Settings&quot;
                  below immediately updates <code>document.title</code>, <code>&lt;meta name=&quot;description&quot;&gt;</code>,{' '}
                  <code>&lt;meta name=&quot;keywords&quot;&gt;</code>, and Open Graph tags in the live browser page header.
                </span>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* TAB: STORE & CORPORATE IDENTITY */}
          {/* ==================================================================== */}
          {activeTab === 'store' && (
            <div className="space-y-6">
              {/* SECTION 1: STORE LOGO & VISUAL IDENTITY */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-2">
                    <Image className="w-4 h-4 text-[#0052cc]" />
                    <span>Store Logo &amp; Brand Identity</span>
                  </h3>
                  <span className="text-[10px] text-gray-500 font-semibold bg-gray-100 px-2 py-0.5 rounded">
                    Header &amp; Footer Logo
                  </span>
                </div>

                {/* Real-time Header Logo Preview */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                      Live Store Header Preview:
                    </span>
                    <div className="flex items-center gap-2 pt-1">
                      {formData.logoUrl ? (
                        <img
                          src={formData.logoUrl}
                          alt="Logo Preview"
                          className="h-10 max-h-10 max-w-[180px] object-contain rounded border border-gray-200 bg-white p-1"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center shadow-xs text-white font-extrabold text-xl tracking-tight border border-slate-700"
                          style={{ backgroundColor: formData.brandColor || '#0052cc' }}
                        >
                          <span className="text-white">
                            {(formData.logoText || formData.storeName?.split(' ')[0] || 'R')[0]}
                          </span>
                          {(formData.logoText || formData.storeName?.split(' ')[0] || 'T')[1] || 'T'}
                        </div>
                      )}

                      <div className="flex flex-col text-left">
                        <div className="flex items-center gap-1">
                          <span className="text-2xl font-black tracking-tight text-slate-900">
                            {formData.logoText || formData.storeName?.split(' ')[0] || 'ROHAL'}
                          </span>
                          <span
                            className="text-xs font-bold px-1.5 py-0.5 rounded text-white tracking-wide"
                            style={{ backgroundColor: formData.brandColor || '#0052cc' }}
                          >
                            {formData.logoSubtext || 'ONLINE SOLUTION'}
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase -mt-0.5">
                          {formData.logoTagline || formData.tagline || 'TECHNOLOGIES'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 text-right">
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      {formData.logoUrl ? 'Using Custom Image Logo' : 'Using Dynamic Vector/Text Logo'}
                    </span>
                    {formData.logoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, logoUrl: '' })}
                        className="text-[10px] text-rose-600 hover:underline font-semibold cursor-pointer"
                      >
                        Reset to vector text logo
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-gray-700 font-bold mb-1 flex items-center justify-between">
                      <span>Custom Logo Image URL (PNG, SVG, WebP, or JPG)</span>
                      <span className="text-[11px] text-gray-400 font-normal">Leave blank to use vector text logo</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={formData.logoUrl || ''}
                        onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                        placeholder="/rohal-logo.jpg or https://rohal.co.ke/images/rohal-logo.png"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono focus:border-amber-500 focus:outline-none"
                      />
                      {formData.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, logoUrl: '' })}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Main Logo Brand Text</label>
                    <input
                      type="text"
                      value={formData.logoText || 'ROHAL'}
                      onChange={(e) => setFormData({ ...formData, logoText: e.target.value })}
                      placeholder="e.g. ROHAL"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-bold uppercase focus:border-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Displayed in large bold text on header &amp; invoices</p>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Logo Extension / Domain Badge</label>
                    <input
                      type="text"
                      value={formData.logoSubtext || '.CO.KE'}
                      onChange={(e) => setFormData({ ...formData, logoSubtext: e.target.value })}
                      placeholder="e.g. .CO.KE or KENYA"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-bold uppercase focus:border-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Colored pill badge next to the logo text</p>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-gray-700 font-bold mb-1">Brand Logo Subtitle / Slogan</label>
                    <input
                      type="text"
                      value={formData.logoTagline || 'Official Tech & Electronics'}
                      onChange={(e) => setFormData({ ...formData, logoTagline: e.target.value })}
                      placeholder="e.g. Official Tech & Electronics in Kenya"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: BRAND & THEME ACCENT COLORS */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-2">
                    <Palette className="w-4 h-4 text-[#0052cc]" />
                    <span>Store Theme &amp; Brand Colors</span>
                  </h3>
                  <span className="text-[10px] text-gray-500 font-semibold bg-gray-100 px-2 py-0.5 rounded">
                    Global UI Palette
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Primary Brand Accent Color */}
                  <div className="space-y-2">
                    <label className="block text-gray-700 font-bold">Primary Brand Accent Color</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={formData.brandColor || '#0052cc'}
                        onChange={(e) => setFormData({ ...formData, brandColor: e.target.value })}
                        className="w-10 h-10 rounded border border-gray-300 cursor-pointer p-0.5 bg-white"
                      />
                      <input
                        type="text"
                        value={formData.brandColor || '#0052cc'}
                        onChange={(e) => setFormData({ ...formData, brandColor: e.target.value })}
                        placeholder="#0052cc"
                        maxLength={7}
                        className="w-28 px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono uppercase focus:border-blue-500 focus:outline-none"
                      />
                      <div
                        className="px-3 py-1.5 rounded-lg text-white font-bold text-xs shadow-xs"
                        style={{ backgroundColor: formData.brandColor || '#0052cc' }}
                      >
                        Sample Button
                      </div>
                    </div>

                    {/* Quick Preset Swatches */}
                    <div className="pt-1.5">
                      <span className="text-[11px] text-gray-500 font-semibold block mb-1.5">
                        Quick Color Presets:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { name: 'Rohal Royal Blue', hex: '#0052cc' },
                          { name: 'Rohal Vivid Red', hex: '#e61e2b' },
                          { name: 'Rohal Slate Navy', hex: '#0f172a' },
                          { name: 'Safaricom Green', hex: '#10b981' },
                          { name: 'Tech Navy', hex: '#2563eb' },
                          { name: 'Modern Indigo', hex: '#4f46e5' },
                        ].map((swatch) => (
                          <button
                            key={swatch.hex}
                            type="button"
                            onClick={() => setFormData({ ...formData, brandColor: swatch.hex })}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer transition-all ${
                              (formData.brandColor || '#0052cc').toLowerCase() === swatch.hex.toLowerCase()
                                ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-slate-700'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-black/10 shrink-0"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            <span>{swatch.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Header Background Color */}
                  <div className="space-y-2">
                    <label className="block text-gray-700 font-bold">Header Bar Background</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={formData.headerBgColor || '#ffffff'}
                        onChange={(e) => setFormData({ ...formData, headerBgColor: e.target.value })}
                        className="w-10 h-10 rounded border border-gray-300 cursor-pointer p-0.5 bg-white"
                      />
                      <input
                        type="text"
                        value={formData.headerBgColor || ''}
                        onChange={(e) => setFormData({ ...formData, headerBgColor: e.target.value })}
                        placeholder="#ffffff (Default)"
                        maxLength={7}
                        className="w-28 px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono uppercase focus:border-amber-500 focus:outline-none"
                      />
                      {formData.headerBgColor && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, headerBgColor: '' })}
                          className="px-2.5 py-1 text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-600 rounded font-bold cursor-pointer"
                        >
                          Default
                        </button>
                      )}
                    </div>

                    <div className="pt-1.5">
                      <span className="text-[11px] text-gray-500 font-semibold block mb-1.5">
                        Header Styles:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { name: 'Pure White', hex: '#ffffff' },
                          { name: 'Light Slate', hex: '#f8fafc' },
                          { name: 'Warm Cream', hex: '#fffbeb' },
                          { name: 'Midnight Dark', hex: '#0f172a' },
                        ].map((hSwatch) => (
                          <button
                            key={hSwatch.hex}
                            type="button"
                            onClick={() => setFormData({ ...formData, headerBgColor: hSwatch.hex })}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer transition-all ${
                              (formData.headerBgColor || '#ffffff').toLowerCase() === hSwatch.hex.toLowerCase()
                                ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-slate-700'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-black/10 shrink-0"
                              style={{ backgroundColor: hSwatch.hex }}
                            />
                            <span>{hSwatch.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 3: PHYSICAL ADDRESS & PHYSICAL PICKUP STATIONS */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-2">
                    <Store className="w-4 h-4 text-emerald-600" />
                    <span>Physical Store Address &amp; Operating Hours</span>
                  </h3>
                  <span className="text-[10px] text-gray-500 font-semibold bg-gray-100 px-2 py-0.5 rounded">
                    Footer &amp; Checkout Station
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-gray-700 font-bold mb-1">
                      Physical Store Address (Eldoret HQ)
                    </label>
                    <input
                      type="text"
                      value={formData.address || 'Tarita Centre, 4th Floor Rm 33, Eldoret, Kenya'}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="e.g. Tarita Centre, 4th Floor Rm 33, Eldoret, Kenya"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">
                      Displayed on the website footer, contact modal, order tracking, and generated PDF invoices
                    </p>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Free Store Pickup Station Name</label>
                    <input
                      type="text"
                      value={formData.pickupStoreName || 'Tarita Centre Eldoret Store (Room 33)'}
                      onChange={(e) => setFormData({ ...formData, pickupStoreName: e.target.value })}
                      placeholder="e.g. Tarita Centre Eldoret Store (Room 33)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Appears at checkout when customer selects free store collection</p>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Operating Hours</label>
                    <input
                      type="text"
                      value={formData.workingHours || 'Mon - Sat: 8:00 AM - 6:30 PM (Closed Sundays)'}
                      onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
                      placeholder="e.g. Mon - Sat: 8:00 AM - 6:30 PM (Closed Sundays)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Support Email Address</label>
                    <input
                      type="email"
                      value={formData.email || 'info@rohal.co.ke'}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g. info@rohal.co.ke"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1">Store Legal / Registered Name</label>
                    <input
                      type="text"
                      value={formData.storeName || 'Rohal Technologies Ltd'}
                      onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                      placeholder="e.g. Rohal Technologies Ltd"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-semibold focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: WHATSAPP LINK & CONTACT NUMBERS */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>WhatsApp Link &amp; Customer Support Lines</span>
                  </h3>
                  <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 px-2 py-0.5 rounded flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    <span>Direct Chat Integration</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-gray-700 font-bold mb-1 flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Dedicated WhatsApp Number</span>
                    </label>
                    <input
                      type="text"
                      value={formData.whatsappNumber || formData.phone1 || '+254 791 972 139'}
                      onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                      placeholder="e.g. +254 791 972 139 or 0791972139"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono font-bold focus:border-emerald-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Used for floating WhatsApp button and product inquiry links</p>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-amber-500" />
                      <span>Calling Hotline (Header Call Link)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.phone1 || '+254 735 576 324'}
                      onChange={(e) => setFormData({ ...formData, phone1: e.target.value })}
                      placeholder="e.g. 0735576324 or +254 735 576 324"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-blue-500" />
                      <span>Support Hotline 2 (Kenya)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.phone2 || '+254 791 972 139'}
                      onChange={(e) => setFormData({ ...formData, phone2: e.target.value })}
                      placeholder="e.g. 0791972139 or +254 791 972 139"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Regional Hotline (Uganda / East Africa)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.phone3 || '+256 744 067 141'}
                      onChange={(e) => setFormData({ ...formData, phone3: e.target.value })}
                      placeholder="e.g. +256 744 067 141"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-gray-700 font-bold mb-1">Default WhatsApp Pre-filled Message</label>
                    <input
                      type="text"
                      value={
                        formData.whatsappDefaultMessage ||
                        'Hello Rohal Technologies, I want to inquire about purchasing equipment from your store.'
                      }
                      onChange={(e) => setFormData({ ...formData, whatsappDefaultMessage: e.target.value })}
                      placeholder="Message automatically loaded into customer WhatsApp chat window..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* WhatsApp Link Tester Bar */}
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-[11px] text-emerald-900 space-y-0.5">
                    <span className="font-bold flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Live WhatsApp Chat Link Target:</span>
                    </span>
                    <span className="font-mono text-xs text-emerald-700 block truncate max-w-md">
                      {`https://wa.me/${(formData.whatsappNumber || formData.phone1 || '254791972139').replace(/[^0-9]/g, '').replace(/^0/, '254')}`}
                    </span>
                  </div>

                  <a
                    href={`https://wa.me/${(formData.whatsappNumber || formData.phone1 || '254791972139').replace(/[^0-9]/g, '').replace(/^0/, '254')}?text=${encodeURIComponent(formData.whatsappDefaultMessage || 'Hello Rohal Technologies')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Test WhatsApp Link</span>
                  </a>
                </div>
              </div>

              {/* Express Delivery & Hardcoded Branding Text Customization */}
              <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 space-y-3.5 mt-4">
                <div className="flex items-center justify-between border-b border-amber-200/80 pb-2">
                  <h4 className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#0052cc]" />
                    <span>Admin-Configurable Express Delivery &amp; Store Badges</span>
                  </h4>
                  <span className="text-[10px] text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded">
                    Replaces all hardcoded labels
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-gray-700 font-bold text-xs mb-1">
                      Express Badge Label
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. EXPRESS or JUMIA EXPRESS or ROHAL EXPRESS"
                      value={formData.expressBadgeLabel || ''}
                      onChange={(e) => setFormData({ ...formData, expressBadgeLabel: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white font-bold"
                    />
                    <span className="text-[10px] text-gray-400">Badge shown on product cards</span>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold text-xs mb-1">
                      Express Delivery Subtitle
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Jumia-Style Express (24h Dispatch)"
                      value={formData.expressDeliverySubtitle || ''}
                      onChange={(e) => setFormData({ ...formData, expressDeliverySubtitle: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold text-xs mb-1">
                      Express SLA Transit Time
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 24-48 Hours"
                      value={formData.expressSlaHours || ''}
                      onChange={(e) => setFormData({ ...formData, expressSlaHours: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-700 font-bold text-xs mb-1">
                      Official Store Badge
                    </label>
                    <input
                      type="text"
                      value={formData.officialStoreBadgeText || ''}
                      onChange={(e) => setFormData({ ...formData, officialStoreBadgeText: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold text-xs mb-1">
                      Store Pickup Location Label
                    </label>
                    <input
                      type="text"
                      value={formData.pickupStoreName || ''}
                      onChange={(e) => setFormData({ ...formData, pickupStoreName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-gray-700 font-bold text-xs mb-1">
                      Warranty Policy Terms
                    </label>
                    <input
                      type="text"
                      value={formData.warrantyTermsText || ''}
                      onChange={(e) => setFormData({ ...formData, warrantyTermsText: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold text-xs mb-1">
                      Return &amp; Refund Guarantee
                    </label>
                    <input
                      type="text"
                      value={formData.returnPolicyText || ''}
                      onChange={(e) => setFormData({ ...formData, returnPolicyText: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold text-xs mb-1">
                      Secure M-Pesa Payment Guarantee
                    </label>
                    <input
                      type="text"
                      value={formData.securePaymentBadgeText || ''}
                      onChange={(e) => setFormData({ ...formData, securePaymentBadgeText: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 font-bold text-xs mb-1">
                    Store Top Announcement Bar Text
                  </label>
                  <input
                    type="text"
                    value={formData.topAnnouncementText || ''}
                    onChange={(e) => setFormData({ ...formData, topAnnouncementText: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-xs bg-white"
                  />
                  <span className="text-[10px] text-gray-400">Broadcast message displayed at the very top of all pages</span>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* TAB: LOGISTICS & KENYAN DELIVERY FEES */}
          {/* ==================================================================== */}
          {activeTab === 'logistics' && (
            <AdminLogisticsTab formData={formData} setFormData={setFormData} />
          )}

          {/* ==================================================================== */}
          {/* TAB: CPANEL PRODUCTION DEPLOYMENT & DOWNLOADS */}
          {/* ==================================================================== */}
          {activeTab === 'cpanel' && (
            <AdminCpanelTab />
          )}

          {/* ==================================================================== */}
          {/* TAB: KRA TAX & FISCAL INVOICING */}
          {/* ==================================================================== */}
          {activeTab === 'tax' && (
            <div className="space-y-4 bg-amber-50/50 p-4 rounded-xl border border-amber-200">
              <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5 border-b border-amber-200 pb-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-700" />
                <span>KRA e-TIMS Fiscal Tax &amp; Invoicing</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">KRA PIN / e-TIMS Tax Reference</label>
                  <input
                    type="text"
                    value={formData.kraEtiMSNumber}
                    onChange={(e) => setFormData({ ...formData, kraEtiMSNumber: e.target.value })}
                    placeholder="e.g. P051849204Z"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:border-amber-500 focus:outline-none bg-white font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">Standard VAT Tax Rate (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={formData.taxRatePercent}
                      onChange={(e) => setFormData({ ...formData, taxRatePercent: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:border-amber-500 focus:outline-none bg-white font-bold"
                    />
                    <span className="absolute right-3 top-2 text-gray-400 font-bold">%</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* TAB: MARKETING & NEWSLETTER SUBSCRIBERS */}
          {/* ==================================================================== */}
          {activeTab === 'marketing' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
                <div>
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-rose-500" />
                    <span>Footer Newsletter &amp; Marketing Subscribers</span>
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Email leads collected through the footer subscription form for tech deals &amp; promos.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    id="copy-all-subscribers-btn"
                    type="button"
                    onClick={() => {
                      const emails = newsletterSubscribers.map((s) => s.email).join(', ');
                      navigator.clipboard.writeText(emails);
                      setCopiedNotification('All subscriber emails copied to clipboard!');
                      setTimeout(() => setCopiedNotification(null), 3000);
                    }}
                    disabled={newsletterSubscribers.length === 0}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Copy className="w-3.5 h-3.5 text-amber-400" />
                    <span>Copy All Emails</span>
                  </button>

                  <button
                    id="export-subscribers-csv-btn"
                    type="button"
                    onClick={() => {
                      const header = 'ID,Email,SubscribedAt,Source,Interests,Status\n';
                      const rows = newsletterSubscribers
                        .map(
                          (s) =>
                            `"${s.id}","${s.email}","${s.subscribedAt}","${s.source || 'footer'}","${(s.interests || []).join(';')}","${s.status}"`
                        )
                        .join('\n');
                      const blob = new Blob([header + rows], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `rohal_newsletter_subscribers_${new Date().toISOString().slice(0, 10)}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    disabled={newsletterSubscribers.length === 0}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {copiedNotification && (
                <div className="p-2 bg-emerald-100 border border-emerald-300 text-emerald-800 rounded text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
                  <Check className="w-3.5 h-3.5" />
                  <span>{copiedNotification}</span>
                </div>
              )}

              {/* Marketing Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-rose-50/70 border border-rose-200 p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wide block">
                    Total Active Leads
                  </span>
                  <div className="text-xl font-black text-rose-950 mt-0.5">
                    {newsletterSubscribers.length} Emails
                  </div>
                  <span className="text-[10px] text-gray-500">Collected from footer form</span>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wide block">
                    Active Store Promo Code
                  </span>
                  <div className="text-base font-black font-mono text-amber-950 mt-0.5">
                    {promotionsConfig?.promoCode || 'None Set'}
                  </div>
                  <span className="text-[10px] text-gray-500">
                    {promotionsConfig?.promoCode && promotionsConfig?.promoDiscountPercent
                      ? `${promotionsConfig.promoDiscountPercent}% off checkout promotion`
                      : 'Configure promo codes under Promotions & Coupons'}
                  </span>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wide block">
                    Marketing Sync Status
                  </span>
                  <div className="text-sm font-extrabold text-emerald-900 mt-0.5 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                    <span>Persisted in Cloud &amp; LocalStorage</span>
                  </div>
                  <span className="text-[10px] text-gray-500">Ready for bulk email dispatch</span>
                </div>
              </div>

              {/* Subscribers List Table */}
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs">
                <div className="p-3 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    <span>Subscriber Records ({newsletterSubscribers.length})</span>
                  </span>
                  <span className="text-[10px] text-gray-400">Sorted newest first</span>
                </div>

                {newsletterSubscribers.length === 0 ? (
                  <div className="p-8 text-center text-gray-500 space-y-2">
                    <Mail className="w-8 h-8 text-gray-300 mx-auto" />
                    <p className="font-bold text-slate-700">No newsletter subscribers collected yet.</p>
                    <p className="text-[11px] text-gray-400">
                      Submit an email in the footer newsletter form to see it appear here immediately.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-72">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100/70 text-slate-600 font-bold border-b border-gray-200 text-[11px]">
                          <th className="py-2.5 px-3">Subscriber Email</th>
                          <th className="py-2.5 px-3">Subscribed Date</th>
                          <th className="py-2.5 px-3">Interests</th>
                          <th className="py-2.5 px-3">Source</th>
                          <th className="py-2.5 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {newsletterSubscribers.map((sub) => (
                          <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-2.5 px-3 font-semibold text-slate-900 flex items-center gap-1.5">
                              <Mail className="w-3 h-3 text-gray-400 flex-shrink-0" />
                              <span className="font-mono">{sub.email}</span>
                            </td>
                            <td className="py-2.5 px-3 text-gray-500 text-[11px]">
                              {new Date(sub.subscribedAt).toLocaleString('en-KE', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex flex-wrap gap-1">
                                {(sub.interests || ['General Deals']).map((interest) => (
                                  <span
                                    key={interest}
                                    className="bg-slate-100 text-slate-700 text-[10px] px-2 py-0.5 rounded-full border border-slate-200"
                                  >
                                    {interest}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-gray-500 text-[11px] font-mono">
                              {sub.source || 'footer_newsletter'}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Active
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* TAB: AUTOMATED ORDER STATUS EMAIL NOTIFICATIONS */}
          {/* ==================================================================== */}
          {activeTab === 'notifications' && (
            <AdminEmailNotificationsSection
              formData={formData}
              setFormData={setFormData}
              orders={orders}
              staffToken={staffToken}
              onSaveImmediate={(updated) => onSaveSettings(updated)}
              onNotify={(msg) => {
                setCopiedNotification(msg);
                setTimeout(() => setCopiedNotification(null), 2500);
              }}
            />
          )}

          {/* ==================================================================== */}
          {/* TAB: OPERATIONAL CONTROLS */}
          {/* ==================================================================== */}
          {activeTab === 'operational' && (
            <div className="space-y-6">
              <div className="space-y-4 bg-white p-4 rounded-xl border border-slate-200">
                <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                  <span>Operational Controls &amp; Tracking Portal</span>
                </h3>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={formData.enableCustomerOrderTracking}
                      onChange={(e) => setFormData({ ...formData, enableCustomerOrderTracking: e.target.checked })}
                      className="rounded text-amber-500 focus:ring-0 w-4 h-4"
                    />
                    <span>Enable Customer Self-Service Tracking Portal</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={formData.enableStockAlerts}
                      onChange={(e) => setFormData({ ...formData, enableStockAlerts: e.target.checked })}
                      className="rounded text-amber-500 focus:ring-0 w-4 h-4"
                    />
                    <span>Low Stock Inventory Alerts (&lt; 3 units)</span>
                  </label>
                </div>
              </div>

              {/* Automated Email Notifications for Order Status Changes Section */}
              <AdminEmailNotificationsSection
                formData={formData}
                setFormData={setFormData}
                orders={orders}
                staffToken={staffToken}
                onSaveImmediate={(updated) => onSaveSettings(updated)}
                onNotify={(msg) => {
                  setCopiedNotification(msg);
                  setTimeout(() => setCopiedNotification(null), 2500);
                }}
              />
            </div>
          )}

          {/* Action Bar */}
          <div className="pt-4 border-t border-gray-200 flex items-center justify-between">
            <div className="text-[11px] text-gray-500 hidden sm:block">
              {activeTab === 'products' ? (
                <span>Manage catalog items, download CSV template, or upload bulk products.</span>
              ) : activeTab === 'plugins' ? (
                <span>Plugins, customer reviews, and integrations sync cleanly across Cloud Firestore and storefront modules.</span>
              ) : activeTab === 'seo' ? (
                <span>Updates document title, meta tags, and open-graph tags live on save.</span>
              ) : activeTab === 'notifications' ? (
                <span>Configure automated customer &amp; staff email triggers for order status updates.</span>
              ) : (
                <span>Authorized administrator configuration.</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-slate-900 hover:bg-gray-100 rounded transition-colors cursor-pointer"
              >
                Close
              </button>
              {['seo', 'store', 'logistics', 'tax', 'marketing', 'notifications', 'operational'].includes(activeTab) && (
                <button
                  type="button"
                  onClick={() => handleSubmit()}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 px-5 py-2 rounded text-xs font-black transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save System &amp; SEO Settings</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
