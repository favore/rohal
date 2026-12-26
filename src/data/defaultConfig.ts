import {
  TaxonomyConfig,
  LoyaltyConfig,
  PromotionsConfig,
  StoreServiceItem,
  CategoryMeta,
  DeliveryMethodOption,
} from '../types';

export const DEFAULT_DELIVERY_METHODS: DeliveryMethodOption[] = [
  {
    id: 'pickup_station',
    name: 'Rohal Pickup Station Hub / County Locker',
    description: 'Collect at your nearest secure Rohal county locker or partner collection station in any county or ward (3-5 days transit, lowest cost from 50 bob).',
    baseFee: 50,
    estimatedDays: '3 - 5 Business Days',
    badge: 'From 50 Bob (Cheapest)',
    type: 'pickup_station',
    isEnabled: true,
    freeDeliveryEligible: false,
  },
  {
    id: 'doorstep_standard',
    name: 'Standard Doorstep Courier Delivery (To Home / Office)',
    description: 'Direct courier delivery to your doorstep in any county or town (available when selected from options).',
    baseFee: 250,
    estimatedDays: '1 - 2 Business Days',
    badge: 'Doorstep Courier',
    type: 'doorstep',
    isEnabled: true,
    freeDeliveryEligible: false,
  },
  {
    id: 'express_same_day',
    name: 'Rohal Express Priority Dispatch (Same Day Delivery)',
    description: 'High-priority dispatch for urgent office, business, and school setups.',
    baseFee: 420,
    estimatedDays: 'Same-Day (Under 12h)',
    badge: 'Priority Rush',
    type: 'express',
    isEnabled: true,
    freeDeliveryEligible: false,
  },
  {
    id: 'upcountry_parcel',
    name: 'Rohal Countrywide Parcel Freight',
    description: 'Scheduled parcel & heavy hardware cargo to all 47 counties across Kenya.',
    baseFee: 350,
    estimatedDays: '2 - 3 Business Days',
    badge: 'Nationwide Cargo',
    type: 'custom',
    isEnabled: true,
    freeDeliveryEligible: false,
  },
  {
    id: 'eldoret_store_pickup',
    name: 'Eldoret Store Pickup (Tarita Centre 4th Flr Rm 33)',
    description: 'Direct in-person physical collection and hardware inspection at Rohal Technologies Eldoret.',
    baseFee: 50,
    estimatedDays: 'Instant / Same-Day',
    badge: 'Handling KSh 50',
    type: 'store_pickup',
    isEnabled: true,
    freeDeliveryEligible: false,
  },
];

export const DEFAULT_CATEGORIES: CategoryMeta[] = [
  {
    id: 'Laptops & Computers',
    label: 'Laptops & Computers',
    icon: 'Laptop',
    description: 'HP, Dell, Lenovo, MacBooks & Desktop Workstations',
    subcategories: ['Laptops', 'Desktops', 'Refurbished Laptops', 'Workstations'],
    itemCount: 5,
  },
  {
    id: 'Smartphones & Tablets',
    label: 'Smartphones & Tablets',
    icon: 'Smartphone',
    description: 'Nokia, Samsung Galaxy, Xiaomi, Tecno & iPhones',
    subcategories: ['Smartphones', 'Tablets', 'Feature Phones'],
    itemCount: 5,
  },
  {
    id: 'POS Systems & Retail',
    label: 'POS Systems & Software',
    icon: 'Store',
    description: 'Touch Terminals, Receipt Printers, Scanners & e-TIMS',
    subcategories: ['POS Terminals', 'Receipt Printers', 'Barcode Scanners', 'POS Software'],
    itemCount: 4,
  },
  {
    id: 'Computer Accessories',
    label: 'Computer Accessories',
    icon: 'HardDrive',
    description: 'Monitors, Keyboards, NVMe SSDs, External HDDs & Chargers',
    subcategories: ['Monitors', 'Keyboards & Mice', 'Storage & Drives', 'Cables & Adapters'],
    itemCount: 4,
  },
  {
    id: 'Networking & CCTV',
    label: 'Networking & CCTV',
    icon: 'ShieldCheck',
    description: 'Routers, Hikvision Kits, Cat6 Cables, IP Cameras',
    subcategories: ['Routers & Networking', 'CCTV & Security', 'Switches'],
    itemCount: 2,
  },
  {
    id: 'Power & UPS',
    label: 'Power & UPS',
    icon: 'Zap',
    description: 'APC & Mercury UPS Units, Inverters, Surge Guards',
    subcategories: ['UPS Units', 'Surge Protectors', 'Inverters'],
    itemCount: 2,
  },
  {
    id: 'Audio & Appliances',
    label: 'Appliances & TVs',
    icon: 'Tv',
    description: 'Digital Smart TVs, Microwaves, Air Fryers & Soundbars',
    subcategories: ['Kitchen Appliances', 'TVs & Entertainment'],
    itemCount: 3,
  },
];

