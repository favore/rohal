import { StorePlugin, SystemSettings } from '../types';
import { BarcodeFormat } from './barcodeGenerator';
import { getLaravelApiBaseUrl } from './laravelBackend';

export const PLUGINS_UPDATED_EVENT = 'rohal:plugins-updated';

export function dispatchPluginsUpdated(plugins: StorePlugin[]): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(PLUGINS_UPDATED_EVENT, { detail: plugins }));
}

export function getPluginById(plugins: StorePlugin[], pluginId: string): StorePlugin | undefined {
  return (plugins || []).find((p) => p.id === pluginId || p.slug === pluginId);
}

export function isPluginActive(plugins: StorePlugin[], pluginId: string): boolean {
  const found = getPluginById(plugins, pluginId);
  return found ? Boolean(found.isInstalled && found.isEnabled) : true;
}

export interface ReviewsPluginConfig {
  enabled: boolean;
  allowNewReviews: boolean;
  moderationMode: 'auto_publish' | 'require_approval';
  requireVerifiedBadge: boolean;
  showLocationTag: boolean;
  minCommentLength: number;
  enableHelpfulVotes: boolean;
  showTopRatedShowcase: boolean;
  topRatedMinScore: number;
  topRatedMaxItems: number;
  syncRatingsToCatalog: boolean;
  activeReviewPluginNames: string[];
}

export function getReviewsPluginConfig(plugins: StorePlugin[]): ReviewsPluginConfig {
  const primary = getPluginById(plugins, 'plugin-reviews');
  const additionalReviewPlugins = (plugins || []).filter(
    (p) =>
      p.isInstalled &&
      p.isEnabled &&
      (p.category === 'reviews' ||
        p.id.includes('review') ||
        p.slug?.includes('review') ||
        p.slug?.includes('judgeme'))
  );

  // If primary reviews plugin is explicitly installed and disabled, respect disabled state
  const hasPrimary = Boolean(primary);
  const enabled = hasPrimary
    ? Boolean(primary?.isEnabled)
    : additionalReviewPlugins.length > 0;

  const s = primary?.settings || {};
  const judgeme = (plugins || []).find((p) => p.id === 'wp-plugin-judgeme-reviews' && p.isEnabled);
  const googleReviews = (plugins || []).find((p) => p.id === 'wp-plugin-google-reviews' && p.isEnabled);

  const moderationRaw = String(
    s.moderationMode || judgeme?.settings?.moderationMode || 'auto_publish'
  );

  return {
    enabled,
    allowNewReviews: s.allowNewReviews !== false && s.allowNewReviews !== 'false',
    moderationMode: moderationRaw === 'require_approval' ? 'require_approval' : 'auto_publish',
    requireVerifiedBadge:
      s.requireVerifiedBadge !== false &&
      s.requireVerifiedBadge !== 'false' &&
      (judgeme?.settings?.verifiedBuyerOnly !== false),
    showLocationTag: s.showLocationTag !== false && s.showLocationTag !== 'false',
    minCommentLength: Math.max(5, Number(s.minCommentLength) || 10),
    enableHelpfulVotes: s.enableHelpfulVotes !== false && s.enableHelpfulVotes !== 'false',
    showTopRatedShowcase:
      s.showTopRatedShowcase !== false &&
      s.showTopRatedShowcase !== 'false' &&
      googleReviews?.settings?.showStoreBadge !== false,
    topRatedMinScore: Number(s.topRatedMinScore) || 4.5,
    topRatedMaxItems: Math.min(12, Math.max(3, Number(s.topRatedMaxItems) || 6)),
    syncRatingsToCatalog: s.syncRatingsToCatalog !== false && s.syncRatingsToCatalog !== 'false',
    activeReviewPluginNames: additionalReviewPlugins.map((p) => p.name),
  };
}

export interface WhatsAppPluginConfig {
  enabled: boolean;
  phoneNumber: string;
  autoGreeting: string;
  enableOrderLinks: boolean;
}

