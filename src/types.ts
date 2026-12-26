export type ProductCategory =
  | 'All'
  | 'Laptops & Computers'
  | 'Smartphones & Tablets'
  | 'POS Systems & Retail'
  | 'Computer Accessories'
  | 'Networking & CCTV'
  | 'Power & UPS'
  | 'Audio & Appliances';

export interface ProductVariableOption {
  label: string;
  priceModifier: number; // e.g. +3500 KSh
  skuSuffix?: string;
}

export interface ProductVariable {
  id: string;
  name: string; // e.g. "RAM Capacity", "Storage SSD", "Color Variant"
  options: ProductVariableOption[];
}

export interface Review {
  id: string;
  author: string;
  location: string;
  rating: number; // 1-5
  date: string;
  comment: string;
  verifiedPurchase: boolean;
  moderationStatus?: 'published' | 'pending' | 'rejected';
  helpfulCount?: number;
  productId?: string;
  productName?: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  subcategory: string;
  price: number; // In Kenyan Shillings (KSh)
  originalPrice?: number;
  discountPercent?: number;
  commission?: number; // Sales agent / affiliate commission in KSh or %
  variables?: ProductVariable[];
  rating: number; // 1-5
  reviewsCount: number;
  reviews?: Review[];
  inStock: boolean;
  stockUnits: number;
  soldUnits: number;
  condition: 'Brand New' | 'Certified Refurbished' | 'Open Box';
  isFlashSale?: boolean;
  isOfficialStore?: boolean;
  isExpressDelivery?: boolean; // Jumia Express style
  shippingCategory?: 'next_day' | 'standard' | 'express' | 'bulky' | string;
  deliveryEstimate?: 'Next Day Delivery' | '2-3 Days';
  images: string[];
  description: string;
  specs: {
    processor?: string;
    ram?: string;
    storage?: string;
    screenSize?: string;
    display?: string;
    os?: string;
    graphics?: string;
    battery?: string;
    connectivity?: string;
    warranty?: string;
    [key: string]: string | undefined;
  };
  warranty: string;
  sku: string;
  barcodeDataUrl?: string;
  barcodeFormat?: 'qr' | 'code128';
  tags: string[];
  vendorId?: string;
  vendorName?: string;
  vendorLocation?: string;
  isVendorApproved?: boolean;
  weightKg?: number;
  isDelicate?: boolean;
}

export interface FilterState {
  query: string;
  category: ProductCategory;
  subcategories: string[];
  brands: string[];
  minPrice: number;
  maxPrice: number;
  conditions: string[];
  minRating: number;
  inStockOnly: boolean;
  expressOnly: boolean;
  onSaleOnly: boolean;
  ram: string[];
  storage: string[];
  sortBy: 'popular' | 'price-asc' | 'price-desc' | 'rating' | 'discount' | 'newest';
  viewMode: 'grid' | 'list';
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CustomerDetails {
  fullName: string;
  phoneNumber: string;
  email: string;
  county: string;
  subcounty?: string;
  ward?: string;
  townOrCity: string;
  deliveryAddress: string;
  deliveryType?: 'pickup_station' | 'doorstep';
  selectedPickupStation?: {
    id: string;
    name: string;
    agency: string;
    landmark: string;
    address: string;
    fee: number;
    operatingHours: string;
    estimatedArrival: string;
  };
  deliveryMethod: string;
  notes?: string;
  deliveryInstructions?: string;
  specialInstructions?: string;
}

export type OrderStatus =
  | 'placed'
  | 'pending_payment'
  | 'confirmed'
  | 'packed'
  | 'in_transit'
  | 'delivered'
  | 'cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  loyaltyPointsEarned?: number;
  loyaltyPointsRedeemed?: number;
  loyaltyPointsDiscount?: number;
  couponCode?: string;
  couponDiscount?: number;
  customer: CustomerDetails;
  deliveryInstructions?: string;
  specialInstructions?: string;
  payment: {
    method: 'mpesa' | 'card' | 'cod';
    mpesaPhone?: string;
    mpesaReceipt?: string;
    checkoutRequestId?: string;
    merchantRequestId?: string;
    status: 'pending' | 'completed' | 'failed';
  };
  status: OrderStatus;
  timeline: {
    title: string;
    timestamp: string;
    completed: boolean;
    description: string;
  }[];
}

export interface LoyaltyTransaction {
  id: string;
  date: string;
  type: 'earned' | 'redeemed' | 'bonus';
  points: number;
  orderNumber?: string;
  amountKSh?: number;
  description: string;
}

export interface LoyaltyAccount {
  pointsBalance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  history: LoyaltyTransaction[];
}

export type UserRole = 'admin' | 'manager' | 'editor' | 'cashier' | 'customer';

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  roleTitle: string;
  phone: string;
  permissions: string[];
  department?: string;
  createdAt?: string;
  lastLogin?: string;
  isActive?: boolean;
  isApproved?: boolean;
  approvalStatus?: 'approved' | 'pending' | 'rejected';
  isOwner?: boolean;
  approvedBy?: string;
  approvedAt?: string;
}

