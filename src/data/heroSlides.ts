import { HeroSlide } from '../types';

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-hp-bundle',
    badge: 'OFFICIAL ROHAL CATALOG',
    title: 'High Performance Desktops & Business Laptops',
    subtitle:
      'HP 290 G4 Desktop Bundles & Core i5/i7 Workstations with Genuine Windows 11 Pro, 1-Year Warranty & Free Eldoret Setup.',
    highlight: 'From KSh 48,500',
    ctaText: 'View HP Desktop Bundle',
    category: 'Laptops & Computers',
    bgGradient: 'from-slate-950 via-slate-900 to-indigo-950',
    accentColor: 'text-amber-400',
    imageUrl:
      'https://images.unsplash.com/photo-1587831990711-23ca6441447b?auto=format&fit=crop&w=1200&q=80',
    actionType: 'product_url',
    productId: 'prod-hp-290-g4',
    productUrl: '/product/prod-hp-290-g4',
    directPurchase: false,
    isActive: true,
  },
  {
    id: 'slide-mpesa-daraja',
    badge: 'LIPA NA M-PESA ONLINE & EXPRESS DELIVERY',
    title: 'Direct Daraja STK Push & Free Station Pickup',
    subtitle:
      'Pay conveniently via Safaricom M-Pesa. Free local pickup at Tarita Centre 4th Flr Rm 33 Eldoret or countrywide doorstep dispatch.',
    highlight: 'Instant M-Pesa Prompt',
    ctaText: 'Instant M-Pesa Checkout',
    category: 'Laptops & Computers',
    bgGradient: 'from-emerald-950 via-slate-950 to-slate-900',
    accentColor: 'text-emerald-400',
    imageUrl:
      'https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&w=1200&q=80',
    actionType: 'checkout',
    directPurchase: false,
    isActive: true,
  },
  {
    id: 'slide-retail-pos',
    badge: 'KENYA RETAIL & e-TIMS HARDWARE',
    title: 'Touch POS Systems & Thermal Receipt Printers',
    subtitle:
      'Equip your supermarket, hardware store, or pharmacy with dual-screen POS, cash drawers, e-TIMS integration & barcode scanners.',
    highlight: 'KRA e-TIMS Ready',
    ctaText: 'Buy Touch POS Terminal',
    category: 'POS Systems & Retail',
    bgGradient: 'from-amber-950 via-slate-950 to-slate-900',
    accentColor: 'text-amber-400',
    imageUrl:
      'https://images.unsplash.com/photo-1556742044-3c52d6e88c62?auto=format&fit=crop&w=1200&q=80',
    actionType: 'direct_purchase',
    productId: 'prod-rohal-touch-pos',
    productUrl: '/product/prod-rohal-touch-pos',
    directPurchase: true,
    isActive: true,
  },
  {
    id: 'slide-redmi-deal',
    badge: '4G/5G SMARTPHONE DEALS',
    title: 'Xiaomi Redmi Note 13 4G (8GB RAM / 256GB)',
    subtitle:
      '108MP Ultra-Clear Triple Camera, 120Hz FHD+ AMOLED, 5000mAh Battery with 33W Fast Charger included in box.',
    highlight: 'KSh 24,500 Only',
    ctaText: 'Buy Redmi Note 13',
    category: 'Smartphones & Tablets',
    bgGradient: 'from-sky-950 via-slate-950 to-indigo-950',
    accentColor: 'text-sky-400',
    imageUrl:
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
    actionType: 'product_url',
    productId: 'prod-xiaomi-redmi-note13',
    productUrl: '/product/prod-xiaomi-redmi-note13',
    directPurchase: false,
    isActive: true,
  },
];

export const SLIDER_DESIGN_PRESETS = [
  {
    id: 'preset-laptops',
    name: 'Computing & Laptops Banner',
    badge: 'EXCLUSIVE TECH DEALS',
    title: 'Premium Core i5 & i7 Business Laptops',
    subtitle: 'HP, Dell & Lenovo with certified warranties, fast NVMe SSDs & genuine Windows.',
    highlight: 'Save up to 25%',
    ctaText: 'Shop Computing Deals',
    category: 'Laptops & Computers' as const,
    bgGradient: 'from-slate-950 via-slate-900 to-indigo-950',
    accentColor: 'text-amber-400',
    imageUrl: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'preset-pos',
    name: 'POS Systems & Retail Hardware',
    badge: 'KRA COMPLIANT RETAIL HARDWARE',
    title: 'Complete All-in-One Touch POS Solutions',
    subtitle: 'Dual touchscreen terminals, high-speed thermal printers, cash drawers & barcode scanners.',
    highlight: 'From KSh 58,000',
    ctaText: 'Buy POS Equipment',
    category: 'POS Systems & Retail' as const,
    bgGradient: 'from-amber-950 via-slate-950 to-slate-900',
    accentColor: 'text-amber-400',
    imageUrl: 'https://images.unsplash.com/photo-1556742044-3c52d6e88c62?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'preset-phones',
    name: 'Smartphones & Tablets Flash Sale',
    badge: 'FLASH SALE OFFERS',
    title: 'Samsung Galaxy, Xiaomi & Tecno Smartphones',
    subtitle: 'Brand new official Kenyan stock with Safaricom / Airtel 4G/5G VoLTE & full manufacturer warranty.',
    highlight: 'Next Day Delivery',
    ctaText: 'View Smartphone Deals',
    category: 'Smartphones & Tablets' as const,
    bgGradient: 'from-sky-950 via-slate-950 to-indigo-950',
    accentColor: 'text-sky-400',
    imageUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'preset-networking',
    name: 'Networking & CCTV Security',
    badge: 'COMMERCIAL INFRASTRUCTURE',
    title: 'MikroTik, TP-Link & Hikvision CCTV Systems',
    subtitle: 'Enterprise wireless routers, gigabit PoE switches & night-vision security camera packages.',
    highlight: 'Wholesale Pricing',
    ctaText: 'Explore Networking Gear',
    category: 'Networking & CCTV' as const,
    bgGradient: 'from-emerald-950 via-slate-950 to-teal-950',
    accentColor: 'text-emerald-400',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1200&q=80',
  },
];

const LOCAL_STORAGE_KEY = 'rohal_custom_hero_slides';

export function loadSavedHeroSlides(): HeroSlide[] {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load saved hero slides, falling back to defaults:', err);
  }
  return DEFAULT_HERO_SLIDES;
}

export function saveHeroSlides(slides: HeroSlide[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(slides));
  } catch (err) {
    console.error('Could not save hero slides to localStorage:', err);
  }
}
