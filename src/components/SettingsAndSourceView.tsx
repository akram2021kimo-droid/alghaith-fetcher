import React, {useState} from 'react';
import {
  Check,
  Download,
  FlaskConical,
  Globe,
  Image as ImageIcon,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Smartphone,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {SAMPLE_IMAGE_POOL} from '../services/catalogData';
import {IMAGE_QUALITY_META} from '../services/imageDownloader';
import type {AppSettings, ImageQuality, Product, UserDefinedItem} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsAndSourceViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  savedStores: UserDefinedItem[];
  savedCategories: UserDefinedItem[];
  onAddStore: (name: string) => void;
  onEditStore: (item: UserDefinedItem) => void;
  onDeleteStore: (id: string) => void;
  onAddCategory: (name: string) => void;
  onEditCategory: (item: UserDefinedItem) => void;
  onDeleteCategory: (id: string) => void;
  onInjectSimulatorProduct: (product: Product) => void;
  onResetSimulatorExtras: () => void;
  onRunPresetCase: (storeName: string, categoryName: string, quantity: number) => void;
  simulatorExtrasCount: number;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

const QUALITY_ORDER: ImageQuality[] = ['low', 'medium', 'high', 'original'];

export const SettingsAndSourceView: React.FC<SettingsAndSourceViewProps> = ({
  settings,
  onUpdateSettings,
  savedStores,
  savedCategories,
  onAddStore,
  onEditStore,
  onDeleteStore,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onInjectSimulatorProduct,
  onResetSimulatorExtras,
  onRunPresetCase,
  simulatorExtrasCount,
  onNotify,
}) => {
  // Store management state
  const [newStoreName, setNewStoreName] = useState('');
  const [editingStoreId, setEditingStoreId] = useState<string | null>(null);
  const [editingStoreText, setEditingStoreText] = useState('');

  // Category management state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryText, setEditingCategoryText] = useState('');

  // Simulator product input state (never hardcoded to fake store lists)
  const [simName, setSimName] = useState('منتج تجريبي جديد — إصدار محدود');
  const [simStore, setSimStore] = useState('');
  const [simCategory, setSimCategory] = useState('');
  const [simPrice, setSimPrice] = useState('320');

  const handleCreateStore = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStoreName.trim();
    if (!trimmed) {
      onNotify('يرجى كتابة اسم المتجر قبل الإضافة', 'warning');
      return;
    }
    if (savedStores.some((s) => s.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      onNotify('اسم المتجر مضاف بالفعل', 'info');
      return;
    }
    onAddStore(trimmed);
    setNewStoreName('');
  };

  const handleSaveEditStore = (item: UserDefinedItem) => {
    const trimmed = editingStoreText.trim();
    if (!trimmed) return;
    onEditStore({...item, name: trimmed});
    setEditingStoreId(null);
    setEditingStoreText('');
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      onNotify('يرجى كتابة اسم القسم قبل الإضافة', 'warning');
      return;
    }
    if (savedCategories.some((c) => c.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      onNotify('اسم القسم مضاف بالفعل', 'info');
      return;
    }
    onAddCategory(trimmed);
    setNewCategoryName('');
  };

  const handleSaveEditCategory = (item: UserDefinedItem) => {
    const trimmed = editingCategoryText.trim();
    if (!trimmed) return;
    onEditCategory({...item, name: trimmed});
    setEditingCategoryId(null);
    setEditingCategoryText('');
  };

  const handleAddSimulatedProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const uniqueSuffix = Date.now().toString().slice(-5);
    const randomImg = SAMPLE_IMAGE_POOL[Math.floor(Math.random() * SAMPLE_IMAGE_POOL.length)];
    const secondaryImg =
      SAMPLE_IMAGE_POOL[(SAMPLE_IMAGE_POOL.indexOf(randomImg) + 1) % SAMPLE_IMAGE_POOL.length];

    const fallbackStore = savedStores[0]?.name || 'متجر مخصص';
    const fallbackCategory = savedCategories[0]?.name || 'وصل حديثاً';

    const newProduct: Product = {
      id: `sim-${uniqueSuffix}`,
      url: `https://simulator.alghaith.sa/products/sim-${uniqueSuffix}`,
      name: simName.trim() || `منتج تجريبي #${uniqueSuffix}`,
      storeName: simStore.trim() || fallbackStore,
      categoryName: simCategory.trim() || fallbackCategory,
      price: Number(simPrice) || 299,
      previousPrice: null,
      currency: 'ر.س',
      description:
        'منتج مضاف عبر الوضع التجريبي لاختبار منطق الترتيب حسب الأحدث ومنع التكرار الذكي عند جلب كمية أكبر من المتاح الجديد.',
      images: [randomImg, secondaryImg],
      addedAt: new Date().toISOString(),
    };

    onInjectSimulatorProduct(newProduct);
    onNotify(`تمت إضافة "${newProduct.name}" إلى محاكي المتجر بأحدث تاريخ ووقت`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* 1. User-Defined Stores & Categories Management */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Add Store Name Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C6E]/10 text-[#0F4C6E] shrink-0">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F4C6E]">إدارة أسماء المتاجر</h2>
              <p className="text-xs text-slate-500">
                أضف أسماء متاجرك لتظهر في الاختيار السريع داخل لوحة الجلب (محفوظة محلياً بدون نت).
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateStore} className="flex gap-2">
            <input
              type="text"
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              placeholder="اكتب اسم المتجر الجديد..."
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F4C6E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0b3a55] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة اسم متجر</span>
            </button>
          </form>

          {savedStores.length > 0 ? (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
              {savedStores.map((store) => (
                <li
                  key={store.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5"
                >
                  {editingStoreId === store.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editingStoreText}
                        onChange={(e) => setEditingStoreText(e.target.value)}
                        className="min-h-[38px] flex-1 rounded-lg border border-[#0F4C6E] bg-white px-2.5 py-1 text-sm text-slate-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEditStore(store)}
                        aria-label="حفظ التعديل"
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#009688] text-white hover:bg-[#007d71] cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingStoreId(null)}
                        aria-label="إلغاء التعديل"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-semibold text-slate-800 truncate">
                        {store.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStoreId(store.id);
                            setEditingStoreText(store.name);
                          }}
                          aria-label={`تعديل ${store.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-[#0F4C6E] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteStore(store.id)}
                          aria-label={`حذف ${store.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              لا توجد أسماء متاجر مضافة بعد. أضف أول متجر من الأعلى.
            </div>
          )}
        </section>

        {/* Add Category Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#009688]/10 text-[#009688] shrink-0">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F4C6E]">إدارة الأقسام</h2>
              <p className="text-xs text-slate-500">
                أضف الأقسام الخاصة بك لتظهر في الاختيار السريع داخل لوحة الجلب (محفوظة محلياً بدون نت).
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="اكتب اسم القسم الجديد..."
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#009688] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#009688] px-4 py-2 text-xs font-bold text-white hover:bg-[#007d71] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة قسم</span>
            </button>
          </form>

          {savedCategories.length > 0 ? (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
              {savedCategories.map((cat) => (
                <li
                  key={cat.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5"
                >
                  {editingCategoryId === cat.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editingCategoryText}
                        onChange={(e) => setEditingCategoryText(e.target.value)}
                        className="min-h-[38px] flex-1 rounded-lg border border-[#009688] bg-white px-2.5 py-1 text-sm text-slate-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEditCategory(cat)}
                        aria-label="حفظ التعديل"
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#009688] text-white hover:bg-[#007d71] cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCategoryId(null)}
                        aria-label="إلغاء التعديل"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-semibold text-slate-800 truncate">
                        {cat.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategoryId(cat.id);
                            setEditingCategoryText(cat.name);
                          }}
                          aria-label={`تعديل ${cat.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-[#0F4C6E] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(cat.id)}
                          aria-label={`حذف ${cat.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              لا توجد أقسام مضافة بعد. أضف أول قسم من الأعلى.
            </div>
          )}
        </section>
      </div>

      {/* 2. Image Download Quality Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <ImageIcon className="h-5 w-5 text-[#0F4C6E]" />
          <div>
            <h2 className="text-lg font-bold text-[#0F4C6E]">دقة تنزيل الصور</h2>
            <p className="text-xs text-slate-500">
              يتم تطبيق الدقة المختارة تلقائياً عند الضغط على «تحميل الصور» في أي بطاقة منتج.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUALITY_ORDER.map((key) => {
            const meta = IMAGE_QUALITY_META[key];
            const active = settings.imageQuality === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onUpdateSettings({...settings, imageQuality: key});
                  onNotify(`تم ضبط دقة التنزيل على: ${meta.label}`, 'info');
                }}
                className={`flex min-h-[76px] flex-col items-start justify-between rounded-xl border p-3.5 text-right transition cursor-pointer ${
                  active
                    ? 'border-[#0F4C6E] bg-[#0F4C6E]/5'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{meta.label}</span>
                  {active && <Check className="h-4 w-4 text-[#009688]" />}
                </div>
                <span className="text-xs text-slate-500 mt-1">{meta.subtitle}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Data Source Mode (External JSON vs Test Simulator) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Globe className="h-5 w-5 text-[#009688]" />
          <div>
            <h2 className="text-lg font-bold text-[#0F4C6E]">مصدر البيانات والوضع التجريبي</h2>
            <p className="text-xs text-slate-500">
              اختر بين الوضع التجريبي المدمج أو ربط رابط ملف JSON خارجي (مثل رابط Raw من GitHub).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onUpdateSettings({...settings, dataSourceMode: 'simulator'})}
            className={`flex min-h-[68px] items-center gap-3 rounded-xl border p-4 text-right transition cursor-pointer ${
              settings.dataSourceMode === 'simulator'
                ? 'border-[#F47A44] bg-[#F47A44]/5'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
            }`}
          >
            <FlaskConical
              className={`h-5 w-5 shrink-0 ${
                settings.dataSourceMode === 'simulator' ? 'text-[#F47A44]' : 'text-slate-500'
              }`}
            />
            <div>
              <div className="text-sm font-bold text-slate-900">الوضع التجريبي (Test Simulator)</div>
              <div className="text-xs text-slate-500 mt-0.5">
                كتالوج محلي متكامل لاختبار الحالات الأربع ومنع التكرار
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({...settings, dataSourceMode: 'json_url'})}
            className={`flex min-h-[68px] items-center gap-3 rounded-xl border p-4 text-right transition cursor-pointer ${
              settings.dataSourceMode === 'json_url'
                ? 'border-[#0F4C6E] bg-[#0F4C6E]/5'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
            }`}
          >
            <Globe
              className={`h-5 w-5 shrink-0 ${
                settings.dataSourceMode === 'json_url' ? 'text-[#0F4C6E]' : 'text-slate-500'
              }`}
            />
            <div>
              <div className="text-sm font-bold text-slate-900">رابط ملف JSON خارجي</div>
              <div className="text-xs text-slate-500 mt-0.5">
                جلب المنتجات مباشرة من رابط Raw JSON (مثل GitHub)
              </div>
            </div>
          </button>
        </div>

        {settings.dataSourceMode === 'json_url' && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label htmlFor="json-url-input" className="block text-xs font-bold text-slate-800">
              رابط ملف JSON الخارجي (GitHub Raw أو API)
            </label>
            <input
              id="json-url-input"
              type="url"
              dir="ltr"
              value={settings.externalJsonUrl}
              onChange={(e) => onUpdateSettings({...settings, externalJsonUrl: e.target.value})}
              placeholder="https://raw.githubusercontent.com/username/repo/main/products.json"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C6E] focus:outline-none"
            />
            <p className="text-xs text-slate-500 leading-relaxed">
              يدعم صيغة مصفوفة منتجات أو كائن يحتوي على{' '}
              <code className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px]">products</code>{' '}
              بحقول: id, url, name, storeName, categoryName, price, previousPrice, description, images, addedAt.
            </p>
          </div>
        )}

        {/* Test Simulator Interactive Sandbox */}
        <div className="space-y-4 border-t border-slate-100 pt-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">مختبر الوضع التجريبي</h3>
              <p className="text-xs text-slate-500">
                أضف منتجاً جديداً للمحاكي لاختبار الترتيب حسب الأحدث ومنع التكرار الذكي.
              </p>
            </div>
            {simulatorExtrasCount > 0 && (
              <button
                type="button"
                onClick={onResetSimulatorExtras}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة ضبط المضافات ({simulatorExtrasCount})</span>
              </button>
            )}
          </div>

          <form onSubmit={handleAddSimulatedProduct} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              value={simName}
              onChange={(e) => setSimName(e.target.value)}
              placeholder="اسم المنتج الجديد"
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0F4C6E] focus:bg-white focus:outline-none lg:col-span-2"
            />
            <input
              type="text"
              value={simStore}
              onChange={(e) => setSimStore(e.target.value)}
              placeholder="اسم المتجر"
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={simCategory}
              onChange={(e) => setSimCategory(e.target.value)}
              placeholder="اسم القسم"
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="number"
                value={simPrice}
                onChange={(e) => setSimPrice(e.target.value)}
                placeholder="السعر"
                className="min-h-[44px] w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold tabular-nums text-slate-900 focus:border-[#0F4C6E] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#009688] px-3 py-2 text-xs font-bold text-white hover:bg-[#007d71] cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة للمحاكاة</span>
              </button>
            </div>
          </form>

          {/* Dynamic Quick Test using user's first saved store/category if available */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">اختبار سريع للحالات الأربع:</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  onRunPresetCase(
                    savedStores[0]?.name || '',
                    savedCategories[0]?.name || '',
                    3
                  )
                }
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right text-xs font-medium text-slate-800 hover:border-[#0F4C6E] hover:bg-slate-100 cursor-pointer"
              >
                <strong className="text-[#0F4C6E]">الحالة 1:</strong>{' '}
                {savedStores[0]?.name && savedCategories[0]?.name
                  ? `${savedStores[0].name} + ${savedCategories[0].name} (3)`
                  : 'استخدام أول متجر وقسم مضافين (3)'}
              </button>
              <button
                type="button"
                onClick={() => onRunPresetCase('', savedCategories[0]?.name || '', 3)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right text-xs font-medium text-slate-800 hover:border-[#0F4C6E] hover:bg-slate-100 cursor-pointer"
              >
                <strong className="text-[#009688]">الحالة 2:</strong> متجر فارغ +{' '}
                {savedCategories[0]?.name || 'القسم المحدد'} (3)
              </button>
              <button
                type="button"
                onClick={() => onRunPresetCase(savedStores[0]?.name || '', '', 3)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right text-xs font-medium text-slate-800 hover:border-[#0F4C6E] hover:bg-slate-100 cursor-pointer"
              >
                <strong className="text-[#F47A44]">الحالة 3:</strong>{' '}
                {savedStores[0]?.name || 'المتجر المحدد'} + قسم فارغ (3)
              </button>
              <button
                type="button"
                onClick={() => onRunPresetCase('', '', 3)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right text-xs font-medium text-slate-800 hover:border-[#0F4C6E] hover:bg-slate-100 cursor-pointer"
              >
                <strong className="text-slate-900">الحالة 4:</strong> متجر فارغ + قسم فارغ + أحدث المنتجات العامة (3)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Android & PWA Readiness Info */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Smartphone className="h-5 w-5 text-[#0F4C6E] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#0F4C6E]">التثبيت وتوافق أندرويد (Capacitor)</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                التطبيق مهيأ للعمل كتطبيق ويب تقدمي (PWA) بدون إنترنت ومجهز بملف{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5">capacitor.config.json</code>{' '}
                وأيقونة{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5">assets/icon.png</code>{' '}
                لتوليد تطبيق أندرويد مستقل (APK).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <a
              href="/icon.png"
              download="alghaith-icon.png"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>حفظ الشعار</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
