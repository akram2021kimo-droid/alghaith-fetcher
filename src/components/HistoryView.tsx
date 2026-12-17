import React, {useMemo, useState} from 'react';
import {History, Trash2} from 'lucide-react';
import type {HistoryEntry} from '../types';

interface HistoryViewProps {
  entries: HistoryEntry[];
  onClearAll: () => void;
  onClearByFilter: (storeName: string, categoryName: string) => void;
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

export const HistoryView: React.FC<HistoryViewProps> = ({
  entries,
  onClearAll,
  onClearByFilter,
}) => {
  const [filterStore, setFilterStore] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Deduplicate display by productId so each fetched product shows once cleanly
  const uniqueProductsInHistory = useMemo(() => {
    const map = new Map<string, HistoryEntry>();
    for (const entry of entries) {
      if (!map.has(entry.productId)) {
        map.set(entry.productId, entry);
      }
    }
    return Array.from(map.values());
  }, [entries]);

  const stores = useMemo(
    () => Array.from(new Set(uniqueProductsInHistory.map((e) => e.storeName).filter(Boolean))),
    [uniqueProductsInHistory]
  );

  const categories = useMemo(
    () => Array.from(new Set(uniqueProductsInHistory.map((e) => e.categoryName).filter(Boolean))),
    [uniqueProductsInHistory]
  );

  const displayed = useMemo(() => {
    return uniqueProductsInHistory.filter((entry) => {
      const mStore = filterStore ? entry.storeName === filterStore : true;
      const mCat = filterCategory ? entry.categoryName === filterCategory : true;
      return mStore && mCat;
    });
  }, [uniqueProductsInHistory, filterStore, filterCategory]);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0F4C6E]">سجل المنتجات المجلوبة (منع التكرار)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              يحتفظ التطبيق بالمعرّفات الفريدة والروابط لكل منتج سبق جلبه لمنع تكراره مستقبلاً، ويمكنك مسح السجل كاملاً أو لمتجر وقسم محدد.
            </p>
          </div>

          {uniqueProductsInHistory.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              {!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>مسح السجل كاملاً</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClearAll(false);
                    }}
                    className="min-h-[42px] rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    تأكيد المسح الكامل
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Selective Clear Filter */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <select
            value={filterStore}
            onChange={(e) => setFilterStore(e.target.value)}
            aria-label="اختيار المتجر في السجل"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
          >
            <option value="">كل المتاجر</option>
            {stores.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="اختيار القسم في السجل"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
          >
            <option value="">كل الأقسام</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!filterStore && !filterCategory}
            onClick={() => {
              onClearByFilter(filterStore, filterCategory);
              setFilterStore('');
              setFilterCategory('');
            }}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>مسح سجل المتجر / القسم المحدد</span>
          </button>
        </div>
      </section>

      {displayed.length > 0 ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="divide-y divide-slate-100">
            {displayed.map((entry) => (
              <div
                key={entry.uniqueKey}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-complement-brand">
                    <span className="font-semibold text-[#0F4C6E]">{entry.storeName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#009688]">{entry.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDate(entry.fetchedAt)}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 truncate">{entry.productName}</h3>
                  <p className="text-xs text-slate-400 truncate font-mono" dir="ltr">
                    ID: {entry.productId} · {entry.productUrl}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#0F4C6E]">
            <History className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">السجل فارغ حالياً</h3>
          <p className="mt-1.5 text-xs text-slate-500">
            عند جلب أي منتج، سيتم تسجيل معرّفه ورابطه هنا تلقائياً لمنع جلبه مرة أخرى.
          </p>
        </div>
      )}
    </div>
  );
};
