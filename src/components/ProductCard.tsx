import React, {useEffect, useState} from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  ImageOff,
  Loader2,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  downloadProductImages,
  IMAGE_QUALITY_META,
  inspectProductImageCache,
} from '../services/imageDownloader';
import {formatProductClipboardText} from '../services/sallaExporter';
import type {DownloadedFileRecord, ImageQuality, Product} from '../types';

interface ProductCardProps {
  product: Product;
  imageQuality: ImageQuality;
  cacheVersion?: number;
  isSelectedForSalla: boolean;
  onToggleSalla: (product: Product) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning') => void;
  onFilesDownloaded?: (records: DownloadedFileRecord[]) => void;
  onRemoveLocal?: (productId: string) => void;
}

function formatArabicDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return iso;
  }
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  imageQuality,
  cacheVersion = 0,
  isSelectedForSalla,
  onToggleSalla,
  onNotify,
  onFilesDownloaded,
  onRemoveLocal,
}) => {
  const [imageIndex, setImageIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [cacheState, setCacheState] = useState<{
    allCached: boolean;
    cachedCount: number;
    cachedDataUrls: Record<string, string>;
  }>({
    allCached: false,
    cachedCount: 0,
    cachedDataUrls: {},
  });

  useEffect(() => {
    let active = true;
    void inspectProductImageCache(product.images, imageQuality).then((res) => {
      if (!active) return;
      setCacheState({
        allCached: res.allCached,
        cachedCount: res.cachedCount,
        cachedDataUrls: res.cachedDataUrls,
      });
    });
    return () => {
      active = false;
    };
  }, [product.images, imageQuality, cacheVersion]);

  const images = product.images.length > 0 ? product.images : [];
  const activeUrl = images[imageIndex] ?? '';
  // Prefer quality-cached local image first, then offline product preview cache, then source URL
  const displaySrc = activeUrl
    ? cacheState.cachedDataUrls[activeUrl] || product.cachedImages?.[activeUrl] || activeUrl
    : '';
  const isImageBroken = !displaySrc || failedUrls[activeUrl];

  const qualityLabel = IMAGE_QUALITY_META[imageQuality].label;

  const handleNextImage = () => {
    if (images.length <= 1) return;
    setImageIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrevImage = () => {
    if (images.length <= 1) return;
    setImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleCopyDetails = async () => {
    const text = formatProductClipboardText(product);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify('تم نسخ الاسم والسعر والتفاصيل إلى الحافظة', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('تعذر النسخ التلقائي، يرجى المحاولة يدوياً', 'warning');
    }
  };

  const handleDownloadImages = async () => {
    if (downloading) return;
    if (images.length === 0) {
      onNotify('لا توجد صور متاحة لهذا المنتج', 'info');
      return;
    }

    if (cacheState.allCached) {
      onNotify(
        `الصور محفوظة مسبقاً بدقة ${qualityLabel} (بدون استهلاك إضافي)`,
        'info'
      );
      return;
    }

    setDownloading(true);
    try {
      const result = await downloadProductImages(product, imageQuality);

      if (result.status === 'locked') {
        return;
      }

      if (Object.keys(result.cachedDataUrls).length > 0) {
        setCacheState((prev) => ({
          allCached: true,
          cachedCount: images.length,
          cachedDataUrls: {...prev.cachedDataUrls, ...result.cachedDataUrls},
        }));
      }

      if (result.status === 'already_cached') {
        onNotify(
          `محفوظة مسبقاً بدقة ${result.qualityLabel} (بدون استهلاك إضافي)`,
          'info'
        );
        return;
      }

      if (result.records.length > 0 && onFilesDownloaded) {
        onFilesDownloaded(result.records);
      }

      if (result.status === 'partial_cached') {
        onNotify(
          `تم تنزيل ${result.downloaded} صورة جديدة وتجاهل ${result.skippedCached} محفوظة مسبقاً بدقة ${result.qualityLabel}`,
          'success'
        );
      } else if (result.status === 'downloaded') {
        onNotify(
          `تم تنزيل وحفظ ${result.downloaded} صورة بدقة ${result.qualityLabel}`,
          'success'
        );
      } else {
        onNotify('تعذر تنزيل الصور حالياً', 'warning');
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-transform duration-150 hover:-translate-y-0.5">
      {/* Multi-image Gallery */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {!isImageBroken ? (
          <img
            src={displaySrc}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() =>
              setFailedUrls((prev) => ({
                ...prev,
                [activeUrl]: true,
              }))
            }
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F4C6E]/8 via-slate-100 to-[#009688]/10 p-4 text-center">
            <ImageOff className="h-8 w-8 text-[#0F4C6E]/60" />
            <p className="text-xs font-medium text-slate-600 line-clamp-2">{product.name}</p>
          </div>
        )}

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevImage}
              aria-label="الصورة السابقة"
              className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#0F4C6E] shadow-sm backdrop-blur-xs transition hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNextImage}
              aria-label="الصورة التالية"
              className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#0F4C6E] shadow-sm backdrop-blur-xs transition hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5">
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setImageIndex(idx)}
                  aria-label={`عرض الصورة ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === imageIndex ? 'w-5 bg-[#F47A44]' : 'w-2 bg-white/80 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {onRemoveLocal && (
          <button
            type="button"
            onClick={() => onRemoveLocal(product.id)}
            aria-label="حذف من المحفوظات"
            className="absolute top-2.5 left-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-slate-600 shadow-sm backdrop-blur-xs transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Product Body */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 font-complement-brand">
          <span className="font-semibold text-[#0F4C6E]">{product.storeName}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#009688] font-medium">{product.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatArabicDateTime(product.addedAt)}</span>
        </div>

        <h3 className="text-base font-bold leading-snug text-slate-900">{product.name}</h3>

        <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
          <span className="text-lg font-bold text-[#F47A44]">
            {product.price} {product.currency}
          </span>
          {product.previousPrice !== undefined && product.previousPrice !== null && (
            <span className="text-sm text-slate-400 line-through">
              السعر السابق: {product.previousPrice} {product.currency}
            </span>
          )}
          {product.salePrice !== undefined && product.salePrice !== null && (
            <span className="text-sm font-semibold text-[#009688]">
              سعر التخفيض: {product.salePrice} {product.currency}
            </span>
          )}
        </div>

        <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">
          {product.description || 'لا توجد تفاصيل إضافية لهذا المنتج.'}
        </p>

        {/* Cache Status Notice (when saved at current quality) */}
        {cacheState.allCached && images.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#009688]">
            <Database className="h-3.5 w-3.5 shrink-0" />
            <span>محفوظة مسبقاً بدقة {qualityLabel} (بدون استهلاك إضافي)</span>
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyDetails}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-[#009688]" /> : <Copy className="h-4 w-4" />}
              <span className="truncate">{copied ? 'تم النسخ' : 'نسخ الاسم والسعر والتفاصيل'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadImages()}
              disabled={downloading}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                cacheState.allCached
                  ? 'border-[#009688]/40 bg-[#009688]/10 text-[#009688] hover:bg-[#009688]/15'
                  : 'border-slate-200 bg-slate-50 text-[#0F4C6E] hover:bg-slate-100'
              }`}
            >
              {downloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  <span className="truncate">جاري التحميل...</span>
                </>
              ) : cacheState.allCached ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span className="truncate">محفوظة مسبقاً ({qualityLabel})</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 shrink-0" />
                  <span className="truncate">تحميل الصور ({qualityLabel})</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleSalla(product)}
            className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
              isSelectedForSalla
                ? 'bg-[#009688] text-white hover:bg-[#007d71]'
                : 'bg-[#0F4C6E] text-white hover:bg-[#0b3a55]'
            }`}
          >
            {isSelectedForSalla ? (
              <>
                <Check className="h-4 w-4" />
                <span>محدد للإضافة إلى متجر سلة</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                <span>تحديد للإضافة إلى متجر سلة</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