export interface CustomPickupStation {
  id: string;
  name: string;
  county: string;
  subcounty: string;
  ward?: string;
  agency: string;
  landmark: string;
  address: string;
  fee: number; // in KSh
  operatingHours: string;
  estimatedArrival: string;
  badge?: string;
  active: boolean;
  createdAt?: string;
}

export interface DeliveryMethodOption {
  id: string;
  name: string;
  description: string;
  baseFee: number; // in KSh
  estimatedDays: string; // e.g. "Instant / Same Day", "Within 24 Hours", "1 - 3 Business Days"
  badge?: string; // e.g. "Fastest", "FREE", "Popular", "Economical"
  type: 'pickup_station' | 'doorstep' | 'express' | 'store_pickup' | 'custom';
  isEnabled: boolean;
  isDefault?: boolean;
  freeDeliveryEligible: boolean;
}

export interface ShippingRules {
  // Distance / Zone rates
  localBaseFee: number; // e.g. 50 for Eldoret / Uasin Gishu
  regionalBaseFee: number; // e.g. 140 for Rift Valley / Western
  nationalBaseFee: number; // e.g. 220 for Nairobi / Mombasa / Upcountry
  remoteCountySurcharge: number; // e.g. 120 for remote frontier counties
  perKmRate?: number;
  eldoretLocalKm?: number;
  // Pickup point parameters (Jumia-style economy pickup)
  nearPickupStationBaseFee?: number; // 50 KSh (50 bob floor for near pickup points)
  pickupTransitDays?: string; // e.g. "3 - 5 Business Days"
  // Weight parameters (cost calculated on kg)
  baseWeightAllowanceKg?: number; // e.g. 1.5 kg
  perKgRate?: number; // e.g. 45 KSh per kg beyond base allowance
  // Delicate / Fragile Electronics Handling
  delicateHandlingFee?: number; // e.g. 120 KSh for shock-resistant packaging
  // Urgency Speed Rates
  standardUrgencyFee?: number; // 0 KSh (3 - 5 days economy pickup)
  expressUrgencyFee?: number; // e.g. 200 KSh (Next-Day)
  priorityUrgencyFee?: number; // e.g. 420 KSh (Same-Day / Rush)
  // Enforced range bounds [50 to 1500]
  minFee?: number; // strictly 50 KSh (50 bob floor)
  maxFee?: number; // strictly 1500 KSh
  // Item Size / Bulk tiers (legacy compatibility)
  smallItemSurcharge?: number;
  mediumItemSurcharge?: number;
  bulkyItemSurcharge?: number;
  // High-Value Insurance Protection (legacy compatibility)
  enableValueInsurance?: boolean;
  highValueThreshold?: number;
  valueInsuranceRatePercent?: number;
  maxValueInsuranceFee?: number;
  standardSecurityFee?: number;
  highSecurityEscortFee?: number;
}

export interface OrderEmailNotificationsConfig {
  enabled: boolean;
  senderName: string;
  senderEmail: string;
  replyToEmail: string;
  bccStaffEmail: string;
  ccAdminOnAllChanges: boolean;
  attachPdfInvoice: boolean;
  includeTrackingLink: boolean;
  customFooterNote: string;
  triggers: Record<OrderStatus, boolean>;
}

export interface SystemSettings {
  storeName: string;
  tagline: string;
  currency: string;
  phone1: string;
  phone2: string;
  phone3?: string;
  email: string;
  address: string;
  workingHours: string;
  defaultPickupFee: number;
  defaultDoorstepFee: number;
  freeDeliveryThreshold: number;
  eldoretPickupFee?: number;
  eldoretDoorstepFee?: number;
  remoteCountySurcharge?: number;
  estimatedDeliveryDaysLocal?: string;
  estimatedDeliveryDaysUpcountry?: string;
  taxRatePercent: number;
  kraEtiMSNumber: string;
  enableCustomerOrderTracking: boolean;
  enableStockAlerts: boolean;
  enableOrderEmailNotifications?: boolean;
  emailNotificationsConfig?: OrderEmailNotificationsConfig;

  // Admin-configurable Express & hardcoded branding elements
  expressBadgeLabel?: string; // e.g., 'EXPRESS', 'JUMIA EXPRESS', 'ROHAL EXPRESS'
  expressDeliverySubtitle?: string; // e.g., 'Jumia-Style Express Next-Day Dispatch'
  expressSlaHours?: string; // e.g., '24-48 Hours'
  officialStoreBadgeText?: string; // e.g., 'Official Rohal Store'
  warrantyTermsText?: string; // e.g., '1 Year Official Warranty & Technical Support'
  returnPolicyText?: string; // e.g., '7 Days Free Returns & Exchanges'
  securePaymentBadgeText?: string; // e.g., 'Lipa na M-Pesa 100% Secure Instant Checkout'
  topAnnouncementText?: string; // Top banner announcement
  pickupStoreName?: string; // Eldoret Store physical station name

