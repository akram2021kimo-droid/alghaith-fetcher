export type ImageQuality = 'low' | 'medium' | 'high' | 'original';

export type DataSourceMode = 'simulator' | 'json_url';

export type FetchCaseCode =
  | 'CASE_1_BOTH'
  | 'CASE_2_CATEGORY_ONLY'
  | 'CASE_3_STORE_ONLY'
  | 'CASE_4_GENERAL';

export interface UserDefinedItem {
  id: string;
  name: string;
  createdAt: string;
}

export interface DownloadedFileRecord {
  id: string;
  cacheKey?: string;
  fileName: string;
  fileType: 'image' | 'csv';
  productId?: string;
  productName: string;
  quality?: ImageQuality;
  qualityLabel?: string;
  previewDataUrl?: string;
  downloadedAt: string;
}

export interface CachedImageRecord {
  cacheKey: string; // normalized imageUrl + '::' + quality
  imageUrl: string;
  quality: ImageQuality;
  fileName: string;
  productId: string;
  productName: string;
  dataUrl: string;
  savedAt: string;
}

export interface Product {
  id: string;
  url: string;
  name: string;
  storeName: string;
  categoryName: string;
  price: number;
  previousPrice?: number | null;
  salePrice?: number | null;
  currency: string;
  description: string;
  images: string[];
  addedAt: string; // ISO date string
  fetchedAt?: string; // ISO date string when saved locally
  cachedImages?: Record<string, string>; // offline dataURL cache mapped by original image URL
}

export interface FetchParams {
  storeName: string;
  categoryName: string;
  quantity: number;
}

export interface FetchSummary {
  addedCount: number;
  skippedDuplicateCount: number;
  totalMatchedCount: number;
  caseCode: FetchCaseCode;
  caseLabel: string;
  timestamp: string;
  addedProducts: Product[];
  offlineBlocked?: boolean;
  errorMessage?: string;
}

export interface HistoryEntry {
  uniqueKey: string;
  productId: string;
  productUrl: string;
  productName: string;
  storeName: string;
  categoryName: string;
  fetchedAt: string;
}

export interface SallaItem {
  id: string;
  sourceProductId: string;
  name: string;
  price: string;
  previousPrice: string;
  description: string;
  categoryName: string;
  storeName: string;
  images: string[];
  selectedAt: string;
}

export interface AppSettings {
  imageQuality: ImageQuality;
  dataSourceMode: DataSourceMode;
  externalJsonUrl: string;
}

export type AppTab = 'fetch' | 'downloads' | 'salla' | 'history' | 'settings';
