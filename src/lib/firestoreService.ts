import {
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  limit,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  Product,
  Order,
  SystemSettings,
  StorePlugin,
  Review,
  StoreInquiry,
  TaxonomyConfig,
  LoyaltyConfig,
  PromotionsConfig,
  StoreServiceItem,
} from '../types';
import { WordPressCMSContent } from '../data/wordpressTheme';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): void {
  const message = error instanceof Error ? error.message : String(error);
  const isOffline =
    message.includes('the client is offline') ||
    message.includes('unavailable') ||
    message.includes('Could not reach Cloud Firestore backend');
  const errInfo: FirestoreErrorInfo = {
    error: message,
    operationType,
    path,
  };
  if (isOffline) {
    console.warn('Firestore offline cache active:', JSON.stringify(errInfo));
    return;
  }
  console.warn('Firestore operation notice:', JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'system', 'config'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore connection note: offline mode active.');
    }
    return false;
  }
}

// ==========================================
// 1. PRODUCTS COLLECTION
// ==========================================
export const productsCol = collection(db, 'products');

export async function fetchCloudProducts(): Promise<Product[]> {
  try {
    const q = query(productsCol, limit(500));
    const snapshot = await getDocs(q);
    const list: Product[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as Product);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
    return [];
  }
}

export function subscribeCloudProducts(
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(productsCol, limit(500));
  return onSnapshot(
    q,
    { includeMetadataChanges: false },
    (snapshot) => {
      const list: Product[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as Product);
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'products');
      onError?.(err);
    }
  );
}

export async function saveCloudProduct(product: Product): Promise<void> {
  if (!product?.id) return;
  try {
    const docRef = doc(db, 'products', product.id);
    await setDoc(
      docRef,
      {
        ...product,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${product.id}`);
  }
}

export async function deleteCloudProduct(productId: string): Promise<void> {
  if (!productId) return;
  try {
    const docRef = doc(db, 'products', productId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function bulkSaveCloudProducts(products: Product[]): Promise<void> {
  const valid = (products || []).filter((p) => Boolean(p?.id));
  if (valid.length === 0) return;

  const CHUNK_SIZE = 200;
  const now = new Date().toISOString();
  try {
    for (let i = 0; i < valid.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const slice = valid.slice(i, i + CHUNK_SIZE);
      for (const p of slice) {
        batch.set(
          doc(db, 'products', p.id),
          {
            ...p,
            updatedAt: now,
          },
          { merge: true }
        );
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

// ==========================================
// 2. ORDERS COLLECTION
// ==========================================
export const ordersCol = collection(db, 'orders');

export async function fetchCloudOrders(): Promise<Order[]> {
  try {
    const q = query(ordersCol, limit(100));
    const snapshot = await getDocs(q);
    const list: Order[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as Order);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
    return [];
  }
}

export function subscribeCloudOrders(
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(ordersCol, limit(100));
  return onSnapshot(
    q,
    { includeMetadataChanges: false },
    (snapshot) => {
      const list: Order[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as Order);
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'orders');
      onError?.(err);
    }
  );
}

export async function saveCloudOrder(order: Order): Promise<void> {
  if (!order?.id && !order?.orderNumber) return;
  const id = order.id || order.orderNumber;
  try {
    const docRef = doc(db, 'orders', id);
    await setDoc(
      docRef,
      {
        ...order,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${id}`);
  }
}

// ==========================================
// 3. SYSTEM CONFIGURATION & CMS DOCS
// ==========================================
export async function fetchCloudSettings(): Promise<SystemSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'system', 'config'));
    return snap.exists() ? (snap.data() as SystemSettings) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'system/config');
    return null;
  }
}

export async function saveCloudSettings(settings: SystemSettings): Promise<void> {
  try {
    await setDoc(
      doc(db, 'system', 'config'),
      {
        ...settings,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'system/config');
  }
}

export async function fetchCloudSystemDoc<T>(docId: string): Promise<T | null> {
  try {
    const snap = await getDoc(doc(db, 'system', docId));
    return snap.exists() ? (snap.data() as T) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `system/${docId}`);
    return null;
  }
}

export async function saveCloudSystemDoc(docId: string, payload: Record<string, unknown>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'system', docId),
      {
        ...payload,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `system/${docId}`);
  }
}

