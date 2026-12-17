import {
  addHistoryEntries,
  cacheImagesForOffline,
  getFetchHistory,
  getSimulatorExtras,
  normalizeUniqueKey,
  saveDownloadedProducts,
} from '../storage/db';
import type {AppSettings, FetchCaseCode, FetchParams, FetchSummary, Product} from '../types';
import {SIMULATOR_CATALOG} from './catalogData';

function normalizeText(text: string): string {
  return text.trim().toLowerCase();
}

export function sortProductsNewestFirst(products: Product[]): Product[] {
  return [...products].sort((a, b) => {
    const timeA = new Date(a.addedAt).getTime() || 0;
    const timeB = new Date(b.addedAt).getTime() || 0;
    return timeB - timeA;
  });
}

export function determineFetchCase(storeName: string, categoryName: string): {
  code: FetchCaseCode;
  label: string;
} {
  const hasStore = storeName.trim().length > 0;
  const hasCategory = categoryName.trim().length > 0;

  if (hasStore && hasCategory) {
    return {
      code: 'CASE_1_BOTH',
      label: `متجر محدد (${storeName.trim()}) + قسم محدد (${categoryName.trim()})`,
    };
  }
  if (!hasStore && hasCategory) {
    return {
      code: 'CASE_2_CATEGORY_ONLY',
      label: `كل المتاجر ضمن قسم (${categoryName.trim()})`,
    };
  }
  if (hasStore && !hasCategory) {
    return {
      code: 'CASE_3_STORE_ONLY',
      label: `كل الأقسام من متجر (${storeName.trim()})`,
    };
  }
  return {
    code: 'CASE_4_GENERAL',
    label: 'أحدث المنتجات العامة من جميع المتاجر والأقسام',
  };
}

export function filterProductsByFourCases(
  products: Product[],
  storeName: string,
  categoryName: string
): Product[] {
  const normStore = normalizeText(storeName);
  const normCat = normalizeText(categoryName);

  const hasStore = normStore.length > 0;
  const hasCat = normCat.length > 0;

  return products.filter((product) => {
    const pStore = normalizeText(product.storeName);
    const pCat = normalizeText(product.categoryName);

    if (hasStore && hasCat) {
      // Case 1: Store + Category
      return pStore.includes(normStore) && pCat.includes(normCat);
    }
    if (!hasStore && hasCat) {
      // Case 2: Empty Store + Specific Category across all stores
      return pCat.includes(normCat);
    }
    if (hasStore && !hasCat) {
      // Case 3: Specific Store + Empty Category (ignore category)
      return pStore.includes(normStore);
    }
    // Case 4: Both empty -> general latest
    return true;
  });
}

function normalizeExternalProduct(raw: Record<string, unknown>, idx: number): Product {
  const id = String(raw.id ?? raw.sku ?? raw.code ?? `ext-${Date.now()}-${idx}`);
  const url = String(raw.url ?? raw.link ?? raw.product_url ?? `https://store.local/product/${id}`);
  const name = String(raw.name ?? raw.title ?? `منتج ${idx + 1}`);
  const storeName = String(raw.storeName ?? raw.store ?? raw.merchant ?? 'متجر خارجي');
  const categoryName = String(raw.categoryName ?? raw.category ?? raw.section ?? 'وصل حديثاً');
  const price = Number(raw.price ?? raw.current_price ?? 0) || 0;
  const rawPrev = raw.previousPrice ?? raw.previous_price ?? raw.old_price ?? raw.compare_at_price;
  const rawSale = raw.salePrice ?? raw.sale_price ?? null;
  const previousPrice = rawPrev !== undefined && rawPrev !== null && rawPrev !== '' ? Number(rawPrev) : null;
  const salePrice = rawSale !== undefined && rawSale !== null && rawSale !== '' ? Number(rawSale) : null;
  const currency = String(raw.currency ?? 'ر.س');
  const description = String(raw.description ?? raw.details ?? '');

  let images: string[] = [];
  if (Array.isArray(raw.images)) {
    images = raw.images.map((item) => String(item)).filter(Boolean);
  } else if (typeof raw.image === 'string' && raw.image.trim()) {
    images = [raw.image.trim()];
  }

  const addedAt = String(raw.addedAt ?? raw.created_at ?? raw.date ?? new Date().toISOString());

  return {
    id,
    url,
    name,
    storeName,
    categoryName,
    price,
    previousPrice,
    salePrice,
    currency,
    description,
    images,
    addedAt,
  };
}

