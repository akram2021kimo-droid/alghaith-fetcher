import React, {useMemo, useState} from 'react';
import {
  Database,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {triggerBlobDownload} from '../services/imageDownloader';
import type {DownloadedFileRecord, ImageQuality, Product} from '../types';
import {ProductCard} from './ProductCard';

interface OfflineDownloadsViewProps {
  products: Product[];
  downloadedFiles: DownloadedFileRecord[];
  imageQuality: ImageQuality;
  cacheVersion: number;
  sallaProductIds: Set<string>;
  onToggleSalla: (product: Product) => void;
  onFilesDownloaded: (records: DownloadedFileRecord[]) => void;
  onRemoveProduct: (id: string) => void;
  onClearAllProducts: () => void;
  onRemoveFileRecord: (id: string) => void;
  onClearAllFiles: () => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning') => void;
  onGoToFetch: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const OfflineDownloadsView: React.FC<OfflineDownloadsViewProps> = ({
  products,
  downloadedFiles,
  imageQuality,
  cacheVersion,
  sallaProductIds,
  onToggleSalla,
  onFilesDownloaded,
  onRemoveProduct,
  onClearAllProducts,
  onRemoveFileRecord,
  onClearAllFiles,
  onNotify,
  onGoToFetch,
}) => {
  const [subView, setSubView] = useState<'products' | 'files'>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStore, setSelectedStore] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const uniqueStores = useMemo(
    () => Array.from(new Set(products.map((p) => p.storeName).filter(Boolean))),
    [products]
  );

  const uniqueCategories = useMemo(
    () => Array.from(new Set(products.map((p) => p.categoryName).filter(Boolean))),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesStore = selectedStore ? p.storeName === selectedStore : true;
      const matchesCat = selectedCategory ? p.categoryName === selectedCategory : true;
      const matchesQuery = q
        ? p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.storeName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
        : true;
      return matchesStore && matchesCat && matchesQuery;
    });
  }, [products, searchQuery, selectedStore, selectedCategory]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return downloadedFiles;
    return downloadedFiles.filter(
      (f) =>
        f.fileName.toLowerCase().includes(q) ||
        f.productName.toLowerCase().includes(q) ||
        (f.qualityLabel ?? '').toLowerCase().includes(q)
    );
  }, [downloadedFiles, searchQuery]);

  const handleRedownloadOfflineFile = async (record: DownloadedFileRecord) => {
    if (!record.previewDataUrl) {
      onNotify('هذا الملف غير متاح لإعادة التنزيل دون اتصال', 'warning');
      return;
    }
    try {
      const response = await fetch(record.previewDataUrl);
      const blob = await response.blob();
      triggerBlobDownload(blob, record.fileName);
      onNotify(`تم حفظ الملف "${record.fileName}" مجدداً دون إنترنت`, 'success');
    } catch {
      onNotify('تعذر إعادة تنزيل الملف', 'warning');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Sub-View Switcher */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0F4C6E]">ما تم تنزيله</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              صفحة مستقلة تستعرض جميع المنتجات والصور والملفات التي تم تنزيلها وحفظها مسبقاً للعمل بالكامل بدون إنترنت.
            </p>
          </div>

          {/* Sub-view segmented toggle */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setSubView('products');
                setConfirmClearAll(false);
              }}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                subView === 'products'
                  ? 'bg-white text-[#0F4C6E] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              المنتجات المحفوظة ({products.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSubView('files');
                setConfirmClearAll(false);
              }}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                subView === 'files'
                  ? 'bg-white text-[#009688] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الصور والملفات ({downloadedFiles.length})
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                subView === 'products'
                  ? 'ابحث في المنتجات المحفوظة...'
                  : 'ابحث في الصور والملفات المنزلة...'
              }
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {subView === 'products' && (
            <>
              <select
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                aria-label="تصفية حسب المتجر"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
              >
                <option value="">كل المتاجر ({uniqueStores.length})</option>
                {uniqueStores.map((store) => (
                  <option key={store} value={store}>
                    {store}
                  </option>
                ))}
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="تصفية حسب القسم"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
              >
                <option value="">كل الأقسام ({uniqueCategories.length})</option>
                {uniqueCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        {/* Footer stats & clear action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500 tabular-nums">
          <span>
            {subView === 'products'
              ? `المعروض: ${filteredProducts.length} من أصل ${products.length} منتج`
              : `المعروض: ${filteredFiles.length} من أصل ${downloadedFiles.length} ملف`}
          </span>

          <div className="flex items-center gap-3">
            {(searchQuery || selectedStore || selectedCategory) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedStore('');
                  setSelectedCategory('');
                }}
                className="font-semibold text-[#F47A44] hover:underline cursor-pointer"
              >
                إعادة ضبط الفلاتر
              </button>
            )}

            {((subView === 'products' && products.length > 0) ||
              (subView === 'files' && downloadedFiles.length > 0)) && (
              <>
                {!confirmClearAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>
                      {subView === 'products' ? 'حذف كل المنتجات' : 'حذف سجل الملفات'}
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (subView === 'products') {
                          onClearAllProducts();
                        } else {
                          onClearAllFiles();
                        }
                        setConfirmClearAll(false);
                      }}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      تأكيد الحذف
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Content View */}
      {subView === 'products' ? (
        filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                imageQuality={imageQuality}
                cacheVersion={cacheVersion}
                isSelectedForSalla={sallaProductIds.has(product.id)}
                onToggleSalla={onToggleSalla}
                onFilesDownloaded={onFilesDownloaded}
                onRemoveLocal={onRemoveProduct}
                onNotify={onNotify}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#0F4C6E]">
              <Database className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {products.length === 0
                ? 'لا توجد منتجات منزلة بعد'
                : 'لا توجد منتجات تطابق بحثك الحالي'}
            </h3>
            <p className="mt-1.5 text-xs text-slate-500">
              {products.length === 0
                ? 'قم بجلب المنتجات من لوحة الجلب ليتم حفظها هنا وتصفحها في أي وقت دون إنترنت.'
                : 'جرّب تغيير كلمات البحث أو إزالة الفلاتر.'}
            </p>
            {products.length === 0 && (
              <button
                type="button"
                onClick={onGoToFetch}
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#F47A44] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#e16732] cursor-pointer"
              >
                الذهاب إلى لوحة الجلب
              </button>
            )}
          </div>
        )
      ) : filteredFiles.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredFiles.map((file) => (
            <article
              key={file.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-start gap-3">
                {file.fileType === 'image' && file.previewDataUrl ? (
                  <img
                    src={file.previewDataUrl}
                    alt={file.productName}
                    className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover bg-slate-100"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#009688]/10 text-[#009688]">
                    {file.fileType === 'csv' ? (
                      <FileSpreadsheet className="h-7 w-7" />
                    ) : (
                      <ImageIcon className="h-7 w-7" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-xs text-slate-500 font-complement-brand">
                    <span className="font-semibold text-[#0F4C6E]">
                      {file.fileType === 'csv' ? 'ملف سلة' : 'صورة منتج'}
                    </span>
                    {file.qualityLabel && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-[#009688]">{file.qualityLabel}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 truncate">{file.productName}</h3>
                  <p className="text-xs text-slate-400 truncate" dir="ltr">
                    {file.fileName}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {formatDate(file.downloadedAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => void handleRedownloadOfflineFile(file)}
                  className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F4C6E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0b3a55] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>إعادة التنزيل (بدون نت)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveFileRecord(file.id)}
                  aria-label="حذف الملف من السجل"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#009688]">
            <ImageIcon className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            لا توجد صور أو ملفات منزلة بعد
          </h3>
          <p className="mt-1.5 text-xs text-slate-500">
            عند تحميل صور أي منتج أو تصدير ملف CSV لمتجر سلة، سيتم حفظ نسخة منها هنا للوصول إليها لاحقاً بدون إنترنت.
          </p>
        </div>
      )}
    </div>
  );
};