export async function fetchCloudAdminBundle(): Promise<{
  cms?: WordPressCMSContent | null;
  taxonomy?: TaxonomyConfig | null;
  loyalty?: LoyaltyConfig | null;
  promotions?: PromotionsConfig | null;
  services?: StoreServiceItem[] | null;
}> {
  const [cms, taxonomy, loyalty, promotions, servicesDoc] = await Promise.all([
    fetchCloudSystemDoc<WordPressCMSContent>('cms'),
    fetchCloudSystemDoc<TaxonomyConfig>('taxonomy'),
    fetchCloudSystemDoc<LoyaltyConfig>('loyalty'),
    fetchCloudSystemDoc<PromotionsConfig>('promotions'),
    fetchCloudSystemDoc<{ items?: StoreServiceItem[] }>('services'),
  ]);

  return {
    cms,
    taxonomy,
    loyalty,
    promotions,
    services: Array.isArray(servicesDoc?.items) ? servicesDoc.items : null,
  };
}

// ==========================================
// 4. PLUGINS COLLECTION
// ==========================================
export const pluginsCol = collection(db, 'plugins');

export async function fetchCloudPlugins(): Promise<StorePlugin[]> {
  try {
    const snapshot = await getDocs(query(pluginsCol, limit(100)));
    const list: StorePlugin[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as StorePlugin);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'plugins');
    return [];
  }
}

export async function saveCloudPlugin(plugin: StorePlugin): Promise<void> {
  if (!plugin?.id) return;
  try {
    await setDoc(
      doc(db, 'plugins', plugin.id),
      {
        ...plugin,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `plugins/${plugin.id}`);
  }
}

export async function bulkSaveCloudPlugins(plugins: StorePlugin[]): Promise<void> {
  const valid = (plugins || []).filter((p) => Boolean(p?.id));
  if (valid.length === 0) return;
  const now = new Date().toISOString();
  try {
    const batch = writeBatch(db);
    for (const p of valid) {
      batch.set(
        doc(db, 'plugins', p.id),
        { ...p, updatedAt: now },
        { merge: true }
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'plugins');
  }
}

export async function deleteCloudPlugin(pluginId: string): Promise<void> {
  if (!pluginId) return;
  try {
    await deleteDoc(doc(db, 'plugins', pluginId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `plugins/${pluginId}`);
  }
}

// ==========================================
// 5. CUSTOMER REVIEWS COLLECTION
// ==========================================
export const reviewsCol = collection(db, 'reviews');

export async function saveCloudReview(review: Review & { productId: string; productName?: string }): Promise<void> {
  if (!review?.id) return;
  try {
    await setDoc(
      doc(db, 'reviews', review.id),
      {
        ...review,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reviews/${review.id}`);
  }
}

export async function deleteCloudReview(reviewId: string): Promise<void> {
  if (!reviewId) return;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

export async function fetchCloudReviews(): Promise<Array<Review & { productId: string; productName?: string }>> {
  try {
    const snapshot = await getDocs(query(reviewsCol, limit(500)));
    const list: Array<Review & { productId: string; productName?: string }> = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as Review & { productId: string; productName?: string });
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
    return [];
  }
}

// ==========================================
// 6. SERVICE INQUIRIES COLLECTION
// ==========================================
export const inquiriesCol = collection(db, 'inquiries');

export async function fetchCloudInquiries(): Promise<StoreInquiry[]> {
  try {
    const snapshot = await getDocs(query(inquiriesCol, limit(200)));
    const list: StoreInquiry[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as StoreInquiry);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
    return [];
  }
}

export async function saveCloudInquiry(inquiry: StoreInquiry): Promise<void> {
  if (!inquiry?.id) return;
  try {
    await setDoc(
      doc(db, 'inquiries', inquiry.id),
      {
        ...inquiry,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `inquiries/${inquiry.id}`);
  }
}

export async function updateCloudInquiry(id: string, patch: Partial<StoreInquiry>): Promise<void> {
  if (!id) return;
  try {
    await setDoc(
      doc(db, 'inquiries', id),
      {
        ...patch,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
  }
}

export async function deleteCloudInquiry(id: string): Promise<void> {
  if (!id) return;
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `inquiries/${id}`);
  }
}
