import defaultPluginsSeed from '../../data/plugins_db.json';
import { StorePlugin } from '../types';
import {
  fetchCloudPlugins,
  saveCloudPlugin,
  deleteCloudPlugin,
} from '../lib/firestoreService';
import { dispatchPluginsUpdated } from './pluginBridge';
import {
  deleteLaravelPlugin,
  fetchLaravelPlugins,
  isLaravelBackendConfigured,
  saveLaravelPlugin,
} from './laravelBackend';

const PLUGINS_STORAGE_KEY = 'rohal_installed_plugins_v1';
const UNINSTALLED_PLUGINS_KEY = 'rohal_uninstalled_plugin_ids_v1';

export const SEEDED_PLUGINS: StorePlugin[] = (defaultPluginsSeed as StorePlugin[]).map((p) => ({
  ...p,
  isInstalled: p.isInstalled ?? true,
  isEnabled: p.isEnabled ?? true,
}));

export const CORE_DIRECTORY_PLUGINS: StorePlugin[] = [
  {
    id: 'plugin-reviews',
    slug: 'rohal-verified-customer-reviews',
    wpSlug: 'rohal-verified-customer-reviews',
    name: 'Rohal Verified Customer Reviews & Moderation Engine',
    category: 'reviews',
    version: 'v2.4.0',
    description:
      'Connects customer product reviews, star rating sync, verified Kenya buyer badges, helpful votes, moderation queue, and Top Rated 4.5+ storefront showcases.',
    author: 'Rohal Tech / WooCommerce Reviews',
    downloadCount: 14200,
    rating: 4.9,
    iconType: 'star',
    badge: 'Reviews Connected',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      allowNewReviews: true,
      moderationMode: 'auto_publish',
      requireVerifiedBadge: true,
      showLocationTag: true,
      minCommentLength: 10,
      enableHelpfulVotes: true,
      showTopRatedShowcase: true,
      topRatedMinScore: 4.5,
      topRatedMaxItems: 6,
      syncRatingsToCatalog: true,
    },
  },
  {
    id: 'wp-plugin-judgeme-reviews',
    slug: 'judgeme-product-reviews-woocommerce',
    wpSlug: 'judgeme-product-reviews-woocommerce',
    name: 'Judge.me Product Reviews & Verified Badges Sync',
    category: 'reviews',
    version: 'v1.3.24',
    description:
      'Collect and display verified buyer product reviews with star ratings, automatic moderation rules, and structured rating schema across product cards.',
    author: 'Judge.me',
    authorUrl: 'https://judge.me',
    downloadCount: 95000,
    rating: 4.9,
    iconType: 'star',
    badge: 'Reviews Directory',
    requiresWpVersion: '5.8+',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      verifiedBuyerOnly: true,
      moderationMode: 'auto_publish',
      starColorHex: '#f59e0b',
      showHelpfulButtons: true,
    },
  },
  {
    id: 'wp-plugin-google-reviews',
    slug: 'widget-google-reviews',
    wpSlug: 'widget-google-reviews',
    name: 'Google Customer Reviews & Rich Snippet Schema',
    category: 'reviews',
    version: 'v4.2.1',
    description:
      'Synchronizes store rating badges, AggregateRating microdata, and Top Rated showcase thresholds to boost Google SERP trust.',
    author: 'TrustIndex / Google Partners',
    downloadCount: 200000,
    rating: 4.8,
    iconType: 'star',
    badge: 'SEO + Reviews',
    requiresWpVersion: '5.8+',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      showStoreBadge: true,
      minShowcaseStars: 4.5,
      enableRichSnippets: true,
    },
  },
  {
    id: 'wp-plugin-yoast-seo',
    slug: 'wordpress-seo',
    wpSlug: 'wordpress-seo',
    name: 'Yoast SEO for WooCommerce & WordPress',
    category: 'seo',
    version: 'v23.4',
    description:
      'Automatically manages XML sitemaps, OpenGraph metadata, Twitter cards, and search engine preview optimization.',
    author: 'Team Yoast',
    authorUrl: 'https://yoast.com',
    downloadCount: 5000000,
    rating: 4.9,
    iconType: 'sparkles',
    badge: 'Official WP Directory',
    requiresWpVersion: '6.0+',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      enableXmlSitemaps: true,
      autoGenerateMetaDesc: true,
      openGraphEnabled: true,
      twitterCards: true,
    },
  },
  {
    id: 'wp-plugin-rank-math',
    slug: 'seo-by-rank-math',
    wpSlug: 'seo-by-rank-math',
    name: 'Rank Math SEO with Product Schema Pro',
    category: 'seo',
    version: 'v1.0.228',
    description:
      'Advanced Kenyan schema markup for products, prices in KSh, stock availability, and OpenGraph social metadata.',
    author: 'Rank Math',
    downloadCount: 3000000,
    rating: 4.9,
    iconType: 'sparkles',
    badge: 'SEO Suite',
    requiresWpVersion: '6.0+',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      openGraphEnabled: true,
      twitterCards: true,
      productSchemaKSh: true,
    },
  },
  {
    id: 'wp-plugin-wp-rocket',
    slug: 'wp-rocket',
    wpSlug: 'wp-rocket',
    name: 'WP Rocket Static Edge Cache & Speed Optimizer',
    category: 'performance',
    version: 'v3.17.1',
    description:
      'Optimizes browser cache headers, asset preloading, and image lazy loading for lightning-fast Kenyan 4G/fiber mobile shopping.',
    author: 'WP Media',
    downloadCount: 4200000,
    rating: 4.9,
    iconType: 'sparkles',
    badge: 'Performance',
    requiresWpVersion: '5.8+',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      lazyLoadImages: true,
      prefetchProductLinks: true,
    },
  },
  {
    id: 'wp-plugin-wordfence',
    slug: 'wordfence',
    wpSlug: 'wordfence',
    name: 'Wordfence Security & Admin Access Guard',
    category: 'security',
    version: 'v7.11.7',
    description:
      'Protects staff administrator authentication with Web Crypto salted SHA-256 verification and rate-limited credential validation.',
    author: 'Wordfence',
    downloadCount: 5000000,
    rating: 4.8,
    iconType: 'layers',
    badge: 'Security Guard',
    requiresWpVersion: '5.5+',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      enforceStrongStaffAuth: true,
      sessionTimeoutHours: 24,
    },
  },
  {
    id: 'wp-plugin-yith-wishlist',
    slug: 'yith-woocommerce-wishlist',
    wpSlug: 'yith-woocommerce-wishlist',
    name: 'YITH WooCommerce Wishlist & Customer Saved Items',
    category: 'utilities',
    version: 'v4.1.0',
    description:
      'Empowers customers to save favorite electronics, maintain persistent wishlists, and compare models side-by-side.',
    author: 'YITH',
    downloadCount: 900000,
    rating: 4.6,
    iconType: 'shopping-cart',
    badge: 'Wishlist Sync',
    requiresWpVersion: '5.9+',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      enableGuestWishlist: true,
      showWishlistInHeader: true,
      shareOnWhatsApp: true,
    },
  },
  {
    id: 'wp-plugin-currency-switcher',
    slug: 'woocommerce-currency-switcher',
    wpSlug: 'woocommerce-currency-switcher',
    name: 'East Africa Commerce Currency Formatter (KES)',
    category: 'payment',
    version: 'v2.4.1.9',
    description:
      'Standardizes Kenyan Shilling (KSh) pricing across catalog, cart, invoices, and M-Pesa QR codes.',
    author: 'Rohal Commerce',
    downloadCount: 100000,
    rating: 4.7,
    iconType: 'smartphone',
    badge: 'Currency',
    requiresWpVersion: '5.4+',
    isEnabled: true,
    isInstalled: false,
    source: 'directory',
    settings: {
      defaultCurrency: 'KES',
      symbol: 'KSh',
    },
  },
];