export function getWhatsAppPluginConfig(
  plugins: StorePlugin[],
  settings?: SystemSettings
): WhatsAppPluginConfig {
  const plugin = getPluginById(plugins, 'plugin-whatsapp');
  const s = plugin?.settings || {};
  const enabled = plugin ? Boolean(plugin.isInstalled && plugin.isEnabled) : true;
  return {
    enabled,
    phoneNumber:
      (typeof s.phoneNumber === 'string' && s.phoneNumber.trim()) ||
      settings?.whatsappNumber ||
      settings?.phone1 ||
      '+254 735 576 324',
    autoGreeting:
      (typeof s.autoGreeting === 'string' && s.autoGreeting.trim()) ||
      settings?.whatsappDefaultMessage ||
      'Hello Rohal Technologies Eldoret!',
    enableOrderLinks: s.enableOrderLinks !== false && s.enableOrderLinks !== 'false',
  };
}

export interface BarcodePluginConfig {
  enabled: boolean;
  defaultFormat: BarcodeFormat;
  includeStoreName: boolean;
  storeName: string;
}

export function getBarcodePluginConfig(
  plugins: StorePlugin[],
  settings?: SystemSettings
): BarcodePluginConfig {
  const plugin = getPluginById(plugins, 'plugin-barcode');
  const s = plugin?.settings || {};
  const enabled = plugin ? Boolean(plugin.isInstalled && plugin.isEnabled) : true;
  const rawFormat = String(s.defaultFormat || 'qr').toLowerCase();
  const defaultFormat: BarcodeFormat = rawFormat === 'code128' ? 'code128' : 'qr';
  return {
    enabled,
    defaultFormat,
    includeStoreName: s.includeStoreName !== false && s.includeStoreName !== 'false',
    storeName: settings?.storeName || 'Rohal Technologies Ltd',
  };
}

export interface KRAPluginConfig {
  enabled: boolean;
  kraPin: string;
  taxRate: number;
  branchId: string;
  generateQrCodes: boolean;
}

export function getKRAPluginConfig(
  plugins: StorePlugin[],
  settings?: SystemSettings
): KRAPluginConfig {
  const plugin = getPluginById(plugins, 'plugin-kra-etims');
  const s = plugin?.settings || {};
  const enabled = plugin ? Boolean(plugin.isInstalled && plugin.isEnabled) : true;
  return {
    enabled,
    kraPin:
      (typeof s.kraPin === 'string' && s.kraPin.trim()) ||
      settings?.kraEtiMSNumber ||
      'P051849204Z',
    taxRate: Number(s.taxRate ?? settings?.taxRatePercent ?? 16),
    branchId: String(s.branchId || '00'),
    generateQrCodes: s.generateQrCodes !== false && s.generateQrCodes !== 'false',
  };
}

export interface MpesaPluginConfig {
  enabled: boolean;
  environment: string;
  shortcodeType: 'paybill' | 'till';
  shortcode: string;
  paybillNumber: string;
  tillNumber: string;
  accountPrefix: string;
  accountReference: string;
  relayEndpointUrl: string;
  usesLaravelBackend: boolean;
  enableStkPush: boolean;
}