export const DEFAULT_BRANDS: string[] = [
  'HP',
  'Dell',
  'Lenovo',
  'Apple',
  'Samsung',
  'Nokia',
  'Tecno',
  'Xiaomi',
  'Epson',
  'Xprinter',
  'Rohal',
  'Vitron',
  'Hikvision',
  'APC',
  'Mercury',
  'Logitech',
];

export const DEFAULT_TAXONOMY_CONFIG: TaxonomyConfig = {
  categories: DEFAULT_CATEGORIES,
  brands: DEFAULT_BRANDS,
};

export const DEFAULT_LOYALTY_CONFIG: LoyaltyConfig = {
  enabled: true,
  programTitle: 'Rohal Rewards Club',
  kshPerPoint: 100, // Earn 1 point per KSh 100 spent
  discountPerPoint: 1, // 1 point = KSh 1.00 discount
  welcomeBonusPoints: 0, // 0 welcome points (earned only via authentic purchases)
  minPointsToRedeem: 10,
};

export const DEFAULT_PROMOTIONS_CONFIG: PromotionsConfig = {
  announcementText: '',
  announcementEnabled: false,
  promoCode: '',
  promoDiscountPercent: 0,
  coupons: [],
  flashSaleActive: true,
  flashSaleHeadline: '⚡ Daily Eldoret Flash Deals - Up to 25% Off',
  flashSaleEndsInHours: 24,
};

export const DEFAULT_SERVICES: StoreServiceItem[] = [
  {
    id: 'srv-pos',
    title: 'POS Software Setup & KRA e-TIMS Integration',
    category: 'pos',
    shortDesc:
      'Complete retail POS software setup with thermal printer calibration and KRA e-TIMS electronic tax invoice compliance.',
    fullDesc:
      'We install, configure, and calibrate touch screen POS systems, thermal receipt printers, wireless barcode scanners, and direct KRA e-TIMS API transmission for supermarkets, pharmacies, wine & spirits, hardware stores, and restaurants in Kenya.',
    startingPriceKSh: 7500,
    turnaroundTime: 'Same Day (2-4 Hours)',
    icon: 'Store',
    enabled: true,
  },
  {
    id: 'srv-training',
    title: 'ICT Short Courses & Point of Sale Staff Training',
    category: 'training',
    shortDesc:
      'Hands-on practical training on POS cashier management, accounting software, and computer packages at Tarita Centre, Eldoret.',
    fullDesc:
      'Intensive short courses taught by certified IT engineers. Covers POS cashier checkout workflows, daily stock take reconciliation, thermal receipt printer troubleshooting, Windows & Office essentials, and basic computer repair.',
    startingPriceKSh: 4500,
    turnaroundTime: '1 - 2 Weeks Flexible',
    icon: 'GraduationCap',
    enabled: true,
  },
  {
    id: 'srv-repair',
    title: 'Laptop Diagnostics, Screen & Motherboard Repair',
    category: 'repair',
    shortDesc:
      'Expert hardware diagnosis, screen replacements, keyboard repairs, SSD high-speed upgrades, and deep dust-cleaning.',
    fullDesc:
      'State-of-the-art repair lab at Tarita Centre, Eldoret. Genuine OEM screens for HP, Dell, ThinkPad, Lenovo, and MacBooks. Same-day RAM and SSD upgrades with full data backup and Windows 11 installation.',
    startingPriceKSh: 1500,
    turnaroundTime: '2 - 24 Hours',
    icon: 'Wrench',
    enabled: true,
  },
  {
    id: 'srv-cctv',
    title: 'Networking, Wi-Fi Setup & CCTV Camera Installation',
    category: 'networking',
    shortDesc:
      'Structured Cat6 network cabling, office Wi-Fi range extension, and Hikvision HD/IP camera installation with mobile remote view.',
    fullDesc:
      'Professional network design for offices, schools, and business premises. CCTV surveillance with night-vision color, continuous recording, and real-time remote monitoring on your smartphone anywhere in Kenya.',
    startingPriceKSh: 12000,
    turnaroundTime: '1 - 3 Days',
    icon: 'ShieldCheck',
    enabled: true,
  },
];
