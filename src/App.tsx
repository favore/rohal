import React, { useState, useMemo, useEffect } from 'react';
import {
  Grid,
  List,
  SlidersHorizontal,
  ChevronDown,
  X,
  Sparkles,
  ShoppingBag,
  CheckCircle,
  Truck,
  RotateCcw,
  Zap,
  Search,
} from 'lucide-react';
import {
  Product,
  FilterState,
  CartItem,
  Order,
  ProductCategory,
  StaffUser,
  SystemSettings,
  OrderStatus,
  Review,
  NewsletterSubscriber,
  HeroSlide,
  LoyaltyAccount,
  TaxonomyConfig,
  LoyaltyConfig,
  PromotionsConfig,
  StoreServiceItem,
  VendorStore,
  VendorStatus,
  Coupon,
  StorePlugin,
} from './types';
import { CATEGORIES_METADATA } from './data/catalog';
import {
  DEFAULT_TAXONOMY_CONFIG,
  DEFAULT_LOYALTY_CONFIG,
  DEFAULT_PROMOTIONS_CONFIG,
  DEFAULT_SERVICES,
} from './data/defaultConfig';
import { getDefaultReviewsForProduct } from './utils/reviews';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { FlashSales } from './components/FlashSales';
import { RecentlyViewedSection } from './components/RecentlyViewedSection';
import { TopRatedProductsSection } from './components/TopRatedProductsSection';
import { FilterSidebar } from './components/FilterSidebar';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ProductComparisonModal } from './components/ProductComparisonModal';
import { FloatingCompareBar } from './components/FloatingCompareBar';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { ServicesModal } from './components/ServicesModal';
import { SavedItemsModal } from './components/SavedItemsModal';
import { LoyaltyRewardsModal } from './components/LoyaltyRewardsModal';
import { VendorPortalModal } from './components/VendorPortalModal';
import { Footer } from './components/Footer';
import { FloatingWhatsAppSupport } from './components/FloatingWhatsAppSupport';
import { WordPressCMSModal } from './components/WordPressCMSModal';
import { MpesaApiModal } from './components/MpesaApiModal';
import { StaffLoginModal } from './components/StaffLoginModal';
import { AdminBar } from './components/AdminBar';
import { AdminOrdersModal } from './components/AdminOrdersModal';
import { AdminProductModal } from './components/AdminProductModal';
import { AdminSettingsModal, SettingsTab } from './components/AdminSettingsModal';
import { SliderDesignerModal } from './components/SliderDesignerModal';
import { loadSavedHeroSlides, saveHeroSlides } from './data/heroSlides';
import { loadVendorStores, saveVendorStores, isLegacyDemoVendor } from './utils/vendors';
import { loadCoupons, saveCoupons, validateAndApplyCoupon } from './utils/coupons';
import {
  fetchCloudProducts,
  subscribeCloudProducts,
  saveCloudProduct,
  deleteCloudProduct,
  bulkSaveCloudProducts,
  fetchCloudOrders,
  subscribeCloudOrders,
  saveCloudOrder,
  fetchCloudSettings,
  saveCloudSettings,
  fetchCloudAdminBundle,
  saveCloudSystemDoc,
  saveCloudReview,
  deleteCloudReview,
} from './lib/firestoreService';
import {
  getActiveStaffSession,
  logoutStaffStandalone,
  syncStaffFromCloud,
  saveStaffMemberStandalone,
  deleteStaffMemberStandalone,
  updateStaffApprovalStandalone,
  updateStaffPasswordStandalone,
  getStaffUsersList,
} from './utils/standaloneAuth';
import {
  getSeededCatalogProducts,
  mergeCatalogProducts,
  recomputeProductRatings,
} from './utils/standaloneCatalog';
import { fetchInstalledPlugins, getStoredPlugins } from './utils/pluginsApi';
import {
  PLUGINS_UPDATED_EVENT,
  getReviewsPluginConfig,
  getWhatsAppPluginConfig,
  getBarcodePluginConfig,
  getKRAPluginConfig,
  getMpesaPluginConfig,
  getSeoPluginConfig,
  trackCommerceEvent,
} from './utils/pluginBridge';
import {
  isLaravelBackendConfigured,
  fetchLaravelProducts,
  fetchLaravelSettings,
  fetchLaravelOrders,
  logoutFromLaravelBackend,
  saveLaravelProduct,
  deleteLaravelProduct,
  saveLaravelOrder,
  updateLaravelOrder,
  submitLaravelReview,
  moderateLaravelReview,
  deleteLaravelReview,
  saveLaravelSettings,
} from './utils/laravelBackend';
import { getLoyaltyAccount, processOrderLoyalty } from './utils/loyalty';
import {
  DEFAULT_CMS_CONTENT,
  WordPressCMSContent,
  WordPressThemeId,
  WP_THEMES,
} from './data/wordpressTheme';
import { formatKSh } from './utils/formatters';
import { applyDynamicMetaTags } from './utils/seo';
import { DEFAULT_SHIPPING_RULES } from './utils/shippingCalculator';
import {
  DEFAULT_EMAIL_NOTIFICATIONS_CONFIG,
  shouldSendOrderStatusEmail,
  sendOrderStatusEmailViaBackend,
} from './utils/orderEmailNotifications';
import { STORAGE_KEYS, notifyStorageSynced } from './utils/storageStatus';

const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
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
  // Admin-configurable Express & hardcoded branding elements
  expressBadgeLabel: 'EXPRESS',
  expressDeliverySubtitle: 'Jumia-Style Express (24h Dispatch)',
  expressSlaHours: '24-48 Hours',
  officialStoreBadgeText: 'Official Rohal Store',
  warrantyTermsText: '1 Year Comprehensive Local Warranty & Technical Support',
  returnPolicyText: '7 Days Hassle-Free Returns & Money-back Guarantee',
  securePaymentBadgeText: 'Lipa na M-Pesa 100% Secure Instant Checkout',
  topAnnouncementText: '',
  pickupStoreName: 'Rohal Store Eldoret (Tarita Centre, 4th Floor Rm 33)',
  customPickupStations: [],
  shippingRules: DEFAULT_SHIPPING_RULES,
  seoTitle: 'Rohal Online - Kenya Tech, Laptops & POS Electronics',
  seoDescription:
    'A premier Kenyan e-commerce platform mirroring Rohal Technologies catalog with Jumia-inspired layout, advanced search filtering, Kenyan Shillings pricing, and Lipa na M-Pesa integration.',
  seoKeywords:
    'laptops kenya, refurbished hp elitebook, dell latitude eldoret, mpesa electronics, jumia kenya laptops, pos machine kenya, cheap laptops nairobi',
  metaKeywords:
    'laptops kenya, refurbished hp elitebook, dell latitude eldoret, mpesa electronics, jumia kenya laptops, pos machine kenya, cheap laptops nairobi',
  ogTitle: 'Rohal Online - Premium Laptops & Electronics Kenya',
  ogDescription:
    'Shop quality refurbished HP, Dell, Lenovo laptops, thermal receipt printers, and barcode scanners. Delivery across all 47 counties with Lipa na M-Pesa.',
  ogImage: '/rohal-logo.jpg',
  twitterCard: 'summary_large_image',
  canonicalUrl: 'https://rohal.co.ke',
  metaRobots: 'index, follow',
};