function getUninstalledIds(): string[] {
  try {
    const raw = localStorage.getItem(UNINSTALLED_PLUGINS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function addUninstalledId(id: string): void {
  try {
    const current = getUninstalledIds();
    if (!current.includes(id)) {
      localStorage.setItem(UNINSTALLED_PLUGINS_KEY, JSON.stringify([...current, id]));
    }
  } catch {
    // ignore
  }
}

function removeUninstalledId(id: string): void {
  try {
    const next = getUninstalledIds().filter((x) => x !== id);
    localStorage.setItem(UNINSTALLED_PLUGINS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function mergeSeedPlugins(existing: StorePlugin[]): StorePlugin[] {
  const uninstalled = new Set(getUninstalledIds());
  const byId = new Map<string, StorePlugin>();
  existing.forEach((p) => {
    if (p?.id) byId.set(p.id, p);
  });
  SEEDED_PLUGINS.forEach((seed) => {
    if (!byId.has(seed.id) && !uninstalled.has(seed.id)) {
      byId.set(seed.id, seed);
    }
  });
  return Array.from(byId.values());
}

export function getStoredPlugins(): StorePlugin[] {
  if (typeof window === 'undefined') return SEEDED_PLUGINS;
  try {
    const raw = localStorage.getItem(PLUGINS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PLUGINS_STORAGE_KEY, JSON.stringify(SEEDED_PLUGINS));
      return SEEDED_PLUGINS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const merged = mergeSeedPlugins(parsed);
      localStorage.setItem(PLUGINS_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }
  } catch (err) {
    console.error('Failed to parse stored plugins:', err);
  }
  return SEEDED_PLUGINS;
}

export function saveStoredPlugins(plugins: StorePlugin[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PLUGINS_STORAGE_KEY, JSON.stringify(plugins));
    dispatchPluginsUpdated(plugins);
  } catch (err) {
    console.error('Failed to save plugins:', err);
  }
}

export async function fetchInstalledPlugins(): Promise<StorePlugin[]> {
  const local = getStoredPlugins();
  if (isLaravelBackendConfigured()) {
    try {
      const laravelPlugins = await fetchLaravelPlugins();
      if (laravelPlugins && laravelPlugins.length > 0) {
        const merged = mergeSeedPlugins(laravelPlugins);
        saveStoredPlugins(merged);
        return merged;
      }
    } catch {
      // Fallback to Firestore / local cache if Laravel is unreachable
    }
  }
  try {
    const cloud = await fetchCloudPlugins();
    if (cloud && cloud.length > 0) {
      const merged = mergeSeedPlugins(cloud);
      saveStoredPlugins(merged);
      return merged;
    }
  } catch {
    // Offline/Firestore cache handled cleanly via local storage
  }
  return local;
}

export async function fetchPluginDirectory(category?: string, search?: string): Promise<StorePlugin[]> {
  return CORE_DIRECTORY_PLUGINS.filter((p) => {
    const matchesCat = !category || category === 'all' || p.category === category;
    const q = (search || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.author.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });
}

export async function installPluginFromDirectory(
  pluginId: string,
  customPlugin?: StorePlugin
): Promise<{ success: boolean; message: string; plugins?: StorePlugin[] }> {
  const current = getStoredPlugins();
  const template =
    customPlugin ||
    CORE_DIRECTORY_PLUGINS.find((p) => p.id === pluginId) ||
    SEEDED_PLUGINS.find((p) => p.id === pluginId);

  if (!template) {
    return { success: false, message: 'Plugin package not found in directory.' };
  }

  removeUninstalledId(template.id);
  const existingIdx = current.findIndex(
    (p) => p.id === template.id || (template.slug && p.slug === template.slug)
  );

  const installedEntry: StorePlugin = {
    ...template,
    isInstalled: true,
    isEnabled: true,
    installedAt: new Date().toISOString(),
  };

  let next: StorePlugin[];
  if (existingIdx >= 0) {
    next = current.map((p, idx) => (idx === existingIdx ? installedEntry : p));
  } else {
    next = [installedEntry, ...current];
  }

  saveStoredPlugins(next);
  saveCloudPlugin(installedEntry).catch(() => {});
  if (isLaravelBackendConfigured()) {
    saveLaravelPlugin(installedEntry).catch(() => {});
  }

  return {
    success: true,
    message: `${installedEntry.name} installed and connected to storefront!`,
    plugins: next,
  };
}

export async function uploadPluginPackage(payload: {
  name: string;
  description: string;
  category?: string;
  version?: string;
  author?: string;
  fileName?: string;
  settings?: Record<string, any>;
}): Promise<{ success: boolean; message: string; plugins?: StorePlugin[] }> {
  const current = getStoredPlugins();
  const newPlugin: StorePlugin = {
    id: `plugin-ext-${Date.now()}`,
    slug: payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, ''),
    name: payload.name.trim(),
    category: (payload.category as StorePlugin['category']) || 'utilities',
    version: payload.version?.trim() || 'v1.0.0',
    description: payload.description.trim(),
    author: payload.author?.trim() || 'Rohal Verified Developer',
    isEnabled: true,
    isInstalled: true,
    badge: payload.fileName ? 'Uploaded Package' : 'Custom Integration',
    iconType: payload.category === 'reviews' ? 'star' : 'puzzle',
    source: 'upload',
    configSummary: payload.settings?.endpoint
      ? `Connected: ${payload.settings.endpoint}`
      : payload.fileName
        ? `Package: ${payload.fileName}`
        : 'Active and configured',
    settings: payload.settings || {},
    installedAt: new Date().toISOString(),
  };

  const next = [newPlugin, ...current];
  saveStoredPlugins(next);
  saveCloudPlugin(newPlugin).catch(() => {});
  if (isLaravelBackendConfigured()) {
    saveLaravelPlugin(newPlugin).catch(() => {});
  }

  return {
    success: true,
    message: `${newPlugin.name} installed and activated cleanly.`,
    plugins: next,
  };
}

export async function togglePluginStatus(
  pluginId: string
): Promise<{ success: boolean; message: string; plugins?: StorePlugin[] }> {
  const current = getStoredPlugins();
  let toggledPlugin: StorePlugin | null = null;
  const next = current.map((p) => {
    if (p.id !== pluginId) return p;
    toggledPlugin = { ...p, isEnabled: !p.isEnabled };
    return toggledPlugin;
  });

  if (!toggledPlugin) {
    return { success: false, message: 'Plugin not found.' };
  }

  saveStoredPlugins(next);
  saveCloudPlugin(toggledPlugin).catch(() => {});
  if (isLaravelBackendConfigured()) {
    saveLaravelPlugin(toggledPlugin).catch(() => {});
  }

  return {
    success: true,
    message: `${(toggledPlugin as StorePlugin).name} ${(toggledPlugin as StorePlugin).isEnabled ? 'activated' : 'disabled'}`,
    plugins: next,
  };
}

export async function savePluginSettingsApi(
  pluginId: string,
  settings: Record<string, any>,
  configSummary?: string
): Promise<{ success: boolean; message: string; plugins?: StorePlugin[] }> {
  const current = getStoredPlugins();
  let updatedPlugin: StorePlugin | null = null;
  const next = current.map((p) => {
    if (p.id !== pluginId) return p;
    updatedPlugin = {
      ...p,
      settings,
      configSummary: configSummary ?? p.configSummary,
    };
    return updatedPlugin;
  });

  if (!updatedPlugin) {
    return { success: false, message: 'Plugin not found.' };
  }

  saveStoredPlugins(next);
  saveCloudPlugin(updatedPlugin).catch(() => {});
  if (isLaravelBackendConfigured()) {
    saveLaravelPlugin(updatedPlugin).catch(() => {});
  }

  return {
    success: true,
    message: 'Plugin configuration saved and synced across storefront.',
    plugins: next,
  };
}

export async function uninstallPluginApi(
  pluginId: string
): Promise<{ success: boolean; message: string; plugins?: StorePlugin[] }> {
  addUninstalledId(pluginId);
  const next = getStoredPlugins().filter((p) => p.id !== pluginId);
  saveStoredPlugins(next);
  deleteCloudPlugin(pluginId).catch(() => {});
  if (isLaravelBackendConfigured()) {
    deleteLaravelPlugin(pluginId).catch(() => {});
  }

  return {
    success: true,
    message: 'Plugin uninstalled cleanly.',
    plugins: next,
  };
}
