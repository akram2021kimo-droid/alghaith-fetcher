import React, {useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Database,
  Hash,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Store,
  WifiOff,
  X,
} from 'lucide-react';
import {determineFetchCase} from '../services/fetchService';
import type {
  AppTab,
  DownloadedFileRecord,
  FetchParams,
  FetchSummary,
  ImageQuality,
  Product,
  UserDefinedItem,
} from '../types';
import {ProductCard} from './ProductCard';

interface FetchPanelProps {
  params: FetchParams;
  onChangeParams: (next: FetchParams) => void;
  onExecuteFetch: () => void;
  isFetching: boolean;
  isOnline: boolean;
  summary: FetchSummary | null;
  downloadedCount: number;
  historyCount: number;
  sallaCount: number;
  imageQuality: ImageQuality;
  cacheVersion: number;
  savedStores: UserDefinedItem[];
  savedCategories: UserDefinedItem[];
  sallaProductIds: Set<string>;
  onToggleSalla: (product: Product) => void;
  onFilesDownloaded: (records: DownloadedFileRecord[]) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning') => void;
  onNavigateTab: (tab: AppTab) => void;
}

export const FetchPanel: React.FC<FetchPanelProps> = ({
  params,
  onChangeParams,
  onExecuteFetch,
  isFetching,
  isOnline,
  summary,
  downloadedCount,
  historyCount,
  sallaCount,
  imageQuality,
  cacheVersion,
  savedStores,
  savedCategories,
  sallaProductIds,
  onToggleSalla,
  onFilesDownloaded,
  onNotify,
  onNavigateTab,
}) => {
  const activeCase = determineFetchCase(params.storeName, params.categoryName);
  const [openPicker, setOpenPicker] = useState<'store' | 'category' | null>(null);

  const storeContainerRef = useRef<HTMLDivElement | null>(null);
  const categoryContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        openPicker === 'store' &&
        storeContainerRef.current &&
        !storeContainerRef.current.contains(target)
      ) {
        setOpenPicker(null);
      }
      if (
        openPicker === 'category' &&
        categoryContainerRef.current &&
        !categoryContainerRef.current.contains(target)
      ) {
        setOpenPicker(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openPicker]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOpenPicker(null);
    onExecuteFetch();
  };

  return (
    <div className="space-y-6">
      {/* Brand Intro Card + Quick Offline Status Overview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/icon.png"
              alt="شعار تطبيق الغيث"
              className="h-20 w-20 shrink-0 rounded-2xl object-contain bg-white"
            />
            <div className="space-y-1">
              <h1 className="font-display-brand text-2xl sm:text-3xl font-bold text-[#0F4C6E]">
                الغيث لجلب وتجهيز المنتجات
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                حدّد المتجر والقسم والكمية بنفسك لجلب أحدث المنتجات بدون تكرار، مع حفظ كامل دون إنترنت وتجهيزها لمتجر سلة.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3 sm:border-t-0 sm:border-r sm:pr-5 sm:pt-0 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('downloads')}
              className="text-right hover:opacity-80 cursor-pointer"
            >
              <div className="text-xs text-slate-500">ما تم تنزيله</div>
              <div className="text-lg font-bold text-[#0F4C6E] tabular-nums">{downloadedCount}</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('history')}
              className="text-right hover:opacity-80 cursor-pointer"
            >
              <div className="text-xs text-slate-500">السجل</div>
              <div className="text-lg font-bold text-[#009688] tabular-nums">{historyCount}</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('salla')}
              className="text-right hover:opacity-80 cursor-pointer"
            >
              <div className="text-xs text-slate-500">سلة</div>
              <div className="text-lg font-bold text-[#F47A44] tabular-nums">{sallaCount}</div>
            </button>
          </div>
        </div>
      </section>

      {/* Main Fetch Settings Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0F4C6E]">لوحة إعدادات الجلب</h2>
            <p className="text-xs text-slate-500 mt-0.5 font-complement-brand">
              الحالة النشطة: {activeCase.label}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('settings')}
            className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0F4C6E] hover:bg-slate-100 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            <span>إدارة المتاجر والأقسام</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* 1. Store Name Picker & Input */}
            <div ref={storeContainerRef} className="relative space-y-2">
              <label htmlFor="store-input" className="block text-sm font-semibold text-slate-800">
                اسم المتجر <span className="text-xs font-normal text-slate-400">(اختياري)</span>
              </label>
              <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-[#0F4C6E] focus-within:bg-white">
                <button
                  type="button"
                  onClick={() => setOpenPicker(openPicker === 'store' ? null : 'store')}
                  title="اختيار من المتاجر المضافة"
                  aria-label="اختيار اسم المتجر من القائمة"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center border-l border-slate-200 bg-white px-2.5 text-[#0F4C6E] hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <Store className="h-4 w-4" />
                </button>
                <input
                  id="store-input"
                  type="text"
                  value={params.storeName}
                  onFocus={() => setOpenPicker('store')}
                  onChange={(e) => onChangeParams({...params, storeName: e.target.value})}
                  placeholder="اختر أو اكتب اسم المتجر (أو اتركه فارغاً)"
                  className="min-h-[44px] w-full bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {params.storeName ? (
                  <button
                    type="button"
                    onClick={() => onChangeParams({...params, storeName: ''})}
                    aria-label="مسح اسم المتجر"
                    className="flex min-h-[44px] min-w-[40px] items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpenPicker(openPicker === 'store' ? null : 'store')}
                    aria-label="عرض المتاجر المحفوظة"
                    className="flex min-h-[44px] min-w-[40px] items-center justify-center text-slate-400 hover:text-[#0F4C6E] cursor-pointer shrink-0"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Dynamic Dropdown from User Settings Only */}
              {openPicker === 'store' && (
                <div className="absolute right-0 left-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {savedStores.length > 0 ? (
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          onChangeParams({...params, storeName: ''});
                          setOpenPicker(null);
                        }}
                        className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 cursor-pointer"
                      >
                        <span>ترك المتجر فارغاً (جميع المتاجر)</span>
                        {params.storeName === '' && <Check className="h-3.5 w-3.5 text-[#009688]" />}
                      </button>
                      {savedStores.map((store) => {
                        const selected = params.storeName === store.name;
                        return (
                          <button
                            key={store.id}
                            type="button"
                            onClick={() => {
                              onChangeParams({...params, storeName: store.name});
                              setOpenPicker(null);
                            }}
                            className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                              selected
                                ? 'bg-[#0F4C6E] text-white'
                                : 'text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            <span>{store.name}</span>
                            {selected && <Check className="h-3.5 w-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-3 text-center space-y-2">
                      <p className="text-xs text-slate-500">
                        لم تقم بإضافة أي متاجر في الإعدادات بعد.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPicker(null);
                          onNavigateTab('settings');
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F4C6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0b3a55] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>إضافة اسم متجر من الإعدادات</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Quick dynamic chips when user has added stores */}
              {savedStores.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {savedStores.map((store) => (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() =>
                        onChangeParams({
                          ...params,
                          storeName: params.storeName === store.name ? '' : store.name,
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs transition cursor-pointer ${
                        params.storeName === store.name
                          ? 'border-[#0F4C6E] bg-[#0F4C6E] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {store.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Category Name Picker & Input */}
            <div ref={categoryContainerRef} className="relative space-y-2">
              <label htmlFor="category-input" className="block text-sm font-semibold text-slate-800">
                اسم القسم <span className="text-xs font-normal text-slate-400">(اختياري)</span>
              </label>
              <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-[#009688] focus-within:bg-white">
                <button
                  type="button"
                  onClick={() => setOpenPicker(openPicker === 'category' ? null : 'category')}
                  title="اختيار من الأقسام المضافة"
                  aria-label="اختيار اسم القسم من القائمة"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center border-l border-slate-200 bg-white px-2.5 text-[#009688] hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <Layers className="h-4 w-4" />
                </button>
                <input
                  id="category-input"
                  type="text"
                  value={params.categoryName}
                  onFocus={() => setOpenPicker('category')}
                  onChange={(e) => onChangeParams({...params, categoryName: e.target.value})}
                  placeholder="اختر أو اكتب اسم القسم (أو اتركه فارغاً)"
                  className="min-h-[44px] w-full bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {params.categoryName ? (
                  <button
                    type="button"
                    onClick={() => onChangeParams({...params, categoryName: ''})}
                    aria-label="مسح اسم القسم"
                    className="flex min-h-[44px] min-w-[40px] items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpenPicker(openPicker === 'category' ? null : 'category')}
                    aria-label="عرض الأقسام المحفوظة"
                    className="flex min-h-[44px] min-w-[40px] items-center justify-center text-slate-400 hover:text-[#009688] cursor-pointer shrink-0"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Dynamic Dropdown from User Settings Only */}
              {openPicker === 'category' && (
                <div className="absolute right-0 left-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {savedCategories.length > 0 ? (
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          onChangeParams({...params, categoryName: ''});
                          setOpenPicker(null);
                        }}
                        className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 cursor-pointer"
                      >
                        <span>ترك القسم فارغاً (كل الأقسام)</span>
                        {params.categoryName === '' && (
                          <Check className="h-3.5 w-3.5 text-[#009688]" />
                        )}
                      </button>
                      {savedCategories.map((cat) => {
                        const selected = params.categoryName === cat.name;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              onChangeParams({...params, categoryName: cat.name});
                              setOpenPicker(null);
                            }}
                            className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                              selected
                                ? 'bg-[#009688] text-white'
                                : 'text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            <span>{cat.name}</span>
                            {selected && <Check className="h-3.5 w-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-3 text-center space-y-2">
                      <p className="text-xs text-slate-500">
                        لم تقم بإضافة أي أقسام في الإعدادات بعد.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPicker(null);
                          onNavigateTab('settings');
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#009688] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#007d71] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>إضافة قسم من الإعدادات</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Quick dynamic chips when user has added categories */}
              {savedCategories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {savedCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        onChangeParams({
                          ...params,
                          categoryName: params.categoryName === cat.name ? '' : cat.name,
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs transition cursor-pointer ${
                        params.categoryName === cat.name
                          ? 'border-[#009688] bg-[#009688] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Flexible Quantity Field with Icon & Steppers */}
            <div className="space-y-2">
              <label htmlFor="quantity-input" className="block text-sm font-semibold text-slate-800">
                الكمية المطلوبة
              </label>
              <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-[#F47A44] focus-within:bg-white">
                <div className="flex min-h-[44px] min-w-[44px] items-center justify-center border-l border-slate-200 bg-white px-2.5 text-[#F47A44] shrink-0">
                  <Hash className="h-4 w-4" />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      ...params,
                      quantity: Math.max(1, (params.quantity || 1) - 1),
                    })
                  }
                  aria-label="إنقاص الكمية"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center border-l border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="quantity-input"
                  type="number"
                  min={1}
                  max={999}
                  value={params.quantity}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    onChangeParams({
                      ...params,
                      quantity: Number.isNaN(parsed) ? 1 : Math.max(1, parsed),
                    });
                  }}
                  className="min-h-[44px] w-full bg-transparent px-3 py-2 text-center text-base font-bold text-[#0F4C6E] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      ...params,
                      quantity: Math.max(1, (params.quantity || 1) + 1),
                    })
                  }
                  aria-label="زيادة الكمية"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center border-r border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                أدخل أي رقم تريده أو استخدم أزرار الزيادة والنقصان.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              يتم الترتيب دائماً من الأحدث إضافةً وتجاهل أي منتج سبق جلبه تلقائياً.
            </p>
            <button
              type="submit"
              disabled={isFetching}
              className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#F47A44] px-7 py-3 text-base font-bold text-white shadow-sm transition hover:bg-[#e16732] active:scale-[0.99] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {isFetching ? (
                <>
                  <RefreshCw className="h-5 w-5 animate-spin" />
                  <span>جاري الجلب...</span>
                </>
              ) : (
                <>
                  <Search className="h-5 w-5" />
                  <span>جلب المنتجات</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Gentle Offline Notice */}
      {(!isOnline || summary?.offlineBlocked) && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <div className="flex items-start gap-3">
            <WifiOff className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold">
                {summary?.offlineBlocked
                  ? 'الاتصال بالإنترنت غير متوفر حالياً لإتمام عملية الجلب'
                  : 'أنت تعمل الآن في وضع عدم الاتصال'}
              </h3>
              <p className="text-xs leading-relaxed text-amber-800">
                لا تقلق، جميع المنتجات والملفات التي تم تنزيلها مسبقاً محفوظة محلياً ويمكنك استعراضها والعمل عليها في أي وقت دون إنترنت.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('downloads')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" />
                <span>الانتقال إلى ما تم تنزيله</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Error Message */}
      {summary?.errorMessage && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold">تعذر إتمام الجلب</h3>
              <p className="text-xs text-rose-700 mt-0.5">{summary.errorMessage}</p>
            </div>
          </div>
        </section>
      )}

      {/* Fetch Result Summary */}
      {summary && !summary.offlineBlocked && !summary.errorMessage && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2
                  className={`h-5 w-5 shrink-0 ${
                    summary.addedCount > 0 ? 'text-[#009688]' : 'text-[#F47A44]'
                  }`}
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">ملخص عملية الجلب</h3>
                  <p className="text-xs text-slate-500">{summary.caseLabel}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">المنتجات الجديدة المضافة:</span>
                  <span className="font-bold text-[#009688] text-sm">{summary.addedCount}</span>
                </div>
                <span aria-hidden="true" className="text-slate-300">|</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">المكررة المتجاهلة:</span>
                  <span className="font-bold text-[#F47A44] text-sm">
                    {summary.skippedDuplicateCount}
                  </span>
                </div>
                <span aria-hidden="true" className="text-slate-300">|</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">إجمالي المطابق:</span>
                  <span className="font-bold text-[#0F4C6E] text-sm">
                    {summary.totalMatchedCount}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {summary.addedProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {summary.addedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  imageQuality={imageQuality}
                  cacheVersion={cacheVersion}
                  isSelectedForSalla={sallaProductIds.has(product.id)}
                  onToggleSalla={onToggleSalla}
                  onFilesDownloaded={onFilesDownloaded}
                  onNotify={onNotify}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">
                لم يتم إضافة منتجات جديدة في هذه العملية.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {summary.skippedDuplicateCount > 0
                  ? `جميع المنتجات المطابقة (${summary.skippedDuplicateCount}) سبق جلبها وتم تجاهلها لمنع التكرار.`
                  : 'لا توجد منتجات مطابقة للشروط المحددة في المصدر الحالي.'}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
