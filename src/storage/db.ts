import type {
  AppSettings,
  CachedImageRecord,
  DownloadedFileRecord,
  HistoryEntry,
  ImageQuality,
  Product,
  SallaItem,
  UserDefinedItem,
} from '../types';

const DB_NAME = 'alghaith_offline_db';
const DB_VERSION = 3;

const STORE_PRODUCTS = 'downloadedProducts';
const STORE_HISTORY = 'fetchHistory';
const STORE_SALLA = 'sallaQueue';
const STORE_USER_STORES = 'userStores';
const STORE_USER_CATEGORIES = 'userCategories';
const STORE_DOWNLOADED_FILES = 'downloadedFiles';
const STORE_IMAGE_CACHE = 'imageCache';

const CACHE_STORAGE_NAME = 'alghaith-image-cache-v1';

const LS_SETTINGS_KEY = 'alghaith_settings_v1';
const LS_SIM_EXTRAS_KEY = 'alghaith_simulator_extras_v1';
const LS_FALLBACK_PRODUCTS_KEY = 'alghaith_fb_products_v1';
const LS_FALLBACK_HISTORY_KEY = 'alghaith_fb_history_v1';
const LS_FALLBACK_SALLA_KEY = 'alghaith_fb_salla_v1';
const LS_USER_STORES_KEY = 'alghaith_user_stores_v1';
const LS_USER_CATEGORIES_KEY = 'alghaith_user_categories_v1';
const LS_DOWNLOADED_FILES_KEY = 'alghaith_fb_files_v1';
const LS_IMAGE_CACHE_KEY = 'alghaith_fb_img_cache_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  imageQuality: 'high',
  dataSourceMode: 'simulator',
  externalJsonUrl: '',
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PRODUCTS)) {
        db.createObjectStore(STORE_PRODUCTS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, {keyPath: 'uniqueKey'});
      }
      if (!db.objectStoreNames.contains(STORE_SALLA)) {
        db.createObjectStore(STORE_SALLA, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_USER_STORES)) {
        db.createObjectStore(STORE_USER_STORES, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_USER_CATEGORIES)) {
        db.createObjectStore(STORE_USER_CATEGORIES, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_DOWNLOADED_FILES)) {
        db.createObjectStore(STORE_DOWNLOADED_FILES, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_IMAGE_CACHE)) {
        db.createObjectStore(STORE_IMAGE_CACHE, {keyPath: 'cacheKey'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

function getFallbackList<T>(fallbackKey: string): T[] {
  try {
    const raw = localStorage.getItem(fallbackKey);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

async function getAllFromStore<T>(storeName: string, fallbackKey: string): Promise<T[]> {
  try {
    const db = await openDatabase();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return getFallbackList<T>(fallbackKey);
  }
}

async function getOneFromStore<T>(
  storeName: string,
  key: string,
  fallbackKey: string,
  keyField: keyof T
): Promise<T | null> {
  try {
    const db = await openDatabase();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const list = getFallbackList<T>(fallbackKey);
    return list.find((item) => String(item[keyField]) === key) ?? null;
  }
}

async function putManyInStore<T>(
  storeName: string,
  items: T[],
  fallbackKey: string,
  keyField: keyof T
): Promise<void> {
  if (items.length === 0) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback handled below
  }

  try {
    const existing = getFallbackList<T>(fallbackKey);
    const map = new Map<string, T>();
    for (const item of existing) {
      map.set(String(item[keyField]), item);
    }
    for (const item of items) {
      map.set(String(item[keyField]), item);
    }
    localStorage.setItem(fallbackKey, JSON.stringify(Array.from(map.values())));
  } catch {
    // Ignore quota errors on fallback mirror
  }
}

async function deleteFromStore<T>(
  storeName: string,
  key: string,
  fallbackKey: string,
  keyField: keyof T
): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    const existing = getFallbackList<T>(fallbackKey);
    const next = existing.filter((item) => String(item[keyField]) !== key);
    localStorage.setItem(fallbackKey, JSON.stringify(next));
  } catch {
    // ignore
  }
}

async function clearStore(storeName: string, fallbackKey: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(fallbackKey);
  } catch {
    // ignore
  }
}

// Quality-Aware Image Deduplication Cache (IndexedDB + Cache Storage)
export function buildImageCacheKey(imageUrl: string, quality: ImageQuality): string {
  return `${imageUrl.trim()}::${quality}`;
}

function buildCacheStorageRequestUrl(cacheKey: string): string {
  return `/__alghaith_img_cache__/${encodeURIComponent(cacheKey)}`;
}

export async function getCachedImageByKey(cacheKey: string): Promise<CachedImageRecord | null> {
  const fromIdb = await getOneFromStore<CachedImageRecord>(
    STORE_IMAGE_CACHE,
    cacheKey,
    LS_IMAGE_CACHE_KEY,
    'cacheKey'
  );
  if (fromIdb) return fromIdb;

  // Also check Browser Cache Storage if available
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      const match = await cache.match(buildCacheStorageRequestUrl(cacheKey));
      if (match) {
        const blob = await match.blob();
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(blob);
        });
        if (dataUrl) {
          const [imageUrl, quality] = cacheKey.split('::');
          return {
            cacheKey,
            imageUrl: imageUrl || '',
            quality: (quality as ImageQuality) || 'original',
            fileName: 'cached-image.jpg',
            productId: '',
            productName: '',
            dataUrl,
            savedAt: new Date().toISOString(),
          };
        }
      }
    } catch {
      // ignore Cache Storage errors
    }
  }
  return null;
}

