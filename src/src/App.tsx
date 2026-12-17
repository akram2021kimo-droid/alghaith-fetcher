import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Database,
  History,
  Search,
  Settings,
  ShoppingBag,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {FetchPanel} from './components/FetchPanel';
import {HistoryView} from './components/HistoryView';
import {OfflineDownloadsView} from './components/OfflineDownloadsView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SallaPrepSection} from './components/SallaPrepSection';
import {SettingsAndSourceView} from './components/SettingsAndSourceView';
import {useOnlineStatus} from './hooks/usePWA';
import {executeSmartFetch} from './services/fetchService';
import {
  addSimulatorExtra,
  clearAllDownloadedFiles,
  clearAllDownloadedProducts,
  clearAllHistory,
  clearHistoryByFilter,
  clearSallaQueue,
  deleteUserCategory,
  deleteUserStore,
  getDownloadedFiles,
  getDownloadedProducts,
  getFetchHistory,
  getSallaQueue,
  getSimulatorExtras,
  getStoredSettings,
  getUserCategories,
  getUserStores,
  removeDownloadedFile,
  removeDownloadedProduct,
  removeSallaItem,
  resetSimulatorExtras,
  saveDownloadedFiles,
  saveSallaItem,
  saveStoredSettings,
  saveUserCategory,
  saveUserStore,
} from './storage/db';
import type {
  AppSettings,
  AppTab,
  DownloadedFileRecord,
  FetchParams,
  FetchSummary,
  HistoryEntry,
  Product,
  SallaItem,
  UserDefinedItem,
} from './types';

interface ToastState {
  message: string;
  tone: 'success' | 'info' | 'warning';
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<AppTab>('fetch');
  const [settings, setSettings] = useState<AppSettings>(() => getStoredSettings());
  const [fetchParams, setFetchParams] = useState<FetchParams>({
    storeName: '',
    categoryName: '',
    quantity: 3,
  });

  const [isFetching, setIsFetching] = useState(false);
  const [summary, setSummary] = useState<FetchSummary | null>(null);

