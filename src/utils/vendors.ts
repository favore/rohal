import { VendorStore } from '../types';

const VENDORS_STORAGE_KEY = 'rohal_vendor_stores';

const LEGACY_DEMO_VENDOR_EMAILS = new Set([
  'sammy.pos@rohalvendors.co.ke',
  'grace.laptops@rohalvendors.co.ke',
  'brian.mobile@rohalvendors.co.ke',
]);

const LEGACY_DEMO_VENDOR_NAMES = new Set([
  'apex pos & retail systems',
  'rift valley refurbished laptops',
  'safari tech & mobile hub',
]);

const LEGACY_DEMO_OWNER_NAMES = new Set(['sammy kiprop']);

export const isLegacyDemoVendor = (vendor: Partial<VendorStore> | null | undefined): boolean => {
  if (!vendor || typeof vendor !== 'object') return true;
  const email = (vendor.ownerEmail || '').trim().toLowerCase();
  const storeName = (vendor.storeName || '').trim().toLowerCase();
  const ownerName = (vendor.ownerName || '').trim().toLowerCase();
  const id = (vendor.id || '').trim().toLowerCase();

  if (email.endsWith('@rohalvendors.co.ke') || LEGACY_DEMO_VENDOR_EMAILS.has(email)) return true;
  if (LEGACY_DEMO_VENDOR_NAMES.has(storeName)) return true;
  if (LEGACY_DEMO_OWNER_NAMES.has(ownerName)) return true;
  if (id === 'vendor-1' || id === 'vendor-2' || id === 'vendor-3' || id.startsWith('vdr-demo')) {
    return true;
  }
  return false;
};

export const loadVendorStores = (): VendorStore[] => {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(VENDORS_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((v) => !isLegacyDemoVendor(v));
        if (cleaned.length !== parsed.length) {
          saveVendorStores(cleaned);
        }
        return cleaned;
      }
    }
  } catch {
    // ignore storage read error
  }
  return [];
};

export const saveVendorStores = (vendors: VendorStore[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VENDORS_STORAGE_KEY, JSON.stringify(vendors));
  } catch {
    // ignore storage quota error
  }
};
