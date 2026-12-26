export type WordPressThemeId =
  | 'flatsome'
  | 'storefront'
  | 'astra'
  | 'woodmart'
  | 'jumia';

export interface WordPressThemeConfig {
  id: WordPressThemeId;
  name: string;
  tagline: string;
  description: string;
  author: string;
  version: string;
  previewColor: string;
  badgeStyle: 'pill' | 'sharp' | 'ribbon' | 'rounded';
  headerStyle: 'standard' | 'flat-compact' | 'dark-tech' | 'minimal';
  cardRadius: string;
  accentColor: string;
  accentHover: string;
  topBannerBg: string;
  brandAccent: string;
}

export const WP_THEMES: Record<WordPressThemeId, WordPressThemeConfig> = {
  flatsome: {
    id: 'flatsome',
    name: 'Flatsome Multi-Purpose Tech',
    tagline: '#1 Best-Selling WooCommerce Theme for Tech Stores',
    description: 'Modern, high-converting UX design with sticky sub-bars, clean category pills, and high-impact promotion banners.',
    author: 'UX-Themes (WordPress)',
    version: '3.19.4',
    previewColor: '#0052cc',
    badgeStyle: 'ribbon',
    headerStyle: 'standard',
    cardRadius: 'rounded-xl',
    accentColor: '#0052cc',
    accentHover: '#0747a6',
    topBannerBg: '#0f172a',
    brandAccent: '#0052cc',
  },
  storefront: {
    id: 'storefront',
    name: 'WooCommerce Storefront',
    tagline: 'Official Clean WooCommerce Core Theme',
    description: 'The definitive classic WordPress e-commerce framework with deep WooCommerce compatibility, clean lines, and intuitive navigation.',
    author: 'Automattic (WordPress Core)',
    version: '4.5.2',
    previewColor: '#96588a',
    badgeStyle: 'sharp',
    headerStyle: 'minimal',
    cardRadius: 'rounded-md',
    accentColor: '#7f54b3',
    accentHover: '#673ab7',
    topBannerBg: '#2c3338',
    brandAccent: '#7f54b3',
  },
  astra: {
    id: 'astra',
    name: 'Astra High-Performance Pro',
    tagline: 'Ultra-Fast Lightweight WordPress Architecture',
    description: 'Clean typography, minimal DOM overhead, spacious grids, and elegant neutral borders for high-ticket electronics.',
    author: 'Brainstorm Force',
    version: '4.8.1',
    previewColor: '#0284c7',
    badgeStyle: 'pill',
    headerStyle: 'flat-compact',
    cardRadius: 'rounded-lg',
    accentColor: '#0284c7',
    accentHover: '#0369a1',
    topBannerBg: '#0c4a6e',
    brandAccent: '#0284c7',
  },
  woodmart: {
    id: 'woodmart',
    name: 'WoodMart Electronics & Gadgets',
    tagline: 'Premium Dark-Tech Electronics Theme',
    description: 'High-density tech catalog layout with rich specification highlights, glowing badges, and dark contrast accents.',
    author: 'XTemos (WordPress)',
    version: '7.5.0',
    previewColor: '#10b981',
    badgeStyle: 'rounded',
    headerStyle: 'dark-tech',
    cardRadius: 'rounded-lg',
    accentColor: '#059669',
    accentHover: '#047857',
    topBannerBg: '#064e3b',
    brandAccent: '#10b981',
  },
  jumia: {
    id: 'jumia',
    name: 'Jumia Kenya Marketplace Theme',
    tagline: 'Familiar Kenyan E-Commerce Retail Framework',
    description: 'Vibrant African retail layout with prominent flash sales, official store badges, and familiar orange accents.',
    author: 'Rohal Custom E-Commerce',
    version: '2.1.0',
    previewColor: '#0052cc',
    badgeStyle: 'pill',
    headerStyle: 'standard',
    cardRadius: 'rounded-md',
    accentColor: '#0052cc',
    accentHover: '#0747a6',
    topBannerBg: '#1e293b',
    brandAccent: '#0052cc',
  },
};

export interface WordPressCMSContent {
  siteUrl: string;
  wpAdminUrl?: string;
  wpUsername?: string;
  wpApplicationPassword?: string;
  isCustomUrlConnected: boolean;
  activeThemeId: WordPressThemeId;
  topNoticeText: string;
  topNoticeEnabled: boolean;
  storeNotice: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroBadgeText: string;
  heroCtaText: string;
  promoCode: string;
  promoDiscountPercent: number;
  mpesaPaybillNumber: string;
  mpesaAccountNumber: string;
  lastSyncedAt: string;
}

export const DEFAULT_WP_CMS_CONTENT: WordPressCMSContent = {
  siteUrl: 'https://rohal.co.ke',
  wpAdminUrl: 'https://rohal.co.ke/wp-admin',
  wpUsername: 'admin',
  wpApplicationPassword: '',
  isCustomUrlConnected: false,
  activeThemeId: 'flatsome',
  topNoticeText: '',
  topNoticeEnabled: false,
  storeNotice: 'Official distributor for HP, Dell, Lenovo, Epson & POS accessories in Kenya. 100% Genuine with Warranty.',
  heroHeadline: 'Premium Laptops, POS Systems & Electronics in Kenya',
  heroSubheadline: 'Exclusive Eldoret tech warehouse deals delivered to your doorstep or local pickup station in Nairobi and countrywide with Lipa na M-Pesa.',
  heroBadgeText: 'Official WordPress E-Commerce CMS',
  heroCtaText: 'Shop Tech Deals',
  promoCode: '',
  promoDiscountPercent: 0,
  mpesaPaybillNumber: '4114283',
  mpesaAccountNumber: 'ROHALTECH',
  lastSyncedAt: 'Live (WordPress REST API v2)',
};

export const DEFAULT_CMS_CONTENT = DEFAULT_WP_CMS_CONTENT;