export async function saveCachedImage(record: CachedImageRecord, blob?: Blob): Promise<void> {
  await putManyInStore<CachedImageRecord>(
    STORE_IMAGE_CACHE,
    [record],
    LS_IMAGE_CACHE_KEY,
    'cacheKey'
  );

  if (typeof caches !== 'undefined' && blob) {
    try {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      await cache.put(
        buildCacheStorageRequestUrl(record.cacheKey),
        new Response(blob, {
          headers: {'Content-Type': blob.type || 'image/jpeg'},
        })
      );
    } catch {
      // ignore Cache Storage quota issues
    }
  }
}

export async function deleteCachedImageByKey(cacheKey: string): Promise<void> {
  await deleteFromStore<CachedImageRecord>(
    STORE_IMAGE_CACHE,
    cacheKey,
    LS_IMAGE_CACHE_KEY,
    'cacheKey'
  );
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      await cache.delete(buildCacheStorageRequestUrl(cacheKey));
    } catch {
      // ignore
    }
  }
}

export async function clearAllCachedImages(): Promise<void> {
  await clearStore(STORE_IMAGE_CACHE, LS_IMAGE_CACHE_KEY);
  if (typeof caches !== 'undefined') {
    try {
      await caches.delete(CACHE_STORAGE_NAME);
    } catch {
      // ignore
    }
  }
}

// Offline Image Caching Helper (for product previews when fetching)
export async function cacheImagesForOffline(urls: string[]): Promise<Record<string, string>> {
  const cached: Record<string, string> = {};
  for (const url of urls) {
    if (!url || url.startsWith('data:')) continue;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      });
      if (dataUrl) {
        cached[url] = dataUrl;
      }
    } catch {
      // Skip CORS-blocked URLs gracefully
    }
  }
  return cached;
}