async function loadSourceCatalog(settings: AppSettings): Promise<Product[]> {
  if (settings.dataSourceMode === 'json_url') {
    const url = settings.externalJsonUrl.trim();
    if (!url) {
      throw new Error('يرجى إدخال رابط ملف JSON الخارجي في تبويب الإعدادات أولاً.');
    }
    const response = await fetch(url, {cache: 'no-store'});
    if (!response.ok) {
      throw new Error(`تعذر جلب ملف البيانات (${response.status})`);
    }
    const payload = (await response.json()) as unknown;
    const rawList: Record<string, unknown>[] = Array.isArray(payload)
      ? payload
      : Array.isArray((payload as {products?: unknown[]})?.products)
        ? ((payload as {products: Record<string, unknown>[]}).products)
        : Array.isArray((payload as {items?: unknown[]})?.items)
          ? ((payload as {items: Record<string, unknown>[]}).items)
          : [];
    return rawList.map((item, idx) => normalizeExternalProduct(item, idx));
  }

  // Simulator mode: combine injected simulator items + base catalog
  const extras = getSimulatorExtras();
  return [...extras, ...SIMULATOR_CATALOG];
}

export async function executeSmartFetch(
  params: FetchParams,
  settings: AppSettings,
  isOnline: boolean,
  options?: {allowOfflineSimulator?: boolean}
): Promise<FetchSummary> {
  const {code, label} = determineFetchCase(params.storeName, params.categoryName);
  const nowIso = new Date().toISOString();

  // Gentle offline warning when attempting fetch while disconnected
  if (!isOnline && !options?.allowOfflineSimulator) {
    return {
      addedCount: 0,
      skippedDuplicateCount: 0,
      totalMatchedCount: 0,
      caseCode: code,
      caseLabel: label,
      timestamp: nowIso,
      addedProducts: [],
      offlineBlocked: true,
    };
  }

  let catalog: Product[] = [];
  try {
    catalog = await loadSourceCatalog(settings);
  } catch (err) {
    return {
      addedCount: 0,
      skippedDuplicateCount: 0,
      totalMatchedCount: 0,
      caseCode: code,
      caseLabel: label,
      timestamp: nowIso,
      addedProducts: [],
      errorMessage: err instanceof Error ? err.message : 'حدث خطأ أثناء قراءة مصدر البيانات.',
    };
  }

  // 1. Always sort newest first by date & time
  const sortedNewest = sortProductsNewestFirst(catalog);

  // 2. Apply the 4 exact matching cases
  const matched = filterProductsByFourCases(sortedNewest, params.storeName, params.categoryName);

  // 3. Smart deduplication against saved history (ID and URL)
  const history = await getFetchHistory();
  const seenKeys = new Set<string>(history.map((h) => h.uniqueKey));

  const targetQuantity = Math.max(1, Math.floor(params.quantity || 1));
  const selectedNew: Product[] = [];
  let skippedDuplicateCount = 0;

  for (const product of matched) {
    const idKey = `id:${normalizeUniqueKey(product.id)}`;
    const urlKey = product.url ? `url:${normalizeUniqueKey(product.url)}` : '';

    const isDuplicate = seenKeys.has(idKey) || (urlKey !== '' && seenKeys.has(urlKey));
    if (isDuplicate) {
      skippedDuplicateCount += 1;
      continue;
    }

    if (selectedNew.length < targetQuantity) {
      // Mark immediately so duplicate IDs within the same feed are also prevented
      seenKeys.add(idKey);
      if (urlKey) seenKeys.add(urlKey);
      selectedNew.push(product);
    }
  }

  // 4. Cache images offline + persist into IndexedDB
  if (selectedNew.length > 0) {
    const enrichedProducts: Product[] = await Promise.all(
      selectedNew.map(async (p) => {
        const cachedImages = await cacheImagesForOffline(p.images);
        return {
          ...p,
          fetchedAt: nowIso,
          cachedImages,
        };
      })
    );
    await saveDownloadedProducts(enrichedProducts);
    await addHistoryEntries(enrichedProducts, nowIso);

    return {
      addedCount: enrichedProducts.length,
      skippedDuplicateCount,
      totalMatchedCount: matched.length,
      caseCode: code,
      caseLabel: label,
      timestamp: nowIso,
      addedProducts: enrichedProducts,
    };
  }

  return {
    addedCount: 0,
    skippedDuplicateCount,
    totalMatchedCount: matched.length,
    caseCode: code,
    caseLabel: label,
    timestamp: nowIso,
    addedProducts: [],
  };
}
