export const STORAGE_KEYS = {
  CART: 'rohal_cart_v1',
  WISHLIST: 'rohal_wishlist_v1',
  ORDERS: 'rohal_orders_v1',
  COMPARE: 'rohal_compare_v1',
  PRODUCTS: 'rohal_products_v1',
  SETTINGS: 'rohal_settings_v1',
  STAFF_TOKEN: 'rohal_staff_token',
  NEWSLETTER: 'rohal_newsletter_subscribers_v1',
  LOYALTY: 'rohal_loyalty_account',
  HERO_SLIDES: 'rohal_hero_slides_v1',
} as const;

export interface StorageDetail {
  key: string;
  label: string;
  count: number | string;
  sizeBytes: number;
  synced: boolean;
}

export interface StorageStats {
  isAvailable: boolean;
  isWritable: boolean;
  totalBytes: number;
  totalKeys: number;
  lastSyncedAt: Date;
  details: StorageDetail[];
}

let lastSyncTimestamp = new Date();

export function notifyStorageSynced(key?: string): void {
  lastSyncTimestamp = new Date();
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(
        new CustomEvent('rohal:storage-synced', {
          detail: { key, timestamp: lastSyncTimestamp.getTime() },
        })
      );
    } catch {
      // ignore
    }
  }
}

export function getLastSyncTime(): Date {
  return lastSyncTimestamp;
}

export function verifyStorageWritable(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    const testKey = '__rohal_storage_test__';
    window.localStorage.setItem(testKey, '1');
    const read = window.localStorage.getItem(testKey);
    window.localStorage.removeItem(testKey);
    return read === '1';
  } catch {
    return false;
  }
}

export function getLocalStorageStats(): StorageStats {
  const isWritable = verifyStorageWritable();
  if (typeof window === 'undefined' || !window.localStorage) {
    return {
      isAvailable: false,
      isWritable: false,
      totalBytes: 0,
      totalKeys: 0,
      lastSyncedAt: lastSyncTimestamp,
      details: [],
    };
  }

  let totalBytes = 0;
  let totalKeys = 0;

  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key) {
        totalKeys++;
        const val = window.localStorage.getItem(key) || '';
        totalBytes += (key.length + val.length) * 2; // UTF-16 bytes approx
      }
    }
  } catch {
    // ignore
  }

  const parseCount = (key: string): { count: number | string; sizeBytes: number; exists: boolean } => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return { count: 0, sizeBytes: 0, exists: false };
      const sizeBytes = (key.length + raw.length) * 2;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return { count: parsed.length, sizeBytes, exists: true };
      }
      if (typeof parsed === 'object' && parsed !== null) {
        return { count: 'Saved', sizeBytes, exists: true };
      }
      return { count: 'Active', sizeBytes, exists: true };
    } catch {
      const raw = window.localStorage.getItem(key);
      return {
        count: raw ? 'Present' : 0,
        sizeBytes: raw ? (key.length + raw.length) * 2 : 0,
        exists: !!raw,
      };
    }
  };

  const cartInfo = parseCount(STORAGE_KEYS.CART);
  const ordersInfo = parseCount(STORAGE_KEYS.ORDERS);
  const productsInfo = parseCount(STORAGE_KEYS.PRODUCTS);
  const wishlistInfo = parseCount(STORAGE_KEYS.WISHLIST);
  const settingsInfo = parseCount(STORAGE_KEYS.SETTINGS);
  const newsletterInfo = parseCount(STORAGE_KEYS.NEWSLETTER);

  const details: StorageDetail[] = [
    {
      key: STORAGE_KEYS.CART,
      label: 'Shopping Cart',
      count: `${cartInfo.count} ${typeof cartInfo.count === 'number' ? (cartInfo.count === 1 ? 'item' : 'items') : ''}`,
      sizeBytes: cartInfo.sizeBytes,
      synced: cartInfo.exists,
    },
    {
      key: STORAGE_KEYS.ORDERS,
      label: 'Customer Orders',
      count: `${ordersInfo.count} ${typeof ordersInfo.count === 'number' ? (ordersInfo.count === 1 ? 'order' : 'orders') : ''}`,
      sizeBytes: ordersInfo.sizeBytes,
      synced: ordersInfo.exists,
    },
    {
      key: STORAGE_KEYS.PRODUCTS,
      label: 'Catalog Cache',
      count: `${productsInfo.count} ${typeof productsInfo.count === 'number' ? 'products' : ''}`,
      sizeBytes: productsInfo.sizeBytes,
      synced: productsInfo.exists,
    },
    {
      key: STORAGE_KEYS.SETTINGS,
      label: 'Store & Branding',
      count: settingsInfo.exists ? 'Configured' : 'Default',
      sizeBytes: settingsInfo.sizeBytes,
      synced: settingsInfo.exists,
    },
    {
      key: STORAGE_KEYS.WISHLIST,
      label: 'Wishlist & Saved',
      count: `${wishlistInfo.count} ${typeof wishlistInfo.count === 'number' ? 'saved' : ''}`,
      sizeBytes: wishlistInfo.sizeBytes,
      synced: wishlistInfo.exists,
    },
    {
      key: STORAGE_KEYS.NEWSLETTER,
      label: 'Subscribers List',
      count: `${newsletterInfo.count} ${typeof newsletterInfo.count === 'number' ? 'emails' : ''}`,
      sizeBytes: newsletterInfo.sizeBytes,
      synced: newsletterInfo.exists,
    },
  ];

  return {
    isAvailable: true,
    isWritable,
    totalBytes,
    totalKeys,
    lastSyncedAt: lastSyncTimestamp,
    details,
  };
}