  const [downloadedProducts, setDownloadedProducts] = useState<Product[]>([]);
  const [downloadedFiles, setDownloadedFiles] = useState<DownloadedFileRecord[]>([]);
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([]);
  const [sallaQueue, setSallaQueue] = useState<SallaItem[]>([]);
  const [savedStores, setSavedStores] = useState<UserDefinedItem[]>([]);
  const [savedCategories, setSavedCategories] = useState<UserDefinedItem[]>([]);
  const [simulatorExtrasCount, setSimulatorExtrasCount] = useState<number>(
    () => getSimulatorExtras().length
  );
  const [cacheVersion, setCacheVersion] = useState<number>(0);

  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback(
    (message: string, tone: 'success' | 'info' | 'warning' = 'info') => {
      setToast({message, tone});
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshLocalStores = useCallback(async () => {
    const [products, files, history, salla, stores, categories] = await Promise.all([
      getDownloadedProducts(),
      getDownloadedFiles(),
      getFetchHistory(),
      getSallaQueue(),
      getUserStores(),
      getUserCategories(),
    ]);
    setDownloadedProducts(products);
    setDownloadedFiles(files);
    setHistoryEntries(history);
    setSallaQueue(salla);
    setSavedStores(stores);
    setSavedCategories(categories);
  }, []);

  useEffect(() => {
    void refreshLocalStores();
  }, [refreshLocalStores]);

  const sallaProductIds = useMemo(
    () => new Set(sallaQueue.map((item) => item.sourceProductId)),
    [sallaQueue]
  );

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    saveStoredSettings(next);
  };

  // User-managed Stores CRUD
  const handleAddStore = async (name: string) => {
    const item: UserDefinedItem = {
      id: `store-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      createdAt: new Date().toISOString(),
    };
    await saveUserStore(item);
    setSavedStores((prev) => [item, ...prev]);
    notify(`تمت إضافة المتجر "${name}"`, 'success');
  };

  const handleEditStore = async (updated: UserDefinedItem) => {
    await saveUserStore(updated);
    setSavedStores((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    notify(`تم تحديث اسم المتجر إلى "${updated.name}"`, 'success');
  };

  const handleDeleteStore = async (id: string) => {
    await deleteUserStore(id);
    setSavedStores((prev) => prev.filter((s) => s.id !== id));
    notify('تم حذف اسم المتجر', 'info');
  };

  // User-managed Categories CRUD
  const handleAddCategory = async (name: string) => {
    const item: UserDefinedItem = {
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      createdAt: new Date().toISOString(),
    };
    await saveUserCategory(item);
    setSavedCategories((prev) => [item, ...prev]);
    notify(`تمت إضافة القسم "${name}"`, 'success');
  };

  const handleEditCategory = async (updated: UserDefinedItem) => {
    await saveUserCategory(updated);
    setSavedCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    notify(`تم تحديث اسم القسم إلى "${updated.name}"`, 'success');
  };

  const handleDeleteCategory = async (id: string) => {
    await deleteUserCategory(id);
    setSavedCategories((prev) => prev.filter((c) => c.id !== id));
    notify('تم حذف القسم', 'info');
  };

  // Record downloaded files/images for "ما تم تنزيله"
  const handleFilesDownloaded = async (records: DownloadedFileRecord[]) => {
    if (records.length === 0) return;
    await saveDownloadedFiles(records);
    setDownloadedFiles((prev) => [...records, ...prev]);
    setCacheVersion((v) => v + 1);
  };

  const handleRemoveFileRecord = async (id: string) => {
    await removeDownloadedFile(id);
    setDownloadedFiles((prev) => prev.filter((f) => f.id !== id));
    setCacheVersion((v) => v + 1);
    notify('تم حذف الملف والنسخة المخزنة مؤقتاً من سجل ما تم تنزيله', 'info');
  };

  const handleClearAllFiles = async () => {
    await clearAllDownloadedFiles();
    setDownloadedFiles([]);
    setCacheVersion((v) => v + 1);
    notify('تم حذف سجل الصور والملفات المنزلة وذاكرة التخزين المؤقت للصور', 'info');
  };

  const handleExecuteFetch = async (overrideParams?: FetchParams) => {
    const targetParams = overrideParams ?? fetchParams;
    setIsFetching(true);
    try {
      const result = await executeSmartFetch(targetParams, settings, isOnline);
      setSummary(result);
      if (result.offlineBlocked) {
        notify('الاتصال غير متوفر حالياً — يمكنك تصفح ما تم تنزيله بدون نت', 'warning');
      } else if (result.errorMessage) {
        notify(result.errorMessage, 'warning');
      } else {
        await refreshLocalStores();
        if (result.addedCount > 0) {
          notify(
            `تم جلب ${result.addedCount} منتج جديد وتجاهل ${result.skippedDuplicateCount} مكرر`,
            'success'
          );
        } else {
          notify(
            `لا توجد منتجات جديدة (${result.skippedDuplicateCount} مكرر متجاهل)`,
            'info'
          );
        }
      }
    } finally {
      setIsFetching(false);
    }
  };

  const handleToggleSalla = async (product: Product) => {
    const existing = sallaQueue.find((item) => item.sourceProductId === product.id);
    if (existing) {
      await removeSallaItem(existing.id);
      setSallaQueue((prev) => prev.filter((item) => item.id !== existing.id));
      notify(`تمت إزالة "${product.name}" من قائمة سلة`, 'info');
      return;
    }

    const newItem: SallaItem = {
      id: `salla-${product.id}`,
      sourceProductId: product.id,
      name: product.name,
      price: String(product.price),
      previousPrice:
        product.previousPrice !== undefined && product.previousPrice !== null
          ? String(product.previousPrice)
          : '',
      description: product.description,
      categoryName: product.categoryName,
      storeName: product.storeName,
      images: product.images.map((img) => product.cachedImages?.[img] || img),
      selectedAt: new Date().toISOString(),
    };

    await saveSallaItem(newItem);
    setSallaQueue((prev) => [newItem, ...prev]);
    notify(`تم تحديد "${product.name}" للإضافة إلى متجر سلة`, 'success');
  };

  const handleUpdateSallaItem = async (updated: SallaItem) => {
    setSallaQueue((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    await saveSallaItem(updated);
  };

  const handleRemoveSallaItem = async (id: string) => {
    await removeSallaItem(id);
    setSallaQueue((prev) => prev.filter((item) => item.id !== id));
    notify('تمت إزالة المنتج من قائمة التجهيز لسلة', 'info');
  };

  const handleClearSallaQueue = async () => {
    await clearSallaQueue();
    setSallaQueue([]);
    notify('تم إفراغ قائمة التجهيز لمتجر سلة', 'info');
  };

  const handleRemoveLocalProduct = async (id: string) => {
    await removeDownloadedProduct(id);
    setDownloadedProducts((prev) => prev.filter((p) => p.id !== id));
    notify('تم حذف المنتج من المحفوظات المحلية', 'info');
  };

  const handleClearAllDownloads = async () => {
    await clearAllDownloadedProducts();
    setDownloadedProducts([]);
    notify('تم حذف جميع المنتجات المنزلة محلياً', 'info');
  };

  const handleClearAllHistory = async () => {
    await clearAllHistory();
    setHistoryEntries([]);
    notify('تم مسح سجل الجلب بالكامل', 'info');
  };

  const handleClearHistoryByFilter = async (storeName: string, categoryName: string) => {
    const removedCount = await clearHistoryByFilter(storeName, categoryName);
    const updated = await getFetchHistory();
    setHistoryEntries(updated);
    notify(`تم مسح ${removedCount} قيد من السجل المحدد`, 'info');
  };

  const handleInjectSimulatorProduct = (product: Product) => {
    const next = addSimulatorExtra(product);
    setSimulatorExtrasCount(next.length);
  };

  const handleResetSimulatorExtras = () => {
    resetSimulatorExtras();
    setSimulatorExtrasCount(0);
    notify('تمت إعادة ضبط المنتجات التجريبية المضافة', 'info');
  };

  const handleRunPresetCase = async (
    storeName: string,
    categoryName: string,
    quantity: number
  ) => {
    const preset: FetchParams = {storeName, categoryName, quantity};
    setFetchParams(preset);
    setActiveTab('fetch');
    await handleExecuteFetch(preset);
  };

  const uniqueHistoryCount = useMemo(
    () => new Set(historyEntries.map((e) => e.productId)).size,
    [historyEntries]
  );

  const totalDownloadedItemsCount = downloadedProducts.length + downloadedFiles.length;

  const navItems: {id: AppTab; label: string; shortLabel: string; count?: number}[] = [
    {id: 'fetch', label: 'الجلب', shortLabel: 'الجلب'},
    {
      id: 'downloads',
      label: 'ما تم تنزيله',
      shortLabel: 'ما تم تنزيله',
      count: totalDownloadedItemsCount,
    },
    {
      id: 'salla',
      label: 'التجهيز لمتجر سلة',
      shortLabel: 'سلة',
      count: sallaQueue.length,
    },
    {id: 'history', label: 'السجل', shortLabel: 'السجل', count: uniqueHistoryCount},
    {id: 'settings', label: 'الإعدادات', shortLabel: 'الإعدادات'},
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FB] text-slate-900 pb-20 md:pb-10">
      {/* Top Bar */}
      <header className="md:sticky md:top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Zone 1: Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('fetch')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="/icon.png"
              alt="الغيث"
              className="h-10 w-10 rounded-xl object-contain bg-white"
            />
            <span className="font-display-brand text-xl font-bold text-[#0F4C6E]">الغيث</span>
          </button>

          {/* Zone 2: Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-[#0F4C6E]' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>
                    {item.label}
                    {typeof item.count === 'number' && item.count > 0 ? ` (${item.count})` : ''}
                  </span>
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-[#F47A44]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Real Live Connectivity Status + Install */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                isOnline ? 'text-[#009688]' : 'text-amber-700'
              }`}
              role="status"
              aria-live="polite"
            >
              {isOnline ? (
                <>
                  <Wifi className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">متصل بالإنترنت</span>
                  <span className="sm:hidden">متصل</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">
                    وضع عدم الاتصال - عرض البيانات المحفوظة
                  </span>
                  <span className="sm:hidden">بدون نت</span>
                </>
              )}
            </div>
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
        {activeTab === 'fetch' && (
          <FetchPanel
            params={fetchParams}
            onChangeParams={setFetchParams}
            onExecuteFetch={() => void handleExecuteFetch()}
            isFetching={isFetching}
            isOnline={isOnline}
            summary={summary}
            downloadedCount={totalDownloadedItemsCount}
            historyCount={uniqueHistoryCount}
            sallaCount={sallaQueue.length}
            imageQuality={settings.imageQuality}
            cacheVersion={cacheVersion}
            savedStores={savedStores}
            savedCategories={savedCategories}
            sallaProductIds={sallaProductIds}
            onToggleSalla={(p) => void handleToggleSalla(p)}
            onFilesDownloaded={(records) => void handleFilesDownloaded(records)}
            onNotify={notify}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'downloads' && (
          <OfflineDownloadsView
            products={downloadedProducts}
            downloadedFiles={downloadedFiles}
            imageQuality={settings.imageQuality}
            cacheVersion={cacheVersion}
            sallaProductIds={sallaProductIds}
            onToggleSalla={(p) => void handleToggleSalla(p)}
            onFilesDownloaded={(records) => void handleFilesDownloaded(records)}
            onRemoveProduct={(id) => void handleRemoveLocalProduct(id)}
            onClearAllProducts={() => void handleClearAllDownloads()}
            onRemoveFileRecord={(id) => void handleRemoveFileRecord(id)}
            onClearAllFiles={() => void handleClearAllFiles()}
            onNotify={notify}
            onGoToFetch={() => setActiveTab('fetch')}
          />
        )}

        {activeTab === 'salla' && (
          <SallaPrepSection
            items={sallaQueue}
            onUpdateItem={(item) => void handleUpdateSallaItem(item)}
            onRemoveItem={(id) => void handleRemoveSallaItem(id)}
            onClearAll={() => void handleClearSallaQueue()}
            onFilesDownloaded={(records) => void handleFilesDownloaded(records)}
            onNotify={notify}
            onBrowseDownloads={() => setActiveTab('downloads')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            entries={historyEntries}
            onClearAll={() => void handleClearAllHistory()}
            onClearByFilter={(s, c) => void handleClearHistoryByFilter(s, c)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsAndSourceView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            savedStores={savedStores}
            savedCategories={savedCategories}
            onAddStore={(name) => void handleAddStore(name)}
            onEditStore={(item) => void handleEditStore(item)}
            onDeleteStore={(id) => void handleDeleteStore(id)}
            onAddCategory={(name) => void handleAddCategory(name)}
            onEditCategory={(item) => void handleEditCategory(item)}
            onDeleteCategory={(id) => void handleDeleteCategory(id)}
            onInjectSimulatorProduct={handleInjectSimulatorProduct}
            onResetSimulatorExtras={handleResetSimulatorExtras}
            onRunPresetCase={(s, c, q) => void handleRunPresetCase(s, c, q)}
            simulatorExtrasCount={simulatorExtrasCount}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="التنقل السفلي"
        className="fixed bottom-0 inset-x-0 z-40 grid h-16 grid-cols-5 items-center border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('fetch')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
            activeTab === 'fetch' ? 'text-[#F47A44]' : 'text-slate-500'
          }`}
        >
          <Search className="h-5 w-5" />
          <span>الجلب</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('downloads')}
          className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
            activeTab === 'downloads' ? 'text-[#0F4C6E]' : 'text-slate-500'
          }`}
        >
          <Database className="h-5 w-5" />
          <span>ما تم تنزيله</span>
          {totalDownloadedItemsCount > 0 && (
            <span className="absolute top-1 right-2 text-[10px] font-bold text-[#0F4C6E] tabular-nums">
              {totalDownloadedItemsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('salla')}
          className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
            activeTab === 'salla' ? 'text-[#009688]' : 'text-slate-500'
          }`}
        >
          <ShoppingBag className="h-5 w-5" />
          <span>سلة</span>
          {sallaQueue.length > 0 && (
            <span className="absolute top-1 right-3 text-[10px] font-bold text-[#009688] tabular-nums">
              {sallaQueue.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
            activeTab === 'history' ? 'text-[#0F4C6E]' : 'text-slate-500'
          }`}
        >
          <History className="h-5 w-5" />
          <span>السجل</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
            activeTab === 'settings' ? 'text-[#0F4C6E]' : 'text-slate-500'
          }`}
        >
          <Settings className="h-5 w-5" />
          <span>الإعدادات</span>
        </button>
      </nav>

      {/* Non-intrusive Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 left-4 right-4 md:left-6 md:right-auto z-50 md:max-w-sm rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg transition-transform ${
            toast.tone === 'success'
              ? 'bg-[#009688]'
              : toast.tone === 'warning'
                ? 'bg-[#F47A44]'
                : 'bg-[#0F4C6E]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
