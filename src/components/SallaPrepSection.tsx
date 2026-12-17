import React, {useState} from 'react';
import {Check, Copy, FileSpreadsheet, ShoppingBag, Trash2} from 'lucide-react';
import {downloadSallaCsv, formatSallaQueueClipboard} from '../services/sallaExporter';
import type {DownloadedFileRecord, SallaItem} from '../types';

interface SallaPrepSectionProps {
  items: SallaItem[];
  onUpdateItem: (item: SallaItem) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onFilesDownloaded: (records: DownloadedFileRecord[]) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning') => void;
  onBrowseDownloads: () => void;
}

export const SallaPrepSection: React.FC<SallaPrepSectionProps> = ({
  items,
  onUpdateItem,
  onRemoveItem,
  onClearAll,
  onFilesDownloaded,
  onNotify,
  onBrowseDownloads,
}) => {
  const [copiedAll, setCopiedAll] = useState(false);

  const handleExportCsv = () => {
    if (items.length === 0) return;
    const record = downloadSallaCsv(items);
    onFilesDownloaded([record]);
    onNotify(`تم تصدير ${items.length} منتج بصيغة CSV وحفظ نسخة في «ما تم تنزيله»`, 'success');
  };

  const handleCopyAll = async () => {
    if (items.length === 0) return;
    const text = formatSallaQueueClipboard(items);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      onNotify('تم نسخ جميع المنتجات المجهزة لمتجر سلة', 'success');
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      onNotify('تعذر النسخ التلقائي إلى الحافظة', 'warning');
    }
  };

  const handleCopySingle = async (item: SallaItem) => {
    const text = formatSallaQueueClipboard([item]);
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`تم نسخ بيانات "${item.name}"`, 'success');
    } catch {
      onNotify('تعذر النسخ التلقائي', 'warning');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Bulk Export Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0F4C6E]">التجهيز لمتجر سلة</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              عدّل الاسم أو السعر أو الوصف لكل منتج محدد وصدّرها مباشرة لمتجر سلة (يعمل بالكامل على البيانات المحفوظة بدون نت).
            </p>
          </div>

          {items.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#009688] px-4 py-2 text-xs font-bold text-white hover:bg-[#007d71] cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>تصدير CSV / Excel</span>
              </button>

              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F4C6E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0b3a55] cursor-pointer whitespace-nowrap"
              >
                {copiedAll ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedAll ? 'تم النسخ' : 'نسخ جميع البيانات'}</span>
              </button>

              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" />
                <span>إفراغ القائمة</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Editable Items */}
      {items.length > 0 ? (
        <div className="space-y-4">
          {items.map((item, idx) => (
            <article
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  {item.images[0] ? (
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-xl border border-slate-200 object-cover shrink-0 bg-slate-100"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 text-slate-400 shrink-0">
                      <ShoppingBag className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs text-slate-500 font-complement-brand">
                      <span className="font-semibold text-[#0F4C6E]">منتج #{idx + 1}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{item.storeName}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">{item.name}</h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopySingle(item)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>نسخ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label="إزالة من قائمة سلة"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>إزالة</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    اسم المنتج في سلة
                  </label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => onUpdateItem({...item, name: e.target.value})}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    السعر (ر.س)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={item.price}
                    onChange={(e) => onUpdateItem({...item, price: e.target.value})}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-[#F47A44] tabular-nums focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    السعر السابق (اختياري)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={item.previousPrice}
                    onChange={(e) => onUpdateItem({...item, previousPrice: e.target.value})}
                    placeholder="اتركه فارغاً إذا لا يوجد"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 tabular-nums focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    القسم / التصنيف
                  </label>
                  <input
                    type="text"
                    value={item.categoryName}
                    onChange={(e) => onUpdateItem({...item, categoryName: e.target.value})}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    وصف وتفاصيل المنتج
                  </label>
                  <textarea
                    rows={3}
                    value={item.description}
                    onChange={(e) => onUpdateItem({...item, description: e.target.value})}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-800 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#009688]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            قائمة التجهيز لمتجر سلة فارغة حالياً
          </h3>
          <p className="mt-1.5 text-xs text-slate-500">
            اضغط على زر «تحديد للإضافة إلى متجر سلة» في أي بطاقة منتج لإضافته هنا وتعديله وتصديره كملف CSV/Excel.
          </p>
          <button
            type="button"
            onClick={onBrowseDownloads}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F4C6E] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0b3a55] cursor-pointer"
          >
            استعراض ما تم تنزيله
          </button>
        </div>
      )}
    </div>
  );
};
