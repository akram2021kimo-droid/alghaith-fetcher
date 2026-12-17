import {
  buildImageCacheKey,
  getCachedImageByKey,
  saveCachedImage,
} from '../storage/db';
import type {DownloadedFileRecord, ImageQuality, Product} from '../types';

export const IMAGE_QUALITY_META: Record<
  ImageQuality,
  {label: string; subtitle: string; maxWidth: number | null; quality: number}
> = {
  low: {
    label: 'منخفضة',
    subtitle: 'عرض 480px · حجم خفيف للتصفح السريع',
    maxWidth: 480,
    quality: 0.6,
  },
  medium: {
    label: 'متوسطة',
    subtitle: 'عرض 960px · توازن ممتاز للرفع على سلة',
    maxWidth: 960,
    quality: 0.78,
  },
  high: {
    label: 'عالية',
    subtitle: 'عرض 1600px · وضوح عالٍ للصور التفصيلية',
    maxWidth: 1600,
    quality: 0.9,
  },
  original: {
    label: 'أصلية',
    subtitle: 'تنزيل الملف الأصلي كما هو بدون ضغط',
    maxWidth: null,
    quality: 1,
  },
};

// Module-level concurrency lock to prevent duplicate simultaneous downloads on double-clicks
const activeProductLocks = new Set<string>();
const activeImageLocks = new Set<string>();

function sanitizeFilename(name: string): string {
  return name
    .trim()
    .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 48);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });
}

async function processImageByQuality(
  src: string,
  qualityMode: ImageQuality
): Promise<Blob> {
  const response = await fetch(src);
  if (!response.ok) {
    throw new Error('تعذر قراءة الصورة');
  }
  const originalBlob = await response.blob();
  const meta = IMAGE_QUALITY_META[qualityMode];

  if (qualityMode === 'original' || meta.maxWidth === null) {
    return originalBlob;
  }

  return new Promise<Blob>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const tempUrl = URL.createObjectURL(originalBlob);

    img.onload = () => {
      try {
        const scale = img.naturalWidth > meta.maxWidth! ? meta.maxWidth! / img.naturalWidth : 1;
        const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
        const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(tempUrl);
          resolve(originalBlob);
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        canvas.toBlob(
          (resizedBlob) => {
            URL.revokeObjectURL(tempUrl);
            resolve(resizedBlob ?? originalBlob);
          },
          'image/jpeg',
          meta.quality
        );
      } catch {
        URL.revokeObjectURL(tempUrl);
        resolve(originalBlob);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      resolve(originalBlob);
    };

    img.src = tempUrl;
  });
}

export async function inspectProductImageCache(
  images: string[],
  qualityMode: ImageQuality
): Promise<{
  allCached: boolean;
  cachedCount: number;
  totalCount: number;
  cachedDataUrls: Record<string, string>;
}> {
  if (images.length === 0) {
    return {allCached: false, cachedCount: 0, totalCount: 0, cachedDataUrls: {}};
  }
  const cachedDataUrls: Record<string, string> = {};
  let cachedCount = 0;

  for (const rawUrl of images) {
    const cacheKey = buildImageCacheKey(rawUrl, qualityMode);
    const hit = await getCachedImageByKey(cacheKey);
    if (hit && hit.dataUrl) {
      cachedCount += 1;
      cachedDataUrls[rawUrl] = hit.dataUrl;
    }
  }

  return {
    allCached: cachedCount === images.length,
    cachedCount,
    totalCount: images.length,
    cachedDataUrls,
  };
}

export interface DownloadImagesResult {
  status: 'downloaded' | 'already_cached' | 'partial_cached' | 'locked' | 'failed';
  downloaded: number;
  skippedCached: number;
  qualityLabel: string;
  records: DownloadedFileRecord[];
  cachedDataUrls: Record<string, string>;
}