export function getMpesaPluginConfig(plugins: StorePlugin[]): MpesaPluginConfig {
  const plugin = getPluginById(plugins, 'plugin-mpesa');
  const s = plugin?.settings || {};
  const enabled = plugin ? Boolean(plugin.isInstalled && plugin.isEnabled) : true;
  const shortcodeType = String(s.shortcodeType || 'paybill').toLowerCase() === 'till' ? 'till' : 'paybill';
  const paybillNumber = String(s.paybillNumber || s.shortcode || '4114283');
  const tillNumber = String(s.tillNumber || '');
  const accountPrefix = String(s.accountPrefix || s.accountReference || 'ROHALTECH');
  const explicitRelay = typeof s.relayEndpointUrl === 'string' ? s.relayEndpointUrl.trim().replace(/\/+$/, '') : '';
  const laravelBase = getLaravelApiBaseUrl();
  const laravelMpesaUrl = laravelBase ? `${laravelBase}/api/v1/mpesa` : '';
  const resolvedRelay = explicitRelay || laravelMpesaUrl;
  const usesLaravelBackend = Boolean(!explicitRelay && laravelMpesaUrl);

  return {
    enabled,
    environment: String(s.environment || 'production'),
    shortcodeType,
    shortcode: shortcodeType === 'till' && tillNumber ? tillNumber : paybillNumber,
    paybillNumber,
    tillNumber,
    accountPrefix,
    accountReference: String(s.accountReference || accountPrefix),
    relayEndpointUrl: resolvedRelay,
    usesLaravelBackend,
    enableStkPush:
      s.enableStkPush !== false && s.enableStkPush !== 'false'
        ? true
        : usesLaravelBackend,
  };
}

export interface LogisticsPluginConfig {
  enabled: boolean;
  freeDeliveryThreshold: number;
  pickupStationFee: number;
  doorstepFee: number;
}

export function getLogisticsPluginConfig(
  plugins: StorePlugin[],
  settings?: SystemSettings
): LogisticsPluginConfig {
  const plugin = getPluginById(plugins, 'plugin-logistics');
  const s = plugin?.settings || {};
  const enabled = plugin ? Boolean(plugin.isInstalled && plugin.isEnabled) : true;
  return {
    enabled,
    freeDeliveryThreshold: Number(s.freeDeliveryThreshold ?? settings?.freeDeliveryThreshold ?? 50000),
    pickupStationFee: Number(s.pickupStationFee ?? settings?.defaultPickupFee ?? 250),
    doorstepFee: Number(s.doorstepFee ?? settings?.defaultDoorstepFee ?? 500),
  };
}

export interface SeoPluginConfig {
  enabled: boolean;
  openGraphEnabled: boolean;
  twitterCards: boolean;
  enableXmlSitemaps: boolean;
}

export function getSeoPluginConfig(plugins: StorePlugin[]): SeoPluginConfig {
  const yoast = getPluginById(plugins, 'wp-plugin-yoast-seo');
  const rankMath = getPluginById(plugins, 'wp-plugin-rank-math');
  const active = (yoast?.isEnabled ? yoast : rankMath?.isEnabled ? rankMath : yoast || rankMath);
  const s = active?.settings || {};
  const enabled = active ? Boolean(active.isInstalled && active.isEnabled) : true;
  return {
    enabled,
    openGraphEnabled: enabled && s.openGraphEnabled !== false && s.openGraphEnabled !== 'false',
    twitterCards: enabled && s.twitterCards !== false && s.twitterCards !== 'false',
    enableXmlSitemaps: enabled && s.enableXmlSitemaps !== false,
  };
}

export function getBulkCsvPluginEnabled(plugins: StorePlugin[]): boolean {
  return isPluginActive(plugins, 'plugin-bulk-csv');
}

export function trackCommerceEvent(
  plugins: StorePlugin[],
  eventName: 'view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase' | 'submit_review',
  payload: Record<string, unknown>
): void {
  if (typeof window === 'undefined') return;
  const plugin = getPluginById(plugins, 'plugin-ga4-meta');
  if (!plugin || !plugin.isInstalled || !plugin.isEnabled) return;

  const s = plugin.settings || {};
  const measurementId = typeof s.measurementId === 'string' ? s.measurementId.trim() : '';
  const metaPixelId = typeof s.metaPixelId === 'string' ? s.metaPixelId.trim() : '';

  const win = window as any;
  if (measurementId || metaPixelId) {
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({ event: eventName, ...payload });
    if (typeof win.gtag === 'function' && measurementId) {
      win.gtag('event', eventName, payload);
    }
    if (typeof win.fbq === 'function' && metaPixelId) {
      win.fbq('trackCustom', eventName, payload);
    }
  }
}