export default function App() {
  // Products state with standalone catalog + localStorage persistence
  const [products, setProducts] = useState<Product[]>(() => {
    const seeded = getSeededCatalogProducts();
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      const wcImported = localStorage.getItem('rohal_wc_import_v1') === '1';
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const filtered = parsed.filter(
            (p: any) =>
              !p?.vendorId && !p?.vendorName
                ? true
                : !isLegacyDemoVendor({ id: p.vendorId, storeName: p.vendorName })
          );
          if (!wcImported) {
            localStorage.setItem('rohal_wc_import_v1', '1');
            return mergeCatalogProducts(seeded, filtered);
          }
          return filtered;
        }
      }
      localStorage.setItem('rohal_wc_import_v1', '1');
    } catch {
      // ignore invalid cache
    }
    return seeded;
  });

  // Comparison state (up to 3 products)
  const [compareProductIds, setCompareProductIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COMPARE);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  // Cart state with persistence
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CART);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Wishlist state with persistence
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WISHLIST);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Orders state (Real Live Customer Orders)
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((o: any) => o.id !== 'ord-seed-1');
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Filter State
  const [filterState, setFilterState] = useState<FilterState>({
    query: '',
    category: 'All',
    subcategories: [],
    brands: [],
    minPrice: 0,
    maxPrice: 120000,
    conditions: [],
    minRating: 0,
    inStockOnly: false,
    expressOnly: false,
    onSaleOnly: false,
    ram: [],
    storage: [],
    sortBy: 'popular',
    viewMode: 'grid',
  });

  // Modals and Drawers
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [isWordPressCMSOpen, setIsWordPressCMSOpen] = useState(false);
  const [isMpesaApiOpen, setIsMpesaApiOpen] = useState(false);
  const [isStaffLoginOpen, setIsStaffLoginOpen] = useState(false);
  const [isAdminOrdersOpen, setIsAdminOrdersOpen] = useState(false);
  const [isAdminProductOpen, setIsAdminProductOpen] = useState(false);
  const [isAdminSettingsOpen, setIsAdminSettingsOpen] = useState(false);
  const [adminSettingsTab, setAdminSettingsTab] = useState<SettingsTab>('products');
  const [adminProductDefaultTab, setAdminProductDefaultTab] = useState<'form' | 'csv'>('form');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSliderDesignerOpen, setIsSliderDesignerOpen] = useState(false);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(() => loadSavedHeroSlides());
  const [loyaltyAccount, setLoyaltyAccount] = useState<LoyaltyAccount>(() => getLoyaltyAccount());
  const [isLoyaltyRewardsOpen, setIsLoyaltyRewardsOpen] = useState(false);
  const [isVendorPortalOpen, setIsVendorPortalOpen] = useState(false);
  const [vendors, setVendors] = useState<VendorStore[]>(() => loadVendorStores());
  const [coupons, setCoupons] = useState<Coupon[]>(() => loadCoupons());

  // Save vendors to localStorage on change
  useEffect(() => {
    saveVendorStores(vendors);
  }, [vendors]);

  // Save coupons to localStorage on change
  useEffect(() => {
    saveCoupons(coupons);
  }, [coupons]);

  // Recently Viewed Products Tracking via sessionStorage (last 5 clicked products)
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = sessionStorage.getItem('rohal_recently_viewed_products');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.slice(0, 5);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const handleTrackRecentlyViewed = (productId: string) => {
    if (!productId) return;
    setRecentlyViewedIds((prev) => {
      const filtered = prev.filter((id) => id !== productId);
      const updated = [productId, ...filtered].slice(0, 5);
      try {
        sessionStorage.setItem('rohal_recently_viewed_products', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    handleTrackRecentlyViewed(product.id);
    trackCommerceEvent(plugins, 'view_item', {
      item_id: product.id,
      item_name: product.name,
      price: product.price,
      category: product.category,
    });
  };

  const handleClearRecentlyViewed = () => {
    setRecentlyViewedIds([]);
    try {
      sessionStorage.removeItem('rohal_recently_viewed_products');
    } catch {
      // ignore
    }
  };

  const handleOpenAdminSettings = (tab: SettingsTab = 'products') => {
    setAdminSettingsTab(tab);
    setIsAdminSettingsOpen(true);
  };

  const handleOpenUploadProducts = () => {
    setAdminProductDefaultTab('csv');
    setEditingProduct(null);
    setIsAdminProductOpen(true);
  };

  const handleOpenAddProduct = () => {
    setAdminProductDefaultTab('form');
    setEditingProduct(null);
    setIsAdminProductOpen(true);
  };

  const handleOpenPlugins = () => {
    setAdminSettingsTab('plugins');
    setIsAdminSettingsOpen(true);
  };

  // System settings state with persistence
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.email === 'sanukinstitute@gmail.com' || parsed.email === 'admin@rohal.co.ke') {
          parsed.email = 'info@rohal.co.ke';
        }
        if (parsed.emailNotificationsConfig) {
          if (parsed.emailNotificationsConfig.replyToEmail === 'sanukinstitute@gmail.com') {
            parsed.emailNotificationsConfig.replyToEmail = 'info@rohal.co.ke';
          }
          if (parsed.emailNotificationsConfig.bccStaffEmail === 'sanukinstitute@gmail.com') {
            parsed.emailNotificationsConfig.bccStaffEmail = 'technologiesrohal@gmail.com';
          }
        }
        return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_SYSTEM_SETTINGS;
  });

  // Marketing Newsletter Subscribers state with persistence
  const [newsletterSubscribers, setNewsletterSubscribers] = useState<NewsletterSubscriber[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NEWSLETTER);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Plugins & Storefront Module Bridges
  const [plugins, setPlugins] = useState<StorePlugin[]>(() => getStoredPlugins());

  useEffect(() => {
    const handlePluginsUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<StorePlugin[]>;
      if (Array.isArray(customEvent.detail)) {
        setPlugins(customEvent.detail);
      } else {
        setPlugins(getStoredPlugins());
      }
    };
    window.addEventListener(PLUGINS_UPDATED_EVENT, handlePluginsUpdated);
    fetchInstalledPlugins()
      .then((list) => {
        if (Array.isArray(list)) setPlugins(list);
      })
      .catch(() => {});
    return () => {
      window.removeEventListener(PLUGINS_UPDATED_EVENT, handlePluginsUpdated);
    };
  }, []);

  const reviewsConfig = useMemo(() => getReviewsPluginConfig(plugins), [plugins]);
  const whatsappConfig = useMemo(
    () => getWhatsAppPluginConfig(plugins, systemSettings),
    [plugins, systemSettings]
  );
  const barcodeConfig = useMemo(
    () => getBarcodePluginConfig(plugins, systemSettings),
    [plugins, systemSettings]
  );
  const kraConfig = useMemo(
    () => getKRAPluginConfig(plugins, systemSettings),
    [plugins, systemSettings]
  );
  const seoConfig = useMemo(() => getSeoPluginConfig(plugins), [plugins]);

  // Staff & Admin authentication state - standalone Web Crypto session verification
  const [staffUser, setStaffUser] = useState<StaffUser | null>(() => {
    const session = getActiveStaffSession();
    return session ? session.user : null;
  });
  const [staffToken, setStaffToken] = useState<string | null>(() => {
    const session = getActiveStaffSession();
    return session ? session.token : null;
  });

  // Dynamic Browser SEO & Meta Tags Synchronization (Plugin-aware)
  useEffect(() => {
    applyDynamicMetaTags(systemSettings, seoConfig);
  }, [systemSettings, seoConfig]);

  const handleStaffLoginSuccess = (user: StaffUser, token: string) => {
    setStaffUser(user);
    setStaffToken(token);
    if (isLaravelBackendConfigured()) {
      fetchLaravelOrders()
        .then((laravelOrders) => {
          if (laravelOrders && laravelOrders.length > 0) {
            setOrders(laravelOrders);
          }
        })
        .catch(() => {});
    }
    showToast(`Welcome ${user.name}! Administrative mode unlocked.`);
  };

  const handleStaffLogout = () => {
    logoutStaffStandalone();
    if (isLaravelBackendConfigured()) {
      logoutFromLaravelBackend().catch(() => {});
    }
    setStaffUser(null);
    setStaffToken(null);
    setIsWordPressCMSOpen(false);
    setIsMpesaApiOpen(false);
    setIsAdminOrdersOpen(false);
    setIsAdminProductOpen(false);
    setIsAdminSettingsOpen(false);
    showToast('Signed out of staff mode. System locked to client view.');
  };

  // WordPress Theme & CMS content state (localStorage + Cloud Firestore)
  const [cmsContent, setCmsContent] = useState<WordPressCMSContent>(() => {
    try {
      const saved = localStorage.getItem('rohal_cms_content_v1');
      if (saved) {
        return { ...DEFAULT_CMS_CONTENT, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_CMS_CONTENT;
  });
  const [activeThemeId, setActiveThemeId] = useState<WordPressThemeId>(
    () => cmsContent.activeThemeId || 'jumia'
  );

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  // Dynamic Administrative Configuration (localStorage + Cloud Firestore)
  const [taxonomyConfig, setTaxonomyConfig] = useState<TaxonomyConfig>(() => {
    try {
      const saved = localStorage.getItem('rohal_taxonomy_config_v1');
      if (saved) return { ...DEFAULT_TAXONOMY_CONFIG, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_TAXONOMY_CONFIG;
  });
  const [loyaltyConfig, setLoyaltyConfig] = useState<LoyaltyConfig>(() => {
    try {
      const saved = localStorage.getItem('rohal_loyalty_config_v1');
      if (saved) return { ...DEFAULT_LOYALTY_CONFIG, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_LOYALTY_CONFIG;
  });
  const [promotionsConfig, setPromotionsConfig] = useState<PromotionsConfig>(() => {
    try {
      const saved = localStorage.getItem('rohal_promotions_config_v1');
      if (saved) return { ...DEFAULT_PROMOTIONS_CONFIG, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_PROMOTIONS_CONFIG;
  });
  const [servicesList, setServicesList] = useState<StoreServiceItem[]>(() => {
    try {
      const saved = localStorage.getItem('rohal_services_list_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_SERVICES;
  });
  const [staffList, setStaffList] = useState<StaffUser[]>(() => getStaffUsersList());

  // Hydrate staff records from Cloud Firestore when authenticated
  useEffect(() => {
    if (staffToken) {
      syncStaffFromCloud()
        .then((list) => {
          if (Array.isArray(list)) setStaffList(list);
        })
        .catch(() => {});
    }
  }, [staffToken]);

  // Hydrate CMS, taxonomy, loyalty, promotions, services from Cloud Firestore on mount
  useEffect(() => {
    fetchCloudAdminBundle()
      .then((bundle) => {
        if (bundle.cms && bundle.cms.activeThemeId) {
          setCmsContent(bundle.cms);
          setActiveThemeId(bundle.cms.activeThemeId);
          try {
            localStorage.setItem('rohal_cms_content_v1', JSON.stringify(bundle.cms));
          } catch {}
        }
        if (bundle.taxonomy) {
          setTaxonomyConfig(bundle.taxonomy);
          try {
            localStorage.setItem('rohal_taxonomy_config_v1', JSON.stringify(bundle.taxonomy));
          } catch {}
        }
        if (bundle.loyalty) {
          setLoyaltyConfig(bundle.loyalty);
          try {
            localStorage.setItem('rohal_loyalty_config_v1', JSON.stringify(bundle.loyalty));
          } catch {}
        }
        if (bundle.promotions) {
          setPromotionsConfig(bundle.promotions);
          try {
            localStorage.setItem('rohal_promotions_config_v1', JSON.stringify(bundle.promotions));
          } catch {}
        }
        if (Array.isArray(bundle.services) && bundle.services.length > 0) {
          setServicesList(bundle.services);
          try {
            localStorage.setItem('rohal_services_list_v1', JSON.stringify(bundle.services));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  // Standalone Administrative Save Handlers (localStorage + Cloud Firestore)
  const handleSaveTaxonomy = async (updated: TaxonomyConfig) => {
    setTaxonomyConfig(updated);
    try {
      localStorage.setItem('rohal_taxonomy_config_v1', JSON.stringify(updated));
    } catch {}
    await saveCloudSystemDoc('taxonomy', updated as unknown as Record<string, unknown>);
    showToast('Taxonomy (Categories & Brands) saved & synced.');
  };

  const handleSaveLoyalty = async (updated: LoyaltyConfig) => {
    setLoyaltyConfig(updated);
    try {
      localStorage.setItem('rohal_loyalty_config_v1', JSON.stringify(updated));
    } catch {}
    await saveCloudSystemDoc('loyalty', updated as unknown as Record<string, unknown>);
    showToast('Loyalty program rules & conversion rates saved.');
  };

  const handleSavePromotions = async (updated: PromotionsConfig) => {
    setPromotionsConfig(updated);
    try {
      localStorage.setItem('rohal_promotions_config_v1', JSON.stringify(updated));
    } catch {}
    await saveCloudSystemDoc('promotions', updated as unknown as Record<string, unknown>);
    showToast('Promotions, announcements & coupons updated live.');
  };

  const handleSaveServices = async (updated: StoreServiceItem[]) => {
    setServicesList(updated);
    try {
      localStorage.setItem('rohal_services_list_v1', JSON.stringify(updated));
    } catch {}
    await saveCloudSystemDoc('services', { items: updated });
    showToast('Store services & ICT courses updated.');
  };

  const handleSaveStaff = async (staffData: Partial<StaffUser> & { password?: string }) => {
    try {
      const { user, staffList: nextList } = await saveStaffMemberStandalone(staffData);
      setStaffList(nextList);
      showToast(`Staff account for ${user.name} saved successfully.`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save staff account.');
    }
  };

  const handleDeleteStaff = (id: string) => {
    const nextList = deleteStaffMemberStandalone(id);
    setStaffList(nextList);
    showToast('Staff member deleted.');
  };

  const handleApproveStaff = (id: string) => {
    const { updatedUser, staffList: nextList } = updateStaffApprovalStandalone(
      id,
      true,
      staffUser?.name || 'Administrator'
    );
    setStaffList(nextList);
    if (updatedUser) {
      showToast(`Staff account for ${updatedUser.name} approved.`);
    }
  };

  const handleRejectStaff = (id: string) => {
    const { updatedUser, staffList: nextList } = updateStaffApprovalStandalone(
      id,
      false,
      staffUser?.name || 'Administrator'
    );
    setStaffList(nextList);
    if (updatedUser) {
      showToast(`Staff access revoked for ${updatedUser.name}.`);
    }
  };

  const handleUpdateStaffPassword = async (id: string, newPassword: string) => {
    try {
      const ok = await updateStaffPasswordStandalone(id, newPassword);
      if (ok) {
        showToast('Password updated successfully.');
      } else {
        showToast('Staff account not found.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Error updating password.');
    }
  };

  // Promo code & discount
  const [promoCode, setPromoCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);

  // Sync to localStorage with real-time UI status notifications
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cartItems));
    notifyStorageSynced(STORAGE_KEYS.CART);
  }, [cartItems]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlistIds));
    notifyStorageSynced(STORAGE_KEYS.WISHLIST);
  }, [wishlistIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    notifyStorageSynced(STORAGE_KEYS.ORDERS);
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.COMPARE, JSON.stringify(compareProductIds));
    notifyStorageSynced(STORAGE_KEYS.COMPARE);
  }, [compareProductIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    notifyStorageSynced(STORAGE_KEYS.PRODUCTS);
  }, [products]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(systemSettings));
    notifyStorageSynced(STORAGE_KEYS.SETTINGS);
  }, [systemSettings]);

  // Real-time Cloud Firestore Database Sync (Products, Orders & Settings)
  useEffect(() => {
    const initCloudData = async () => {
      if (isLaravelBackendConfigured()) {
        try {
          const [laravelProducts, laravelSettings, laravelOrders] = await Promise.all([
            fetchLaravelProducts(),
            fetchLaravelSettings(),
            fetchLaravelOrders(),
          ]);

          if (laravelProducts && laravelProducts.length > 0) {
            setProducts((prev) => mergeCatalogProducts(laravelProducts, prev));
          }
          if (laravelSettings) {
            const syncedKeywords = laravelSettings.metaKeywords ?? laravelSettings.seoKeywords;
            setSystemSettings((prev) => ({
              ...prev,
              ...laravelSettings,
              ...(syncedKeywords !== undefined
                ? { metaKeywords: syncedKeywords, seoKeywords: syncedKeywords }
                : {}),
            }));
          }
          if (laravelOrders && laravelOrders.length > 0) {
            setOrders(laravelOrders);
          }
        } catch (err) {
          console.warn('[Laravel] Initial sync note:', err);
        }
      }

      try {
        const cloudProducts = await fetchCloudProducts();
        if (cloudProducts && cloudProducts.length > 0) {
          setProducts((prev) => mergeCatalogProducts(cloudProducts, prev));
        }

        const cloudOrders = await fetchCloudOrders();
        if (cloudOrders && cloudOrders.length > 0) {
          setOrders(cloudOrders);
        }

        const cloudSettings = await fetchCloudSettings();
        if (cloudSettings) {
          const syncedKeywords = cloudSettings.metaKeywords ?? cloudSettings.seoKeywords;
          setSystemSettings((prev) => ({
            ...prev,
            ...cloudSettings,
            ...(syncedKeywords !== undefined
              ? { metaKeywords: syncedKeywords, seoKeywords: syncedKeywords }
              : {}),
          }));
        }
      } catch (err) {
        console.warn('[Firestore] Initial sync note:', err);
      }
    };

    initCloudData();

    const unsubProducts = subscribeCloudProducts((liveProducts) => {
      if (liveProducts && liveProducts.length > 0) {
        setProducts((prev) => mergeCatalogProducts(liveProducts, prev));
      }
    });

    const unsubOrders = subscribeCloudOrders((liveOrders) => {
      if (liveOrders) {
        setOrders(liveOrders);
      }
    });

    return () => {
      unsubProducts();
      unsubOrders();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NEWSLETTER, JSON.stringify(newsletterSubscribers));
    } catch (err) {
      console.error('Failed to save newsletter subscribers to localStorage:', err);
    }
  }, [newsletterSubscribers]);

  // Handle shared product deep link in URL (?product=xxx) from WhatsApp, Twitter, Facebook shares
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const prodId = params.get('product');
        if (prodId && products.length > 0) {
          const matched = products.find(
            (p) => p.id === prodId || p.sku.toLowerCase() === prodId.toLowerCase()
          );
          if (matched) {
            setSelectedProduct(matched);
          }
        }
      } catch {
        // ignore
      }
    }
  }, [products]);

  // Synchronize selectedProduct back to URL query parameter cleanly and track in sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (selectedProduct) {
          url.searchParams.set('product', selectedProduct.id);
          handleTrackRecentlyViewed(selectedProduct.id);
        } else {
          url.searchParams.delete('product');
        }
        window.history.replaceState(null, '', url.toString());
      } catch {
        // ignore
      }
    }
  }, [selectedProduct]);

  // Newsletter subscription handler for marketing purposes
  const handleSubscribeNewsletter = (email: string, interests: string[] = ['Weekly Flash Deals']) => {
    const cleanEmail = email.trim().toLowerCase();
    const existing = newsletterSubscribers.find((sub) => sub.email.toLowerCase() === cleanEmail);
    if (existing) {
      return {
        success: true,
        isDuplicate: true,
        message: `You're already subscribed with ${cleanEmail}! We'll continue sending you weekly tech discounts.`,
      };
    }

    const newSubscriber: NewsletterSubscriber = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      email: cleanEmail,
      subscribedAt: new Date().toISOString(),
      source: 'footer_newsletter_form',
      interests,
      status: 'active',
    };

    setNewsletterSubscribers((prev) => [newSubscriber, ...prev]);
    showToast(`Subscribed ${cleanEmail} to Rohal Tech Alerts.`);

    return {
      success: true,
      isDuplicate: false,
      message: 'Subscribed! Thank you for joining Rohal Tech Alerts.',
    };
  };

  // Product Comparison handlers (Select up to 3 products)
  const handleToggleCompare = (productId: string) => {
    setCompareProductIds((prev) => {
      if (prev.includes(productId)) {
        const next = prev.filter((id) => id !== productId);
        showToast('Removed from specifications comparison.');
        return next;
      }
      if (prev.length >= 3) {
        showToast('You can compare up to 3 products at a time.');
        return prev;
      }
      const prod = products.find((p) => p.id === productId);
      showToast(`Added "${prod?.name || 'Product'}" to comparison (max 3).`);
      return [...prev, productId];
    });
  };

  const handleRemoveFromCompare = (productId: string) => {
    setCompareProductIds((prev) => prev.filter((id) => id !== productId));
  };

  const handleClearCompare = () => {
    setCompareProductIds([]);
    showToast('Cleared specifications comparison list.');
  };

  // Product Catalog management handlers (Standalone Storage & Cloud Firestore)
  const handleSaveProduct = async (savedProduct: Product) => {
    setProducts((prev) => {
      const existsIndex = prev.findIndex((p) => p.id === savedProduct.id);
      if (existsIndex >= 0) {
        const next = [...prev];
        next[existsIndex] = savedProduct;
        return next;
      } else {
        return [savedProduct, ...prev];
      }
    });
    showToast(`Product "${savedProduct.name}" saved to Cloud Database.`);
    setIsAdminProductOpen(false);
    setEditingProduct(null);

    if (isLaravelBackendConfigured()) {
      saveLaravelProduct(savedProduct).catch(() => {});
    }
    await saveCloudProduct(savedProduct).catch((err) =>
      console.warn('Could not persist product to Firestore:', err)
    );
  };

  const handleDeleteProduct = async (productId: string) => {
    const target = products.find((p) => p.id === productId);
    const targetName = target ? target.name : 'Product';

    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCompareProductIds((prev) => prev.filter((id) => id !== productId));
    setWishlistIds((prev) => prev.filter((id) => id !== productId));
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));

    if (selectedProduct && selectedProduct.id === productId) {
      setSelectedProduct(null);
    }
    if (editingProduct && editingProduct.id === productId) {
      setEditingProduct(null);
      setIsAdminProductOpen(false);
    }

    if (isLaravelBackendConfigured()) {
      deleteLaravelProduct(productId).catch(() => {});
    }
    await deleteCloudProduct(productId).catch((err) =>
      console.warn('Could not delete product from Firestore:', err)
    );
    showToast(`✓ Removed "${targetName}" from catalog.`);
  };

  const handleBulkImportProducts = async (newProducts: Product[]) => {
    let addedCount = 0;
    let updatedCount = 0;

    setProducts((prev) => {
      const updated = [...prev];

      newProducts.forEach((newP) => {
        const existingIdx = updated.findIndex(
          (p) =>
            (p.sku && newP.sku && p.sku.toLowerCase().trim() === newP.sku.toLowerCase().trim()) ||
            p.id === newP.id ||
            p.name.toLowerCase().trim() === newP.name.toLowerCase().trim()
        );

        if (existingIdx >= 0) {
          updated[existingIdx] = {
            ...updated[existingIdx],
            ...newP,
            id: updated[existingIdx].id,
          };
          updatedCount++;
        } else {
          updated.unshift(newP);
          addedCount++;
        }
      });

      return updated;
    });

    showToast(
      `Bulk Catalog Import: ${newProducts.length} items processed (${addedCount} added, ${updatedCount} updated).`
    );
    setIsAdminProductOpen(false);

    await bulkSaveCloudProducts(newProducts).catch((err) =>
      console.warn('Could not persist bulk products to Firestore:', err)
    );
  };

  const handleSeedFromWordPress = async () => {
    const seeded = getSeededCatalogProducts();
    if (seeded.length > 0) {
      setProducts((prev) => mergeCatalogProducts(prev, seeded));
      await bulkSaveCloudProducts(seeded).catch(() => {});
      showToast(`✓ Cloud catalog synchronized with ${seeded.length} Rohal products.`);
    }
  };

  // Multi-Vendor Marketplace Handlers
  const handleRegisterVendor = (
    vendorData: Omit<
      VendorStore,
      'id' | 'createdAt' | 'status' | 'totalProducts' | 'totalSalesRevenue' | 'totalCommissionPaid' | 'netPayoutPending'
    >
  ) => {
    const newVendor: VendorStore = {
      ...vendorData,
      id: `vdr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
      totalProducts: 0,
      totalSalesRevenue: 0,
      totalCommissionPaid: 0,
      netPayoutPending: 0,
      isVerified: false,
    };
    setVendors((prev) => [newVendor, ...prev]);
    showToast(`Store "${newVendor.storeName}" registered! Account is pending administrator activation.`);
  };

  const handleUpdateVendorStatus = (vendorId: string, newStatus: VendorStatus, approvedBy?: string) => {
    setVendors((prev) =>
      prev.map((v) => {
        if (v.id !== vendorId) return v;
        return {
          ...v,
          status: newStatus,
          approvedAt: newStatus === 'active' ? new Date().toISOString() : v.approvedAt,
          approvedBy:
            newStatus === 'active' ? approvedBy || staffUser?.name || 'Administrator' : v.approvedBy,
          isVerified: newStatus === 'active' ? true : v.isVerified,
        };
      })
    );

    // Update product approval flag for this vendor's catalog items
    setProducts((prev) =>
      prev.map((p) => {
        if (p.vendorId !== vendorId) return p;
        return {
          ...p,
          isVendorApproved: newStatus === 'active',
        };
      })
    );

    const statusLabel =
      newStatus === 'active'
        ? 'Activated & Approved'
        : newStatus === 'suspended'
        ? 'Suspended'
        : newStatus === 'rejected'
        ? 'Rejected'
        : newStatus;
    showToast(`Vendor account updated to ${statusLabel}.`);
  };

  const handleUpdateVendorCommission = (vendorId: string, commissionPercent: number) => {
    setVendors((prev) =>
      prev.map((v) => (v.id === vendorId ? { ...v, commissionRatePercent: commissionPercent } : v))
    );
    showToast(`Vendor commission rate set to ${commissionPercent}%.`);
  };

  const handleDeleteVendor = (vendorId: string) => {
    setVendors((prev) => prev.filter((v) => v.id !== vendorId));
    showToast('Vendor store profile removed.');
  };

  const handleAddVendorProduct = (vendorId: string, productData: Omit<Product, 'id'>) => {
    const vendor = vendors.find((v) => v.id === vendorId);
    if (!vendor || vendor.status !== 'active') {
      showToast('Vendor account must be activated by administrator before adding products.');
      return;
    }

    const newProd: Product = {
      ...productData,
      id: `prod-vdr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      vendorId: vendor.id,
      vendorName: vendor.storeName,
      vendorLocation: [vendor.townOrCity || vendor.subcounty, vendor.county].filter(Boolean).join(', '),
      isVendorApproved: true,
    };

    setProducts((prev) => [newProd, ...prev]);
    setVendors((prev) =>
      prev.map((v) => (v.id === vendorId ? { ...v, totalProducts: (v.totalProducts || 0) + 1 } : v))
    );
    saveCloudProduct(newProd).catch(() => {});
    showToast(`Product "${newProd.name.slice(0, 25)}..." added to vendor catalog!`);
  };

  const handleDeleteVendorProduct = (productId: string) => {
    handleDeleteProduct(productId);
  };

  // Coupons & Discounts Handlers
  const handleSaveCoupon = (coupon: Coupon) => {
    setCoupons((prev) => {
      const existsIndex = prev.findIndex(
        (c) => c.id === coupon.id || c.code.toUpperCase() === coupon.code.toUpperCase()
      );
      if (existsIndex >= 0) {
        const next = [...prev];
        next[existsIndex] = coupon;
        return next;
      }
      return [coupon, ...prev];
    });
    showToast(`Coupon "${coupon.code}" saved and published.`);
  };

  const handleDeleteCoupon = (couponId: string) => {
    setCoupons((prev) => prev.filter((c) => c.id !== couponId));
    showToast('Coupon code deleted.');
  };

  const handleSaveSettings = async (newSettings: SystemSettings) => {
    const resolvedKeywords = newSettings.metaKeywords ?? newSettings.seoKeywords ?? '';
    const normalizedSettings: SystemSettings = {
      ...newSettings,
      metaKeywords: resolvedKeywords,
      seoKeywords: resolvedKeywords,
    };
    setSystemSettings(normalizedSettings);
    applyDynamicMetaTags(normalizedSettings, seoConfig);
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(normalizedSettings));
    if (isLaravelBackendConfigured()) {
      saveLaravelSettings(normalizedSettings).catch(() => {});
    }
    try {
      await saveCloudSettings(normalizedSettings);
    } catch (err) {
      console.warn('Firestore settings sync failed:', err);
    }
    showToast('System configuration & Dynamic SEO meta tags updated.');
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    newStatus: OrderStatus,
    paymentStatus?: 'pending' | 'completed' | 'failed',
    mpesaReceipt?: string
  ) => {
    const targetOrder = orders.find((ord) => ord.id === orderId || ord.orderNumber === orderId);
    if (!targetOrder) return;

    const emailEnabled = shouldSendOrderStatusEmail(systemSettings, newStatus);
    const nowStr = new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });
    const statusNote = mpesaReceipt
      ? `Verified M-Pesa Receipt #${mpesaReceipt}`
      : `Order updated to ${newStatus.replace('_', ' ').toUpperCase()}`;

    const updatedOrder: Order = {
      ...targetOrder,
      status: newStatus,
      payment: {
        ...targetOrder.payment,
        ...(paymentStatus ? { status: paymentStatus } : {}),
        ...(mpesaReceipt ? { mpesaReceipt } : {}),
      },
      timeline: [
        ...targetOrder.timeline,
        {
          title: `Status Update: ${newStatus.replace('_', ' ').toUpperCase()}`,
          timestamp: `Today, ${nowStr}`,
          completed: true,
          description: statusNote,
        },
      ],
    };

    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId || ord.orderNumber === orderId ? updatedOrder : ord))
    );

    if (isLaravelBackendConfigured()) {
      updateLaravelOrder(updatedOrder).catch(() => {});
    }
    await saveCloudOrder(updatedOrder).catch((err) =>
      console.warn('Could not persist order status update to Firestore:', err)
    );

    if (emailEnabled && targetOrder.customer?.email) {
      try {
        const emailRes = await sendOrderStatusEmailViaBackend(
          updatedOrder,
          newStatus,
          systemSettings,
          statusNote,
          staffToken || undefined
        );
        if (emailRes.sent) {
          showToast(
            `Order updated to ${newStatus.replace('_', ' ').toUpperCase()} · Email notice logged for ${targetOrder.customer.email}`
          );
        } else {
          showToast(
            `Order updated to ${newStatus.replace('_', ' ').toUpperCase()} (${emailRes.error})`
          );
        }
      } catch (err: any) {
        showToast(
          `Order updated to ${newStatus.replace('_', ' ').toUpperCase()} (${err?.message || 'email notice skipped'})`
        );
      }
    } else {
      showToast(`Order status updated to ${newStatus.replace('_', ' ').toUpperCase()}`);
    }
  };

  const handleRetryMpesa = async (order: Order) => {
    const mpesaCfg = getMpesaPluginConfig(plugins);
    if (mpesaCfg.relayEndpointUrl && /^https?:\/\//i.test(mpesaCfg.relayEndpointUrl)) {
      try {
        showToast(`Initiating Lipa na M-Pesa STK Push for ${order.orderNumber}...`);
        const res = await fetch(`${mpesaCfg.relayEndpointUrl.replace(/\/$/, '')}/stkpush`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: order.customer.phoneNumber,
            amount: order.total,
            orderNumber: order.orderNumber,
            accountReference: mpesaCfg.accountReference || order.orderNumber,
            transactionDesc: `Payment for ${order.orderNumber}`,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast(data.customerMessage || `STK Push prompt dispatched to ${order.customer.phoneNumber}!`);
        } else {
          showToast(`M-Pesa Relay Error: ${data.error || `HTTP ${res.status}`}`);
        }
      } catch {
        showToast('Could not reach external HTTPS M-Pesa STK relay. Pay directly via Paybill 4114283.');
      }
      return;
    }

    showToast(
      `Pay directly via M-Pesa Paybill ${mpesaCfg.paybillNumber || '4114283'} · Account: ${order.orderNumber}`
    );
  };

  // Cart operations
  const handleAddToCart = (product: Product, quantity = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
    trackCommerceEvent(plugins, 'add_to_cart', {
      item_id: product.id,
      item_name: product.name,
      price: product.price,
      quantity,
    });
    showToast(`Added "${product.name.slice(0, 28)}..." to cart`);
  };

  const handleUpdateQuantity = (productId: string, qty: number) => {
    if (qty <= 0) {
      handleRemoveItem(productId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity: qty } : item))
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleBuyNow = (product: Product, quantity = 1) => {
    handleAddToCart(product, quantity);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  // Product review submission & moderation handlers connected to Reviews Plugins + Firestore
  const handleAddProductReview = (
    productId: string,
    reviewData: {
      author: string;
      location: string;
      rating: number;
      comment: string;
      verifiedPurchase: boolean;
    }
  ) => {
    if (!reviewsConfig.allowNewReviews) {
      showToast('New review submissions are currently paused by Reviews plugin settings.');
      return;
    }

    const moderationStatus: 'published' | 'pending' =
      reviewsConfig.moderationMode === 'require_approval' ? 'pending' : 'published';

    const newReview: Review = {
      id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      author: reviewData.author.trim(),
      location: reviewData.location.trim() || 'Kenya',
      rating: reviewData.rating,
      date: new Date().toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      comment: reviewData.comment.trim(),
      verifiedPurchase: reviewData.verifiedPurchase,
      helpfulCount: 0,
      moderationStatus,
    };

    let productName = '';
    setProducts((prevProducts) =>
      prevProducts.map((p) => {
        if (p.id !== productId) return p;
        productName = p.name;
        const baseReviews = p.reviews && p.reviews.length > 0 ? p.reviews : getDefaultReviewsForProduct(p);
        const updatedReviews: Review[] = [newReview, ...baseReviews];
        const updatedProduct = recomputeProductRatings(p, updatedReviews);

        if (selectedProduct && selectedProduct.id === productId) {
          setSelectedProduct(updatedProduct);
        }

        saveCloudProduct(updatedProduct).catch(() => {});
        return updatedProduct;
      })
    );

    if (isLaravelBackendConfigured()) {
      submitLaravelReview(productId, newReview).catch(() => {});
    }
    saveCloudReview({
      ...newReview,
      productId,
      productName,
    }).catch(() => {});

    trackCommerceEvent(plugins, 'submit_review', {
      product_id: productId,
      rating: newReview.rating,
      moderation_status: moderationStatus,
    });

    showToast(
      moderationStatus === 'pending'
        ? '✓ Review submitted and queued for admin moderation approval.'
        : `✓ Your ${newReview.rating}-star review has been published!`
    );
  };

  const handleModerateReview = (
    productId: string,
    reviewId: string,
    status: 'published' | 'pending' | 'rejected'
  ) => {
    let productName = '';
    let targetReview: Review | null = null;

    setProducts((prevProducts) =>
      prevProducts.map((p) => {
        if (p.id !== productId) return p;
        productName = p.name;
        const updatedReviews = (p.reviews || []).map((r) => {
          if (r.id !== reviewId) return r;
          targetReview = { ...r, moderationStatus: status };
          return targetReview;
        });
        const updatedProduct = recomputeProductRatings(p, updatedReviews);

        if (selectedProduct && selectedProduct.id === productId) {
          setSelectedProduct(updatedProduct);
        }
        saveCloudProduct(updatedProduct).catch(() => {});
        return updatedProduct;
      })
    );

    if (isLaravelBackendConfigured()) {
      moderateLaravelReview(reviewId, status).catch(() => {});
    }
    if (targetReview) {
      saveCloudReview({ ...(targetReview as Review), productId, productName }).catch(() => {});
    }
    showToast(`Review status set to ${status}.`);
  };

  const handleDeleteReview = (productId: string, reviewId: string) => {
    setProducts((prevProducts) =>
      prevProducts.map((p) => {
        if (p.id !== productId) return p;
        const updatedReviews = (p.reviews || []).filter((r) => r.id !== reviewId);
        const updatedProduct = recomputeProductRatings(p, updatedReviews);
        if (selectedProduct && selectedProduct.id === productId) {
          setSelectedProduct(updatedProduct);
        }
        saveCloudProduct(updatedProduct).catch(() => {});
        return updatedProduct;
      })
    );
    if (isLaravelBackendConfigured()) {
      deleteLaravelReview(reviewId).catch(() => {});
    }
    deleteCloudReview(reviewId).catch(() => {});
    showToast('Review deleted cleanly.');
  };

  // Wishlist toggle
  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      if (prev.includes(productId)) {
        showToast('Removed from Saved Items');
        return prev.filter((id) => id !== productId);
      } else {
        showToast('Saved to your favorites');
        return [...prev, productId];
      }
    });
  };

  // Promo & Coupon code validation
  const handleApplyPromo = (code: string) => {
    const clean = code.trim().toUpperCase();
    const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

    // 1. Check multi-vendor store coupons first
    const matchedStoreCoupon = coupons.find((c) => c.code.toUpperCase() === clean);
    if (matchedStoreCoupon) {
      const res = validateAndApplyCoupon(clean, subtotal, coupons, cartItems);
      if (res.isValid) {
        setPromoCode(clean);
        setDiscountAmount(res.discountAmount);
        // Increment usage count
        setCoupons((prev) =>
          prev.map((c) => (c.code.toUpperCase() === clean ? { ...c, timesUsed: c.timesUsed + 1 } : c))
        );
        return { success: true, message: res.message };
      }
      return { success: false, message: res.message };
    }

    // 2. Check dynamic admin-configured promotions coupons
    const matchedCoupon = promotionsConfig?.coupons?.find(
      (c) => c.code.toUpperCase() === clean && c.isActive
    );
    if (matchedCoupon) {
      if (matchedCoupon.minOrderAmount && subtotal < matchedCoupon.minOrderAmount) {
        return {
          success: false,
          message: `Voucher requires a minimum order of ${formatKSh(matchedCoupon.minOrderAmount)}`,
        };
      }
      let discount = 0;
      if (matchedCoupon.discountType === 'percent') {
        discount = Math.round(subtotal * (matchedCoupon.discountValue / 100));
        if (matchedCoupon.maxDiscountCap && discount > matchedCoupon.maxDiscountCap) {
          discount = matchedCoupon.maxDiscountCap;
        }
      } else {
        discount = matchedCoupon.discountValue;
      }
      setPromoCode(clean);
      setDiscountAmount(discount);
      return {
        success: true,
        message: `${matchedCoupon.description || clean}: Saved ${formatKSh(discount)}!`,
      };
    }

    if (cmsContent.promoCode && clean === cmsContent.promoCode.toUpperCase()) {
      const discount = Math.round(subtotal * (cmsContent.promoDiscountPercent / 100));
      setPromoCode(clean);
      setDiscountAmount(discount);
      return {
        success: true,
        message: `${cmsContent.promoDiscountPercent}% Store Promo applied! Saved ${formatKSh(discount)}`,
      };
    }
    return { success: false, message: 'Invalid or expired voucher code.' };
  };

  // Available brands calculation
  const availableBrands = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      map.set(p.brand, (map.get(p.brand) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [products]);

  // Price bounds
  const priceBounds = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    products.forEach((p) => {
      if (p.price < min) min = p.price;
      if (p.price > max) max = p.price;
    });
    return { min: 0, max: Math.ceil(max / 1000) * 1000 };
  }, [products]);

  // Filter Updates
  const updateFilter = (updates: Partial<FilterState>) => {
    setFilterState((prev) => ({ ...prev, ...updates }));
  };

  const handleResetFilters = () => {
    setFilterState({
      query: '',
      category: 'All',
      subcategories: [],
      brands: [],
      minPrice: priceBounds.min,
      maxPrice: priceBounds.max,
      conditions: [],
      minRating: 0,
      inStockOnly: false,
      expressOnly: false,
      onSaleOnly: false,
      ram: [],
      storage: [],
      sortBy: 'popular',
      viewMode: filterState.viewMode,
    });
  };

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    return (products || [])
      .filter((product) => {
        if (!product) return false;

        // Vendor approval gate: only show vendor items if account/item is approved by administrator
        if (product.vendorId && product.isVendorApproved === false) {
          return false;
        }

        // Query filter (including precise SKU Stock Keeping Unit lookup & specs)
        if (filterState.query?.trim()) {
          const q = filterState.query.toLowerCase().trim();
          const cleanQ = q.replace(/[^a-z0-9]/gi, '');
          const cleanSku = (product.sku || '').toLowerCase().replace(/[^a-z0-9]/gi, '');

          const matchName = product.name?.toLowerCase().includes(q) || false;
          const matchBrand = product.brand?.toLowerCase().includes(q) || false;
          const matchCat = product.category?.toLowerCase().includes(q) || false;
          const matchSub = product.subcategory?.toLowerCase().includes(q) || false;
          const matchTags = product.tags?.some((t) => t.toLowerCase().includes(q)) || false;
          const matchSku =
            (product.sku?.toLowerCase().includes(q) || false) ||
            (cleanQ.length >= 2 && cleanSku.includes(cleanQ));
          const matchDesc = product.description?.toLowerCase().includes(q) || false;
          const matchSpecs =
            (product.specs?.processor?.toLowerCase().includes(q) ||
              product.specs?.ram?.toLowerCase().includes(q) ||
              product.specs?.storage?.toLowerCase().includes(q)) ||
            false;

          if (!matchName && !matchBrand && !matchCat && !matchSub && !matchTags && !matchSku && !matchDesc && !matchSpecs) {
            return false;
          }
        }

        // Category filter
        if (filterState.category && filterState.category !== 'All' && product.category !== filterState.category) {
          return false;
        }

        // Subcategories filter
        if (
          (filterState.subcategories?.length || 0) > 0 &&
          !filterState.subcategories?.includes(product.subcategory)
        ) {
          return false;
        }

        // Brands filter
        if ((filterState.brands?.length || 0) > 0 && !filterState.brands?.includes(product.brand)) {
          return false;
        }

        // Price range
        if (product.price < (filterState.minPrice ?? 0) || product.price > (filterState.maxPrice ?? Infinity)) {
          return false;
        }

        // Condition
        if (
          (filterState.conditions?.length || 0) > 0 &&
          !filterState.conditions?.includes(product.condition)
        ) {
          return false;
        }

        // Rating
        if ((filterState.minRating ?? 0) > 0 && product.rating < (filterState.minRating ?? 0)) {
          return false;
        }

        // In Stock
        if (filterState.inStockOnly && !product.inStock) {
          return false;
        }

        // Express
        if (filterState.expressOnly && !product.isExpressDelivery) {
          return false;
        }

        // On Sale
        if (filterState.onSaleOnly && !product.isFlashSale && !product.discountPercent) {
          return false;
        }

        // RAM spec filter
        if ((filterState.ram?.length || 0) > 0) {
          const ramString = product.specs?.ram || '';
          const matchesRam = filterState.ram?.some((r) =>
            ramString.toLowerCase().includes(r.toLowerCase())
          );
          if (!matchesRam) return false;
        }

        return true;
      })
      .sort((a, b) => {
        switch (filterState.sortBy) {
          case 'price-asc':
            return a.price - b.price;
          case 'price-desc':
            return b.price - a.price;
          case 'rating':
            return b.rating - a.rating;
          case 'discount':
            return (b.discountPercent || 0) - (a.discountPercent || 0);
          case 'newest':
            return b.id.localeCompare(a.id);
          case 'popular':
          default:
            return b.soldUnits - a.soldUnits;
        }
      });
  }, [products, filterState]);

  // Active filters array for pill tags
  const activeFilterPills = useMemo(() => {
    const pills: { label: string; onRemove: () => void }[] = [];

    if (filterState.query) {
      pills.push({
        label: `"${filterState.query}"`,
        onRemove: () => updateFilter({ query: '' }),
      });
    }

    if (filterState.category !== 'All') {
      pills.push({
        label: `Category: ${filterState.category}`,
        onRemove: () => updateFilter({ category: 'All' }),
      });
    }

    filterState.subcategories.forEach((sub) => {
      pills.push({
        label: sub,
        onRemove: () =>
          updateFilter({
            subcategories: filterState.subcategories.filter((s) => s !== sub),
          }),
      });
    });

    filterState.brands.forEach((brand) => {
      pills.push({
        label: `Brand: ${brand}`,
        onRemove: () =>
          updateFilter({
            brands: filterState.brands.filter((b) => b !== brand),
          }),
      });
    });

    filterState.conditions.forEach((cond) => {
      pills.push({
        label: cond,
        onRemove: () =>
          updateFilter({
            conditions: filterState.conditions.filter((c) => c !== cond),
          }),
      });
    });

    if (filterState.minPrice > priceBounds.min || filterState.maxPrice < priceBounds.max) {
      pills.push({
        label: `${formatKSh(filterState.minPrice)} - ${formatKSh(filterState.maxPrice)}`,
        onRemove: () =>
          updateFilter({
            minPrice: priceBounds.min,
            maxPrice: priceBounds.max,
          }),
      });
    }

    if (filterState.minRating > 0) {
      pills.push({
        label: `${filterState.minRating}+ Stars`,
        onRemove: () => updateFilter({ minRating: 0 }),
      });
    }

    if (filterState.expressOnly) {
      pills.push({
        label: 'Express Delivery',
        onRemove: () => updateFilter({ expressOnly: false }),
      });
    }

    if (filterState.inStockOnly) {
      pills.push({
        label: 'In Stock Only',
        onRemove: () => updateFilter({ inStockOnly: false }),
      });
    }

    if (filterState.onSaleOnly) {
      pills.push({
        label: 'On Sale / Deals',
        onRemove: () => updateFilter({ onSaleOnly: false }),
      });
    }

    filterState.ram.forEach((r) => {
      pills.push({
        label: `RAM: ${r}`,
        onRemove: () => updateFilter({ ram: filterState.ram.filter((item) => item !== r) }),
      });
    });

    return pills;
  }, [filterState, priceBounds]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f1f2f4]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-xl border border-slate-700 flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Authenticated Staff Admin Bar (Only visible to logged-in personnel) */}
      {staffUser && (
        <AdminBar
          staffUser={staffUser}
          activeThemeId={activeThemeId}
          onOpenWordPressCMS={() => setIsWordPressCMSOpen(true)}
          onOpenMpesaApi={() => setIsMpesaApiOpen(true)}
          onOpenOrders={() => setIsAdminOrdersOpen(true)}
          onOpenAddProduct={handleOpenAddProduct}
          onOpenUploadProducts={handleOpenUploadProducts}
          onOpenPlugins={handleOpenPlugins}
          onOpenSliderDesigner={() => setIsSliderDesignerOpen(true)}
          onOpenSettings={() => handleOpenAdminSettings('products')}
          onOpenLoyaltySettings={() => handleOpenAdminSettings('loyalty')}
          onOpenCpanelDeploy={() => handleOpenAdminSettings('cpanel')}
          onLogout={handleStaffLogout}
          siteUrl={cmsContent.siteUrl}
          ordersCount={orders.length}
          pendingPaymentCount={
            orders.filter(
              (o) => o.payment.status === 'pending' || o.status === 'pending_payment'
            ).length
          }
        />
      )}

      {/* Main Header */}
      <Header
        systemSettings={systemSettings}
        siteUrl={cmsContent.siteUrl}
        searchQuery={filterState.query}
        onSearchChange={(query) => updateFilter({ query })}
        selectedCategory={filterState.category}
        onCategorySelect={(category) => updateFilter({ category, subcategories: [] })}
        cartItems={cartItems}
        wishlistIds={wishlistIds}
        compareCount={compareProductIds.length}
        onOpenCompare={() => setIsCompareModalOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenOrderTracking={() => setIsTrackingOpen(true)}
        onOpenServicesModal={() => setIsServicesOpen(true)}
        onOpenWordPressCMS={staffUser ? () => setIsWordPressCMSOpen(true) : undefined}
        onOpenMpesaApi={staffUser ? () => setIsMpesaApiOpen(true) : undefined}
        onOpenAdminSettings={() => handleOpenAdminSettings('products')}
        onOpenUploadProducts={handleOpenUploadProducts}
        onOpenAddProduct={handleOpenAddProduct}
        onOpenPlugins={handleOpenPlugins}
        activeThemeName={WP_THEMES[activeThemeId]?.name}
        topNoticeText={cmsContent.topNoticeText}
        topNoticeEnabled={cmsContent.topNoticeEnabled}
        onOpenCheckout={() => {
          if (cartItems.length === 0) {
            showToast('Your cart is empty. Add an item before checkout.');
            setIsCartOpen(true);
            return;
          }
          setIsCheckoutOpen(true);
        }}
        products={products}
        onSelectProduct={handleSelectProduct}
        staffUser={staffUser}
        onOpenStaffLogin={() => setIsStaffLoginOpen(true)}
        onLogoutStaff={handleStaffLogout}
        loyaltyPointsBalance={loyaltyAccount.pointsBalance}
        onOpenLoyaltyModal={() => setIsLoyaltyRewardsOpen(true)}
        onOpenVendorPortal={() => setIsVendorPortalOpen(true)}
      />

      {/* Hero & Promo Slider (shown on All Categories when no deep search is active) */}
      {!filterState.query && filterState.category === 'All' && (
        <HeroSection
          selectedCategory={filterState.category}
          onCategorySelect={(category) => updateFilter({ category, subcategories: [] })}
          onSelectSubcategory={(sub) => updateFilter({ subcategories: [sub] })}
          onOpenServicesModal={() => setIsServicesOpen(true)}
          onProductClick={handleSelectProduct}
          featuredProducts={products.slice(0, 4)}
          cmsContent={cmsContent}
          slides={heroSlides}
          onOpenSliderDesigner={() => setIsSliderDesignerOpen(true)}
          onBuyNow={(p) => handleBuyNow(p, 1)}
          allProducts={products}
          onOpenCheckout={() => {
            if (cartItems.length === 0) {
              showToast('Your cart is empty. Add an item before checkout.');
              setIsCartOpen(true);
              return;
            }
            setIsCheckoutOpen(true);
          }}
        />
      )}

      {/* Main Catalog & Advanced Filtering Area */}
      <main id="main-catalog-grid" className="max-w-7xl mx-auto px-4 py-6 flex-1 w-full scroll-mt-20">
        {/* Active Search Results Alert Bar (Shows immediately when typing 2 or 3 letters) */}
        {filterState.query?.trim() && (
          <div className="bg-gradient-to-r from-blue-50 via-slate-50 to-blue-50 border border-blue-200 rounded-lg py-2.5 px-3.5 mb-3 shadow-2xs flex flex-wrap items-center justify-between gap-2.5 animate-in fade-in duration-150">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-md bg-[#0052cc] text-white flex items-center justify-center font-bold shadow-2xs flex-shrink-0">
                <Search className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-blue-900 bg-blue-100 px-1.5 py-0.5 rounded">
                    Search
                  </span>
                  <h2 className="text-sm font-black text-slate-900">
                    Results for <span className="text-[#0052cc]">"{filterState.query}"</span>
                  </h2>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Showing <strong className="text-slate-900 font-bold">{filteredProducts.length}</strong> of {products.length} products matching your search
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => updateFilter({ query: '' })}
              className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-blue-200 rounded text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
            >
              <X className="w-3 h-3 text-rose-500" />
              <span>Clear</span>
            </button>
          </div>
        )}

        {/* Results Header Bar (Jumia Style) */}
        <div className="bg-white p-3.5 rounded-lg border border-gray-200 shadow-xs mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Mobile Filter Trigger */}
            <button
              onClick={() => setIsMobileFiltersOpen(true)}
              className="md:hidden bg-slate-900 text-white px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFilterPills.length > 0 && (
                <span className="bg-[#e61e2b] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {activeFilterPills.length}
                </span>
              )}
            </button>

            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900">
                {filterState.query?.trim() ? (
                  <span>
                    Search Results for <span className="text-[#0052cc]">"{filterState.query}"</span>
                  </span>
                ) : filterState.category === 'All' ? (
                  'All Computing & Tech Products'
                ) : (
                  filterState.category
                )}
              </h1>
              <p className="text-[11px] text-gray-500">
                Showing <strong className="text-slate-800">{filteredProducts.length}</strong> of{' '}
                {products.length} products
              </p>
            </div>
          </div>

          {/* Sorting & View Toggle */}
          <div className="flex items-center gap-3 text-xs">
            {/* Sort By Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 font-semibold hidden sm:inline">Sort by:</span>
              <select
                value={filterState.sortBy}
                onChange={(e) =>
                  updateFilter({ sortBy: e.target.value as FilterState['sortBy'] })
                }
                className="bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#0052cc]"
              >
                <option value="popular">Popularity / Best Sellers</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Product Rating</option>
                <option value="discount">Highest Discount %</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>

            {/* Grid / List Toggle */}
            <div className="hidden sm:flex items-center border border-gray-200 rounded overflow-hidden">
              <button
                onClick={() => updateFilter({ viewMode: 'grid' })}
                className={`p-1.5 transition-colors ${
                  filterState.viewMode === 'grid'
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-gray-500 hover:bg-gray-100'
                }`}
                title="Grid View"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => updateFilter({ viewMode: 'list' })}
                className={`p-1.5 transition-colors ${
                  filterState.viewMode === 'list'
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-gray-500 hover:bg-gray-100'
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeFilterPills.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mb-4 bg-white p-2.5 rounded-lg border border-gray-200 text-xs">
            <span className="text-[11px] font-bold text-gray-500 mr-1">Active Filters:</span>
            {activeFilterPills.map((pill, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 border border-amber-200 px-2 py-1 rounded-full text-xs font-semibold"
              >
                <span>{pill.label}</span>
                <button
                  onClick={pill.onRemove}
                  className="hover:text-red-600 focus:outline-none"
                  title="Remove filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button
              onClick={handleResetFilters}
              className="text-xs font-bold text-red-600 hover:text-red-700 ml-2 hover:underline"
            >
              Clear All
            </button>
          </div>
        )}

        {/* Catalog Grid with Sticky Filter Sidebar */}
        <div className="flex gap-4 items-start">
          {/* Left Sidebar */}
          <FilterSidebar
            filterState={filterState}
            onFilterChange={updateFilter}
            onResetFilters={handleResetFilters}
            availableBrands={availableBrands}
            priceBounds={priceBounds}
            totalResults={filteredProducts.length}
            isOpenMobile={isMobileFiltersOpen}
            onCloseMobile={() => setIsMobileFiltersOpen(false)}
            expressBadgeLabel={systemSettings?.expressBadgeLabel || 'Rohal Express'}
          />

          {/* Product Cards Container */}
          <div className="flex-1">
            {filteredProducts.length > 0 ? (
              <div
                className={
                  filterState.viewMode === 'list'
                    ? 'space-y-3'
                    : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3'
                }
              >
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelectProduct={handleSelectProduct}
                    onAddToCart={(p) => handleAddToCart(p)}
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    isCompared={compareProductIds.includes(product.id)}
                    onToggleCompare={handleToggleCompare}
                    viewMode={filterState.viewMode}
                    allProducts={products}
                    expressBadgeLabel={systemSettings?.expressBadgeLabel || 'EXPRESS'}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 p-10 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-blue-50 text-[#0052cc] flex items-center justify-center mx-auto">
                  <Search className="w-8 h-8 stroke-[2]" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {filterState.query?.trim()
                    ? `No products found matching "${filterState.query}"`
                    : 'No products match your filters'}
                </h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  {filterState.query?.trim()
                    ? 'Try searching with 2 or 3 letters of a brand (e.g. HP, Dell, Lenovo), category (e.g. POS, Laptop, Monitor), or SKU code.'
                    : 'Try adjusting the price range, unchecking specific brands, or resetting your filter criteria.'}
                </p>
                <div className="pt-2 flex items-center justify-center gap-2">
                  {filterState.query?.trim() && (
                    <button
                      type="button"
                      onClick={() => updateFilter({ query: '' })}
                      className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
                    >
                      Clear Search &amp; View All
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Secondary Storefront Sections below the All Computing & Tech Products catalog */}
      {!filterState.query && filterState.category === 'All' && (
        <div className="w-full pb-8">
          {/* Flash Sales with Live Timer */}
          <FlashSales
            products={products}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p)}
          />

          {/* Recently Viewed Products (Tracks last 5 clicked products via sessionStorage) */}
          <RecentlyViewedSection
            products={products}
            recentlyViewedIds={recentlyViewedIds}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p)}
            onClearHistory={handleClearRecentlyViewed}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
          />

          {/* Top Rated Products Section (4.5+ Average Rating from Customer Reviews) */}
          <TopRatedProductsSection
            products={products}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p)}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            reviewsConfig={reviewsConfig}
            onFilterByTopRated={() => {
              updateFilter({ minRating: 4.5, sortBy: 'rating' });
              const catalogEl = document.getElementById('main-catalog-grid');
              if (catalogEl) {
                catalogEl.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          />
        </div>
      )}

      {/* Jumia Style Footer */}
      <Footer
        systemSettings={systemSettings}
        onCategorySelect={(cat) => updateFilter({ category: cat, subcategories: [] })}
        onOpenServicesModal={() => setIsServicesOpen(true)}
        onOpenOrderTracking={() => setIsTrackingOpen(true)}
        onOpenStaffLogin={() => setIsStaffLoginOpen(true)}
        onOpenVendorPortal={() => setIsVendorPortalOpen(true)}
        onSubscribeNewsletter={handleSubscribeNewsletter}
        newsletterSubscribers={newsletterSubscribers}
      />

      {/* Modals & Slide-overs */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        isWishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        isCompared={selectedProduct ? compareProductIds.includes(selectedProduct.id) : false}
        onToggleCompare={handleToggleCompare}
        onAddReview={handleAddProductReview}
        systemSettings={systemSettings}
        cartItems={cartItems}
        allProducts={products}
        onSelectProduct={handleSelectProduct}
        reviewsConfig={reviewsConfig}
        barcodeConfig={barcodeConfig}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToCheckout={() => setIsCheckoutOpen(true)}
        discountAmount={discountAmount}
        promoCode={promoCode}
        onApplyPromo={handleApplyPromo}
        loyaltyPointsBalance={loyaltyAccount.pointsBalance}
        onOpenLoyaltyModal={() => setIsLoyaltyRewardsOpen(true)}
        loyaltyConfig={loyaltyConfig}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cartItems}
        discountAmount={discountAmount}
        promoCode={promoCode}
        loyaltyPointsBalance={loyaltyAccount.pointsBalance}
        systemSettings={systemSettings}
        plugins={plugins}
        onOrderSuccess={(order) => {
          setOrders((prev) => [order, ...prev]);
          setCartItems([]);

          const { updatedAccount } = processOrderLoyalty(
            loyaltyAccount,
            order.orderNumber,
            order.total,
            order.loyaltyPointsRedeemed || 0,
            loyaltyConfig
          );
          setLoyaltyAccount(updatedAccount);

          if (isLaravelBackendConfigured()) {
            saveLaravelOrder(order).catch(() => {});
          }
          saveCloudOrder(order).catch((err) =>
            console.warn('Could not persist order to Firestore:', err)
          );
        }}
      />

      <LoyaltyRewardsModal
        isOpen={isLoyaltyRewardsOpen}
        onClose={() => setIsLoyaltyRewardsOpen(false)}
        account={loyaltyAccount}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <OrderTrackingModal
        isOpen={isTrackingOpen}
        onClose={() => setIsTrackingOpen(false)}
        orders={orders}
        onRetryMpesa={handleRetryMpesa}
        systemSettings={systemSettings}
        kraConfig={kraConfig}
      />

      {/* Product Comparison Modal (Up to 3 Products Side-by-Side) */}
      <ProductComparisonModal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        products={products}
        comparedIds={compareProductIds}
        onRemoveProduct={handleRemoveFromCompare}
        onClearAll={handleClearCompare}
        onAddToCart={handleAddToCart}
        expressBadgeLabel={systemSettings?.expressBadgeLabel || 'Rohal Express'}
        onSelectProduct={(p) => {
          setIsCompareModalOpen(false);
          handleSelectProduct(p);
        }}
      />

      {/* Floating Compare Bar (Visible when 1+ products selected for comparison) */}
      <FloatingCompareBar
        comparedIds={compareProductIds}
        products={products}
        onOpenCompare={() => setIsCompareModalOpen(true)}
        onRemoveProduct={handleRemoveFromCompare}
        onClearAll={handleClearCompare}
      />

      <ServicesModal
        isOpen={isServicesOpen}
        onClose={() => setIsServicesOpen(false)}
        services={servicesList}
        contactPhone={systemSettings.phone1}
        contactEmail={systemSettings.email || 'info@rohal.co.ke'}
      />

      <SavedItemsModal
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistIds={wishlistIds}
        products={products}
        onRemoveFromWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onSelectProduct={handleSelectProduct}
      />

      {/* Admin Orders, Pending Payments & Delivery Logistics Modal (Authorized Personnel Only) */}
      {staffUser && (
        <AdminOrdersModal
          isOpen={isAdminOrdersOpen}
          onClose={() => setIsAdminOrdersOpen(false)}
          orders={orders}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          staffUser={staffUser}
          systemSettings={systemSettings}
          kraConfig={kraConfig}
        />
      )}

      {/* Admin Product Management Modal with Variables, Commission, Discounts, Comparison (Authorized Personnel Only) */}
      {staffUser && (
        <AdminProductModal
          isOpen={isAdminProductOpen}
          onClose={() => {
            setIsAdminProductOpen(false);
            setEditingProduct(null);
          }}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onBulkImportProducts={handleBulkImportProducts}
          initialProduct={editingProduct || undefined}
          defaultTab={adminProductDefaultTab}
          barcodeConfig={barcodeConfig}
        />
      )}

      {/* Admin System Configuration, Settings & Kenyan Logistics Modal (Authorized Personnel Only) */}
      {staffUser && (
        <AdminSettingsModal
          isOpen={isAdminSettingsOpen}
          onClose={() => setIsAdminSettingsOpen(false)}
          initialSettings={systemSettings}
          onSaveSettings={handleSaveSettings}
          staffUser={staffUser}
          staffToken={staffToken || undefined}
          orders={orders}
          newsletterSubscribers={newsletterSubscribers}
          initialTab={adminSettingsTab}
          onOpenUploadProducts={handleOpenUploadProducts}
          onOpenAddProduct={handleOpenAddProduct}
          products={products}
          onSelectProductToEdit={(p) => {
            setIsAdminSettingsOpen(false);
            setEditingProduct(p);
            setAdminProductDefaultTab('form');
            setIsAdminProductOpen(true);
          }}
          onDeleteProduct={handleDeleteProduct}
          onSeedFromWordPress={handleSeedFromWordPress}
          taxonomyConfig={taxonomyConfig}
          onSaveTaxonomy={handleSaveTaxonomy}
          loyaltyConfig={loyaltyConfig}
          onSaveLoyalty={handleSaveLoyalty}
          promotionsConfig={promotionsConfig}
          onSavePromotions={handleSavePromotions}
          servicesList={servicesList}
          onSaveServices={handleSaveServices}
          staffList={staffList}
          onSaveStaff={handleSaveStaff}
          onDeleteStaff={handleDeleteStaff}
          onApproveStaff={handleApproveStaff}
          onRejectStaff={handleRejectStaff}
          onUpdateStaffPassword={handleUpdateStaffPassword}
          onOpenMpesaApi={() => setIsMpesaApiOpen(true)}
          onLogoutStaff={handleStaffLogout}
          onModerateReview={handleModerateReview}
          onDeleteReview={handleDeleteReview}
          vendors={vendors}
          onUpdateVendorStatus={handleUpdateVendorStatus}
          onUpdateVendorCommission={handleUpdateVendorCommission}
          onDeleteVendor={handleDeleteVendor}
          coupons={coupons}
          onSaveCoupon={handleSaveCoupon}
          onDeleteCoupon={handleDeleteCoupon}
        />
      )}

      {/* Multi-Vendor Store Portal Modal */}
      <VendorPortalModal
        isOpen={isVendorPortalOpen}
        onClose={() => setIsVendorPortalOpen(false)}
        vendors={vendors}
        onRegisterVendor={handleRegisterVendor}
        onAddVendorProduct={handleAddVendorProduct}
        onDeleteVendorProduct={handleDeleteVendorProduct}
        products={products}
        orders={orders}
      />

      {/* WordPress Themes & CMS Studio Modal - PROTECTED: Restricted to Authorized Staff */}
      {staffUser && (
        <WordPressCMSModal
          isOpen={isWordPressCMSOpen}
          onClose={() => setIsWordPressCMSOpen(false)}
          cmsContent={cmsContent}
          onUpdateCmsContent={(updated) => {
            setCmsContent((prev) => {
              const next = { ...prev, ...updated };
              try {
                localStorage.setItem('rohal_cms_content_v1', JSON.stringify(next));
              } catch {}
              saveCloudSystemDoc('cms', next as unknown as Record<string, unknown>).catch(() => {});
              return next;
            });
            showToast('Updated WordPress CMS settings & synced to Cloud');
          }}
          activeThemeId={activeThemeId}
          onSelectTheme={(themeId) => {
            setActiveThemeId(themeId);
            setCmsContent((prev) => {
              const next = { ...prev, activeThemeId: themeId };
              try {
                localStorage.setItem('rohal_cms_content_v1', JSON.stringify(next));
              } catch {}
              saveCloudSystemDoc('cms', next as unknown as Record<string, unknown>).catch(() => {});
              return next;
            });
            showToast(`Switched theme to ${WP_THEMES[themeId].name}`);
          }}
          onOpenSliderDesigner={() => setIsSliderDesignerOpen(true)}
          productsCount={products.length}
          onSeedFromWordPress={handleSeedFromWordPress}
        />
      )}

      {/* Slider & Banner Designer Studio Modal */}
      <SliderDesignerModal
        isOpen={isSliderDesignerOpen}
        onClose={() => setIsSliderDesignerOpen(false)}
        slides={heroSlides}
        onSaveSlides={(newSlides) => {
          setHeroSlides(newSlides);
          saveHeroSlides(newSlides);
          showToast('Hero sliders saved & updated on homepage successfully!');
        }}
        products={products}
        categories={CATEGORIES_METADATA.map((c) => c.id as ProductCategory)}
      />

      {/* Safaricom Daraja M-Pesa Gateway Modal - PROTECTED: Restricted to Authorized Staff */}
      {staffUser && (
        <MpesaApiModal
          isOpen={isMpesaApiOpen}
          onClose={() => setIsMpesaApiOpen(false)}
        />
      )}

      {/* Staff & Admin Authentication Portal Modal */}
      <StaffLoginModal
        isOpen={isStaffLoginOpen}
        onClose={() => setIsStaffLoginOpen(false)}
        onLoginSuccess={handleStaffLoginSuccess}
        siteUrl={cmsContent.siteUrl}
      />

      {/* Floating Action Dock (Authorized Staff Controls Only) */}
      {staffUser && (
        <div className="fixed bottom-2.5 left-2 right-2 sm:right-auto sm:left-4 z-40 flex items-center gap-1.5 sm:gap-2 overflow-x-auto p-1.5 sm:p-0 bg-slate-950/95 sm:bg-transparent rounded-2xl sm:rounded-none backdrop-blur-md sm:backdrop-blur-none border border-slate-800 sm:border-none shadow-2xl sm:shadow-none scrollbar-none">
          <button
            onClick={() => handleOpenAdminSettings('products')}
            className="bg-slate-900 hover:bg-slate-800 text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold shadow-lg border border-slate-700 flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap min-h-[36px]"
            title="System Configuration, SEO & Delivery Settings (Admin)"
          >
            <span>⚙️ Settings</span>
          </button>

          <button
            onClick={() => setIsSliderDesignerOpen(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold shadow-lg border border-amber-400/50 flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap min-h-[36px]"
            title="Slider & Banner Studio: Upload artwork, design carousel slides, set product URLs or purchase links"
          >
            <span>🖼️ Sliders</span>
          </button>

          <button
            onClick={handleOpenUploadProducts}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold shadow-lg border border-emerald-500/50 flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap min-h-[36px]"
            title="Bulk CSV Product Upload & Catalog Importer"
          >
            <span>📤 Upload CSV</span>
          </button>

          <button
            onClick={handleOpenAddProduct}
            className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold shadow-lg border border-blue-400/50 flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap min-h-[36px]"
            title="Add New Single Product"
          >
            <span>+ Add Product</span>
          </button>

          <button
            onClick={handleOpenPlugins}
            className="bg-sky-700 hover:bg-sky-800 text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold shadow-lg border border-sky-500/50 flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap min-h-[36px]"
            title="Plugins & Extensions Hub"
          >
            <span>🧩 Plugins</span>
          </button>

          <button
            onClick={() => setIsAdminOrdersOpen(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold shadow-lg border border-amber-400/50 flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap min-h-[36px]"
            title="Admin Orders & Deliveries"
          >
            <span>📦 Orders ({orders.length})</span>
          </button>

          <button
            onClick={() => setIsMpesaApiOpen(true)}
            className="hidden sm:flex bg-emerald-800 hover:bg-emerald-900 text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold shadow-lg border border-emerald-600/50 items-center gap-1 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap min-h-[36px]"
            title="Open M-Pesa Paybill & Relay Settings (Admin)"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-300" />
            <span>M-Pesa</span>
          </button>

          {/* Direct Log Out Button in Bottom Dock */}
          <button
            id="dock-staff-logout-btn"
            onClick={handleStaffLogout}
            className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-full text-xs font-black shadow-lg border border-rose-400/60 flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap min-h-[36px]"
            title="Log Out Staff Account and Lock Admin Tools"
          >
            <span>🚪 Log Out</span>
          </button>
        </div>
      )}

      {/* Floating 'Chat with Support' Button (Bottom Right) */}
      <FloatingWhatsAppSupport
        systemSettings={systemSettings}
        products={products}
        selectedProduct={selectedProduct}
        whatsappConfig={whatsappConfig}
      />
    </div>
  );
}