export async function downloadProductImages(
  product: Product,
  qualityMode: ImageQuality
): Promise<DownloadImagesResult> {
  const lockKey = `${product.id}::${qualityMode}`;
  const meta = IMAGE_QUALITY_META[qualityMode];

  // Prevent concurrent duplicate downloads on rapid double-clicks
  if (activeProductLocks.has(lockKey)) {
    return {
      status: 'locked',
      downloaded: 0,
      skippedCached: 0,
      qualityLabel: meta.label,
      records: [],
      cachedDataUrls: {},
    };
  }

  activeProductLocks.add(lockKey);

  try {
    const safeTitle = sanitizeFilename(product.name) || product.id;
    let downloaded = 0;
    let skippedCached = 0;
    const records: DownloadedFileRecord[] = [];
    const cachedDataUrls: Record<string, string> = {};
    const nowIso = new Date().toISOString();

    for (let i = 0; i < product.images.length; i += 1) {
      const rawUrl = product.images[i];
      const cacheKey = buildImageCacheKey(rawUrl, qualityMode);

      if (activeImageLocks.has(cacheKey)) {
        continue;
      }

      // 1. Check local storage (IndexedDB / Cache Storage) BEFORE touching network
      const existingCached = await getCachedImageByKey(cacheKey);
      if (existingCached && existingCached.dataUrl) {
        skippedCached += 1;
        cachedDataUrls[rawUrl] = existingCached.dataUrl;
        continue;
      }

      activeImageLocks.add(cacheKey);
      try {
        const source = product.cachedImages?.[rawUrl] || rawUrl;
        let blob: Blob;
        try {
          blob = await processImageByQuality(source, qualityMode);
        } catch {
          const fallbackCached = product.cachedImages?.[rawUrl];
          if (!fallbackCached) {
            continue;
          }
          const res = await fetch(fallbackCached);
          blob = await res.blob();
        }

        const ext = qualityMode === 'original' && blob.type.includes('png') ? 'png' : 'jpg';
        const fileName = `${safeTitle}-${i + 1}-${qualityMode}.${ext}`;
        const dataUrl = await blobToDataUrl(blob);

        // Save in IndexedDB + Cache Storage so future requests reuse local copy without network
        await saveCachedImage(
          {
            cacheKey,
            imageUrl: rawUrl,
            quality: qualityMode,
            fileName,
            productId: product.id,
            productName: product.name,
            dataUrl,
            savedAt: nowIso,
          },
          blob
        );

        triggerBlobDownload(blob, fileName);
        downloaded += 1;
        if (dataUrl) {
          cachedDataUrls[rawUrl] = dataUrl;
        }

        records.push({
          id: `img-${product.id}-${i}-${qualityMode}-${Date.now()}`,
          cacheKey,
          fileName,
          fileType: 'image',
          productId: product.id,
          productName: product.name,
          quality: qualityMode,
          qualityLabel: meta.label,
          previewDataUrl: dataUrl,
          downloadedAt: nowIso,
        });
      } finally {
        activeImageLocks.delete(cacheKey);
      }
    }

    if (downloaded === 0 && skippedCached > 0) {
      return {
        status: 'already_cached',
        downloaded,
        skippedCached,
        qualityLabel: meta.label,
        records,
        cachedDataUrls,
      };
    }

    if (downloaded > 0 && skippedCached > 0) {
      return {
        status: 'partial_cached',
        downloaded,
        skippedCached,
        qualityLabel: meta.label,
        records,
        cachedDataUrls,
      };
    }

    if (downloaded > 0) {
      return {
        status: 'downloaded',
        downloaded,
        skippedCached,
        qualityLabel: meta.label,
        records,
        cachedDataUrls,
      };
    }

    return {
      status: 'failed',
      downloaded: 0,
      skippedCached,
      qualityLabel: meta.label,
      records,
      cachedDataUrls,
    };
  } finally {
    activeProductLocks.delete(lockKey);
  }
}
