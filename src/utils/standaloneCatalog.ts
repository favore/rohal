import rawProductsDb from '../../data/products_db.json';
import { Product, ProductCategory, ProductVariable, Review } from '../types';
import { DEFAULT_PRODUCT_THUMB } from './formatters';
import { isLegacyDemoVendor } from './vendors';

const ALLOWED_CATEGORIES: readonly ProductCategory[] = [
  'All',
  'Laptops & Computers',
  'Smartphones & Tablets',
  'POS Systems & Retail',
  'Computer Accessories',
  'Networking & CCTV',
  'Power & UPS',
  'Audio & Appliances',
];

function resolveCategory(rawCategory: unknown): ProductCategory {
  if (typeof rawCategory === 'string') {
    const exact = ALLOWED_CATEGORIES.find(
      (c) => c.toLowerCase() === rawCategory.trim().toLowerCase()
    );
    if (exact) return exact;
    const lower = rawCategory.toLowerCase();
    if (lower.includes('security') || lower.includes('biometric') || lower.includes('cctv') || lower.includes('network')) {
      return 'Networking & CCTV';
    }
    if (lower.includes('pos') || lower.includes('printer') || lower.includes('scanner') || lower.includes('retail')) {
      return 'POS Systems & Retail';
    }
    if (lower.includes('phone') || lower.includes('tablet')) {
      return 'Smartphones & Tablets';
    }
    if (lower.includes('ups') || lower.includes('power') || lower.includes('battery')) {
      return 'Power & UPS';
    }
    if (lower.includes('audio') || lower.includes('speaker') || lower.includes('tv')) {
      return 'Audio & Appliances';
    }
    if (lower.includes('accessor') || lower.includes('monitor') || lower.includes('ssd') || lower.includes('ram')) {
      return 'Computer Accessories';
    }
  }
  return 'Laptops & Computers';
}

function normalizeVariants(raw: any): ProductVariable[] | undefined {
  if (Array.isArray(raw.variables) && raw.variables.length > 0) {
    return raw.variables;
  }
  if (Array.isArray(raw.variants) && raw.variants.length > 0) {
    return [
      {
        id: 'var-default',
        name: 'Configuration',
        options: raw.variants.map((v: any, idx: number) => ({
          label: String(v.name || v.label || `Option ${idx + 1}`),
          priceModifier: Number(v.priceDelta ?? v.priceModifier ?? 0),
          skuSuffix: v.skuSuffix,
        })),
      },
    ];
  }
  return undefined;
}

export function normalizeCatalogProduct(raw: any, index = 0): Product {
  const reviews: Review[] = Array.isArray(raw.reviews)
    ? raw.reviews.map((r: any) => ({
        ...r,
        moderationStatus: r.moderationStatus || 'published',
      }))
    : [];

  const publishedReviews = reviews.filter((r) => r.moderationStatus !== 'rejected' && r.moderationStatus !== 'pending');
  const computedAvg =
    publishedReviews.length > 0
      ? Number(
          (
            publishedReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) /
            publishedReviews.length
          ).toFixed(1)
        )
      : Number(raw.rating ?? 0);

  const images =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images.filter((u: unknown) => typeof u === 'string' && u.trim().length > 0)
      : [DEFAULT_PRODUCT_THUMB];

  const stockUnits = typeof raw.stockUnits === 'number' ? raw.stockUnits : raw.inStock ? 10 : 0;

  return {
    id: String(raw.id || `prod-rohal-${index + 1}`),
    name: String(raw.name || 'Rohal Hardware Item'),
    brand: String(raw.brand || 'Rohal'),
    category: resolveCategory(raw.category),
    subcategory: String(raw.subcategory || 'Hardware'),
    price: Number(raw.price || 0),
    originalPrice: raw.originalPrice !== undefined ? Number(raw.originalPrice) : undefined,
    discountPercent: raw.discountPercent !== undefined ? Number(raw.discountPercent) : undefined,
    commission: raw.commission !== undefined ? Number(raw.commission) : undefined,
    variables: normalizeVariants(raw),
    rating: computedAvg,
    reviewsCount: publishedReviews.length > 0 ? publishedReviews.length : Number(raw.reviewsCount ?? 0),
    reviews,
    inStock: typeof raw.inStock === 'boolean' ? raw.inStock : stockUnits > 0,
    stockUnits,
    soldUnits: Number(raw.soldUnits ?? 0),
    condition:
      raw.condition === 'Certified Refurbished' || raw.condition === 'Open Box'
        ? raw.condition
        : 'Brand New',
    isFlashSale: Boolean(raw.isFlashSale),
    isOfficialStore: raw.isOfficialStore !== undefined ? Boolean(raw.isOfficialStore) : true,
    isExpressDelivery:
      raw.isExpressDelivery !== undefined ? Boolean(raw.isExpressDelivery) : Boolean(raw.isExpress),
    shippingCategory: raw.shippingCategory || 'next_day',
    deliveryEstimate: raw.deliveryEstimate,
    images: images.length > 0 ? images : [DEFAULT_PRODUCT_THUMB],
    description: String(raw.description || ''),
    specs: (raw.specs && typeof raw.specs === 'object'
      ? raw.specs
      : raw.specifications && typeof raw.specifications === 'object'
        ? raw.specifications
        : {}) as Product['specs'],
    warranty: String(raw.warranty || '1 Year Official Rohal Warranty'),
    sku: String(raw.sku || `ROH-${index + 100}`),
    barcodeDataUrl: raw.barcodeDataUrl,
    barcodeFormat: raw.barcodeFormat,
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    vendorId: raw.vendorId,
    vendorName: raw.vendorName,
    vendorLocation: raw.vendorLocation,
    isVendorApproved: raw.isVendorApproved,
    weightKg: raw.weightKg !== undefined ? Number(raw.weightKg) : undefined,
    isDelicate: raw.isDelicate !== undefined ? Boolean(raw.isDelicate) : undefined,
  };
}

export function getSeededCatalogProducts(): Product[] {
  const list = Array.isArray(rawProductsDb) ? rawProductsDb : [];
  return list
    .map((item, idx) => normalizeCatalogProduct(item, idx))
    .filter((p) =>
      !p.vendorId && !p.vendorName
        ? true
        : !isLegacyDemoVendor({ id: p.vendorId, storeName: p.vendorName })
    );
}

export function mergeCatalogProducts(existing: Product[], incoming: Product[]): Product[] {
  const byId = new Map<string, Product>();
  existing.forEach((p) => {
    if (p?.id) byId.set(p.id, normalizeCatalogProduct(p));
  });
  incoming.forEach((p) => {
    if (p?.id && !byId.has(p.id)) {
      byId.set(p.id, normalizeCatalogProduct(p));
    }
  });
  return Array.from(byId.values());
}

export function recomputeProductRatings(product: Product, reviews: Review[]): Product {
  const published = reviews.filter(
    (r) => r.moderationStatus !== 'rejected' && r.moderationStatus !== 'pending'
  );
  const count = published.length;
  const average =
    count > 0
      ? Number((published.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / count).toFixed(1))
      : 0;

  return {
    ...product,
    reviews,
    reviewsCount: count,
    rating: average,
  };
}

export function exportJsonDownload(filename: string, payload: unknown): void {
  if (typeof document === 'undefined') return;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