// User-Defined Stores (IndexedDB + localStorage)
export async function getUserStores(): Promise<UserDefinedItem[]> {
  const items = await getAllFromStore<UserDefinedItem>(STORE_USER_STORES, LS_USER_STORES_KEY);
  return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function saveUserStore(item: UserDefinedItem): Promise<void> {
  await putManyInStore<UserDefinedItem>(STORE_USER_STORES, [item], LS_USER_STORES_KEY, 'id');
}

export async function deleteUserStore(id: string): Promise<void> {
  await deleteFromStore<UserDefinedItem>(STORE_USER_STORES, id, LS_USER_STORES_KEY, 'id');
}

// User-Defined Categories (IndexedDB + localStorage)
export async function getUserCategories(): Promise<UserDefinedItem[]> {
  const items = await getAllFromStore<UserDefinedItem>(
    STORE_USER_CATEGORIES,
    LS_USER_CATEGORIES_KEY
  );
  return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function saveUserCategory(item: UserDefinedItem): Promise<void> {
  await putManyInStore<UserDefinedItem>(
    STORE_USER_CATEGORIES,
    [item],
    LS_USER_CATEGORIES_KEY,
    'id'
  );
}

export async function deleteUserCategory(id: string): Promise<void> {
  await deleteFromStore<UserDefinedItem>(
    STORE_USER_CATEGORIES,
    id,
    LS_USER_CATEGORIES_KEY,
    'id'
  );
}

// Downloaded Files & Images Archive (IndexedDB + localStorage)
export async function getDownloadedFiles(): Promise<DownloadedFileRecord[]> {
  const items = await getAllFromStore<DownloadedFileRecord>(
    STORE_DOWNLOADED_FILES,
    LS_DOWNLOADED_FILES_KEY
  );
  return items.sort(
    (a, b) => new Date(b.downloadedAt).getTime() - new Date(a.downloadedAt).getTime()
  );
}

export async function saveDownloadedFiles(records: DownloadedFileRecord[]): Promise<void> {
  await putManyInStore<DownloadedFileRecord>(
    STORE_DOWNLOADED_FILES,
    records,
    LS_DOWNLOADED_FILES_KEY,
    'id'
  );
}

export async function removeDownloadedFile(id: string): Promise<void> {
  const existing = await getOneFromStore<DownloadedFileRecord>(
    STORE_DOWNLOADED_FILES,
    id,
    LS_DOWNLOADED_FILES_KEY,
    'id'
  );
  if (existing?.cacheKey) {
    await deleteCachedImageByKey(existing.cacheKey);
  }
  await deleteFromStore<DownloadedFileRecord>(
    STORE_DOWNLOADED_FILES,
    id,
    LS_DOWNLOADED_FILES_KEY,
    'id'
  );
}

export async function clearAllDownloadedFiles(): Promise<void> {
  await clearStore(STORE_DOWNLOADED_FILES, LS_DOWNLOADED_FILES_KEY);
  await clearAllCachedImages();
}

// Products
export async function getDownloadedProducts(): Promise<Product[]> {
  const items = await getAllFromStore<Product>(STORE_PRODUCTS, LS_FALLBACK_PRODUCTS_KEY);
  return items.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
}

export async function saveDownloadedProducts(products: Product[]): Promise<void> {
  await putManyInStore<Product>(STORE_PRODUCTS, products, LS_FALLBACK_PRODUCTS_KEY, 'id');
}

export async function removeDownloadedProduct(id: string): Promise<void> {
  await deleteFromStore<Product>(STORE_PRODUCTS, id, LS_FALLBACK_PRODUCTS_KEY, 'id');
}

export async function clearAllDownloadedProducts(): Promise<void> {
  await clearStore(STORE_PRODUCTS, LS_FALLBACK_PRODUCTS_KEY);
}

// History / Deduplication Registry
export function normalizeUniqueKey(value: string): string {
  return value.trim().toLowerCase().replace(/\/+$/, '');
}

export async function getFetchHistory(): Promise<HistoryEntry[]> {
  const entries = await getAllFromStore<HistoryEntry>(STORE_HISTORY, LS_FALLBACK_HISTORY_KEY);
  return entries.sort((a, b) => new Date(b.fetchedAt).getTime() - new Date(a.fetchedAt).getTime());
}

export async function addHistoryEntries(products: Product[], fetchedAt: string): Promise<void> {
  const entries: HistoryEntry[] = [];
  for (const p of products) {
    const idKey = `id:${normalizeUniqueKey(p.id)}`;
    entries.push({
      uniqueKey: idKey,
      productId: p.id,
      productUrl: p.url,
      productName: p.name,
      storeName: p.storeName,
      categoryName: p.categoryName,
      fetchedAt,
    });
    if (p.url && p.url.trim()) {
      const urlKey = `url:${normalizeUniqueKey(p.url)}`;
      entries.push({
        uniqueKey: urlKey,
        productId: p.id,
        productUrl: p.url,
        productName: p.name,
        storeName: p.storeName,
        categoryName: p.categoryName,
        fetchedAt,
      });
    }
  }
  await putManyInStore<HistoryEntry>(STORE_HISTORY, entries, LS_FALLBACK_HISTORY_KEY, 'uniqueKey');
}

export async function clearAllHistory(): Promise<void> {
  await clearStore(STORE_HISTORY, LS_FALLBACK_HISTORY_KEY);
}

export async function clearHistoryByFilter(storeName: string, categoryName: string): Promise<number> {
  const all = await getFetchHistory();
  const normStore = storeName.trim().toLowerCase();
  const normCat = categoryName.trim().toLowerCase();

  const toDelete = all.filter((entry) => {
    const matchStore = normStore ? entry.storeName.trim().toLowerCase() === normStore : true;
    const matchCat = normCat ? entry.categoryName.trim().toLowerCase() === normCat : true;
    return matchStore && matchCat;
  });

  for (const entry of toDelete) {
    await deleteFromStore<HistoryEntry>(
      STORE_HISTORY,
      entry.uniqueKey,
      LS_FALLBACK_HISTORY_KEY,
      'uniqueKey'
    );
  }

  return toDelete.length;
}

// Salla Queue
export async function getSallaQueue(): Promise<SallaItem[]> {
  const items = await getAllFromStore<SallaItem>(STORE_SALLA, LS_FALLBACK_SALLA_KEY);
  return items.sort((a, b) => new Date(b.selectedAt).getTime() - new Date(a.selectedAt).getTime());
}

export async function saveSallaItem(item: SallaItem): Promise<void> {
  await putManyInStore<SallaItem>(STORE_SALLA, [item], LS_FALLBACK_SALLA_KEY, 'id');
}

export async function removeSallaItem(id: string): Promise<void> {
  await deleteFromStore<SallaItem>(STORE_SALLA, id, LS_FALLBACK_SALLA_KEY, 'id');
}

export async function clearSallaQueue(): Promise<void> {
  await clearStore(STORE_SALLA, LS_FALLBACK_SALLA_KEY);
}

// Settings in localStorage
export function getStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return {...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>)};
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveStoredSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

// Simulator Custom Products in localStorage
export function getSimulatorExtras(): Product[] {
  try {
    const raw = localStorage.getItem(LS_SIM_EXTRAS_KEY);
    return raw ? (JSON.parse(raw) as Product[]) : [];
  } catch {
    return [];
  }
}

export function addSimulatorExtra(product: Product): Product[] {
  const current = getSimulatorExtras();
  const next = [product, ...current];
  try {
    localStorage.setItem(LS_SIM_EXTRAS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function resetSimulatorExtras(): void {
  try {
    localStorage.removeItem(LS_SIM_EXTRAS_KEY);
  } catch {
    // ignore
  }
  }