  // Configurable shipping & pickup locations & calculation rules
  customPickupStations?: CustomPickupStation[];
  shippingRules?: ShippingRules;
  deliveryMethods?: DeliveryMethodOption[];

  // SEO & Dynamic Meta Tag Manager
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  metaKeywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  canonicalUrl?: string;
  metaRobots?: string;

  // Logo & Visual Branding
  logoUrl?: string;
  logoText?: string;
  logoSubtext?: string;
  logoTagline?: string;

  // WhatsApp & Direct Communication
  whatsappNumber?: string;
  whatsappDefaultMessage?: string;

  // Theme & Brand Colors
  brandColor?: string;
  secondaryColor?: string;
  headerBgColor?: string;
}

export interface CategoryMeta {
  id: string;
  label: string;
  icon: string;
  description: string;
  subcategories: string[];
  itemCount?: number;
}

export interface TaxonomyConfig {
  categories: CategoryMeta[];
  brands: string[];
}

export interface LoyaltyConfig {
  enabled: boolean;
  programTitle: string;
  kshPerPoint: number;
  discountPerPoint: number;
  welcomeBonusPoints: number;
  minPointsToRedeem: number;
}

export interface CouponRule {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minSpend: number;
  description: string;
  active: boolean;
}

export interface PromotionsConfig {
  announcementText: string;
  announcementEnabled: boolean;
  promoCode: string;
  promoDiscountPercent: number;
  coupons: CouponRule[];
  flashSaleActive: boolean;
  flashSaleHeadline: string;
  flashSaleEndsInHours: number;
}

export interface StoreServiceItem {
  id: string;
  title: string;
  category: 'pos' | 'training' | 'repair' | 'networking' | 'other';
  shortDesc: string;
  fullDesc: string;
  startingPriceKSh: number;
  turnaroundTime: string;
  icon: string;
  enabled: boolean;
}

export interface StoreInquiry {
  id: string;
  inquiryNumber: string;
  serviceId?: string;
  serviceTitle: string;
  serviceCategory?: string;
  customerName: string;
  phoneNumber: string;
  businessName?: string;
  details: string;
  destinationEmail?: string;
  status: 'new' | 'contacted' | 'resolved' | 'archived';
  adminNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MpesaConfig {
  environment: 'sandbox' | 'production';
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  shortcode: string;
  callbackUrl: string;
  accountReference: string;
  transactionDesc: string;
  isConfigured: boolean;
  lastTestedAt?: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
  source: string;
  interests?: string[];
  status: 'active' | 'unsubscribed';
}

export type PluginCategory =
  | 'payment'
  | 'tax'
  | 'marketing'
  | 'logistics'
  | 'inventory'
  | 'cms'
  | 'reviews'
  | 'security'
  | 'communication'
  | 'seo'
  | 'performance'
  | 'utilities';

export interface StorePlugin {
  id: string;
  name: string;
  slug?: string;
  category: PluginCategory;
  version: string;
  description: string;
  author: string;
  authorUrl?: string;
  isEnabled: boolean;
  isInstalled: boolean;
  iconType?: string;
  badge?: string;
  settings?: Record<string, any>;
  documentationUrl?: string;
  configSummary?: string;
  downloadCount?: number;
  rating?: number;
  wpSlug?: string;
  source?: 'core' | 'directory' | 'upload';
  installedAt?: string;
  requiresWpVersion?: string;
}

export interface HeroSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  highlight: string;
  ctaText: string;
  category: ProductCategory;
  bgGradient: string;
  accentColor: string;
  imageUrl: string;
  // Product destination or purchase trigger
  actionType: 'product_url' | 'direct_purchase' | 'category' | 'checkout';
  productUrl?: string; // Custom URL or relative path, e.g. /product/prod-hp-290-g4
  productId?: string;  // Associated catalog product ID
  directPurchase?: boolean;
  isActive?: boolean;
}

export type VendorStatus = 'pending_approval' | 'active' | 'suspended' | 'rejected';

export interface VendorStore {
  id: string;
  storeName: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  county: string;
  subcounty: string;
  townOrCity?: string;
  storeAddress: string;
  description: string;
  logoUrl?: string;
  bannerUrl?: string;
  commissionRatePercent: number; // e.g. 10 for 10%
  status: VendorStatus;
  approvedAt?: string;
  approvedBy?: string;
  createdAt: string;
  mpesaNumber?: string;
  bankAccountDetails?: string;
  totalProducts?: number;
  totalSalesRevenue?: number;
  totalCommissionPaid?: number;
  netPayoutPending?: number;
  isVerified?: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number; // percentage (e.g. 10%) or fixed KSh (e.g. 500)
  minSpend?: number;
  maxDiscount?: number;
  applicableCategory?: string;
  vendorId?: string; // Optional: coupon sponsored by specific vendor
  vendorName?: string;
  expiryDate: string; // ISO date
  usageLimit?: number;
  timesUsed: number;
  active: boolean;
  description: string;
}
