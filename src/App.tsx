import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type {
  ActiveRoute,
  CategoryItem,
  DesignAsset,
} from './types';
import { BUILTIN_CATEGORIES } from './data/categories';
import { PRESET_ASSETS } from './data/presets';
import {
  getSyncStatus,
  loadVaultState,
  mergeVaults,
  normalizeVault,
  readFileAsText,
  saveVaultState,
  type PersistedVault,
  type StorageSyncStatus,
} from './utils/storage';
import { buildCopyPayloadByGlobalMode } from './utils/aiPrompt';
import { TopNavbar } from './components/TopNavbar';
import { AssetIndexGrid } from './components/AssetIndexGrid';
import { AssetDetailStudio } from './components/AssetDetailStudio';
import { CommandSearchModal } from './components/CommandSearchModal';
import { UploadAssetModal } from './components/UploadAssetModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { AiWorkflowGuide } from './components/AiWorkflowGuide';

export function App() {
  const [vault, setVault] = useState<PersistedVault>({
    customAssets: [],
    customCategories: [],
    favorites: [],
    hiddenPresetIds: [],
  });
  const [syncStatus, setSyncStatus] = useState<StorageSyncStatus>('local');
  const [hydrated, setHydrated] = useState(false);

  const [activeRoute, setActiveRoute] = useState<ActiveRoute>({
    type: 'index',
    categoryFilter: 'all',
  });
  const [previousRoute, setPreviousRoute] = useState<ActiveRoute>({
    type: 'index',
    categoryFilter: 'all',
  });

  const [searchOpen, setSearchOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<DesignAsset | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showNotification = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    loadVaultState().then(({ data, syncStatus: status }) => {
      setVault(data);
      setSyncStatus(status);
      setHydrated(true);
    });
  }, []);

  const persistVault = useCallback(
    async (next: PersistedVault, successMsg?: string) => {
      setVault(next);
      const currentStatus = getSyncStatus();
      if (currentStatus === 'cloud-rw') {
        showNotification('☁️ 正在同步至 GitHub 云端仓库...');
      }
      const { ok, syncedToCloud } = await saveVaultState(next);
      setSyncStatus(getSyncStatus());
      if (successMsg) {
        if (syncedToCloud) {
          showNotification(`✅ ${successMsg}（已永久同步至云端）`);
        } else if (currentStatus === 'cloud-rw' && !ok) {
          showNotification(`⚠️ 已存本机，但云端写入失败，请点右上角 ☁️ 检查 Token 权限`);
        } else {
          showNotification(`${successMsg}（已存本机浏览器，点右上角 ☁️ 填密钥可同步上云）`);
        }
      }
    },
    [showNotification]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allCategories: CategoryItem[] = useMemo(() => {
    return [...BUILTIN_CATEGORIES, ...vault.customCategories];
  }, [vault.customCategories]);

  const allAssets: DesignAsset[] = useMemo(() => {
    const customIds = new Set(vault.customAssets.map((a) => a.id));
    const visiblePresets = PRESET_ASSETS.filter(
      (p) => !vault.hiddenPresetIds.includes(p.id) && !customIds.has(p.id)
    );
    return [...vault.customAssets, ...visiblePresets];
  }, [vault.customAssets, vault.hiddenPresetIds]);

  const favoritesCount = useMemo(
    () => allAssets.filter((a) => vault.favorites.includes(a.id)).length,
    [allAssets, vault.favorites]
  );

  const navigateTo = (route: ActiveRoute) => {
    if (route.type === 'asset' && activeRoute.type !== 'asset') {
      setPreviousRoute(activeRoute);
    }
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = (assetId: string) => {
    const exists = vault.favorites.includes(assetId);
    const nextFavs = exists
      ? vault.favorites.filter((id) => id !== assetId)
      : [...vault.favorites, assetId];
    persistVault(
      { ...vault, favorites: nextFavs },
      exists ? '已移出收藏夹' : '已加入灵感收藏夹'
    );
  };

  const handleSaveAsset = (saved: DesignAsset) => {
    const existsIdx = vault.customAssets.findIndex((a) => a.id === saved.id);
    let nextCustom: DesignAsset[];
    if (existsIdx >= 0) {
      nextCustom = vault.customAssets.map((a, i) => (i === existsIdx ? saved : a));
    } else {
      nextCustom = [saved, ...vault.customAssets];
    }
    const nextDeleted = (vault.deletedCustomIds || []).filter((id) => id !== saved.id);
    persistVault(
      { ...vault, customAssets: nextCustom, deletedCustomIds: nextDeleted },
      `已保存：${saved.title}`
    );
    setEditingAsset(null);
  };

  const handleDeleteAsset = (target: DesignAsset) => {
    if (!window.confirm(`确定要从素材库中删除「${target.title}」吗？`)) return;
    const isPreset = PRESET_ASSETS.some((p) => p.id === target.id);
    const nextCustom = vault.customAssets.filter((a) => a.id !== target.id);
    const nextHidden =
      isPreset && !vault.hiddenPresetIds.includes(target.id)
        ? [...vault.hiddenPresetIds, target.id]
        : vault.hiddenPresetIds;
    const prevDeleted = vault.deletedCustomIds || [];
    const nextDeleted =
      !isPreset && !prevDeleted.includes(target.id)
        ? [...prevDeleted, target.id]
        : prevDeleted;

    persistVault(
      {
        ...vault,
        customAssets: nextCustom,
        hiddenPresetIds: nextHidden,
        deletedCustomIds: nextDeleted,
      },
      `已删除素材：${target.title}`
    );
    if (activeRoute.type === 'asset' && activeRoute.assetId === target.id) {
      setActiveRoute(previousRoute);
    }
  };

  const handleDeleteCustomCategory = (catId: string) => {
    if (!window.confirm('确定删除该自定义分类吗？（该分类下的素材不会丢失）')) return;
    persistVault(
      {
        ...vault,
        customCategories: vault.customCategories.filter((c) => c.id !== catId),
      },
      '已删除自定义分类'
    );
  };

  const handleImportBackup = async (file: File) => {
    try {
      const raw = await readFileAsText(file);
      const imported = normalizeVault(JSON.parse(raw));
      const merged = mergeVaults(imported, vault);
      persistVault(merged, `成功导入备份（当前共 ${merged.customAssets.length} 项个人素材）`);
    } catch {
      showNotification('导入失败：JSON 备份格式无效');
    }
  };

  const handleQuickCopyFromSearch = (asset: DesignAsset) => {
    const catName =
      allCategories.find((c) => c.id === asset.categoryId)?.name || '设计素材';
    const { text, toastLabel } = buildCopyPayloadByGlobalMode(asset, catName, 'ai-full');
    navigator.clipboard.writeText(text);
    showNotification(`${toastLabel}：${asset.title}`);
  };

  const renderMainView = () => {
    if (!hydrated) {
      return (
        <div className="flex h-96 items-center justify-center text-sm text-[#777]">
          正在同步设计素材库...
        </div>
      );
    }

    if (activeRoute.type === 'ai-guide') {
      return <AiWorkflowGuide onNotify={showNotification} />;
    }

    if (activeRoute.type === 'asset') {
      const target = allAssets.find((a) => a.id === activeRoute.assetId);
      if (target) {
        const cat = allCategories.find((c) => c.id === target.categoryId);
        return (
          <AssetDetailStudio
            asset={target}
            category={cat}
            isFavorite={vault.favorites.includes(target.id)}
            onBack={() => setActiveRoute(previousRoute)}
            onToggleFavorite={handleToggleFavorite}
            onEdit={(a) => {
              setEditingAsset(a);
              setUploadOpen(true);
            }}
            onDelete={handleDeleteAsset}
            onNotify={showNotification}
          />
        );
      }
    }

    if (activeRoute.type === 'favorites') {
      const favAssets = allAssets.filter((a) => vault.favorites.includes(a.id));
      return (
        <AssetIndexGrid
          title="灵感收藏夹"
          enTitle="SAVED COLLECTION"
          description="标星收藏的高频动效组件、页面模版与设计规范。"
          assets={favAssets}
          categories={allCategories}
          favorites={vault.favorites}
          globalCopyMode="ai-full"
          showCategoryPills={false}
          onToggleFavorite={handleToggleFavorite}
          onSelectAsset={(id) => navigateTo({ type: 'asset', assetId: id })}
          onOpenUpload={() => {
            setEditingAsset(null);
            setUploadOpen(true);
          }}
          onNotify={showNotification}
        />
      );
    }

    return (
      <AssetIndexGrid
        isMainIndex
        title="个人设计素材与 AI 动效代码总索引"
        enTitle="MOTION & DESIGN GALLERY"
        assets={allAssets}
        categories={allCategories}
        favorites={vault.favorites}
        globalCopyMode="ai-full"
        showCategoryPills
        onToggleFavorite={handleToggleFavorite}
        onSelectAsset={(id) => navigateTo({ type: 'asset', assetId: id })}
        onOpenUpload={() => {
          setEditingAsset(null);
          setUploadOpen(true);
        }}
        onDeleteCustomCategory={handleDeleteCustomCategory}
        onNotify={showNotification}
      />
    );
  };

  return (
    <div className="min-h-screen bg-[#121212] text-[#f5f5f5]">
      <TopNavbar
        activeRoute={activeRoute}
        onNavigate={navigateTo}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenUpload={() => {
          setEditingAsset(null);
          setUploadOpen(true);
        }}
        onOpenCloudSync={() => setCloudModalOpen(true)}
        syncStatus={syncStatus}
        favoritesCount={favoritesCount}
      />

      <main className="mx-auto max-w-[1680px] px-4 pt-6 sm:px-8">
        {renderMainView()}
      </main>

      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        assets={allAssets}
        categories={allCategories}
        onSelectAsset={(id) => navigateTo({ type: 'asset', assetId: id })}
        onQuickCopyAi={handleQuickCopyFromSearch}
      />

      <UploadAssetModal
        open={uploadOpen}
        editingAsset={editingAsset}
        categories={allCategories}
        syncStatus={syncStatus}
        onOpenCloudSync={() => {
          setUploadOpen(false);
          setCloudModalOpen(true);
        }}
        onClose={() => {
          setUploadOpen(false);
          setEditingAsset(null);
        }}
        onSave={handleSaveAsset}
        onNotify={showNotification}
      />

      <CloudSyncModal
        open={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        currentVault={vault}
        syncStatus={syncStatus}
        onVaultSynced={(merged) => {
          setVault(merged);
          setSyncStatus(getSyncStatus());
        }}
        onImportBackup={handleImportBackup}
        onNotify={showNotification}
      />

      {toast && (
        <div className="ms-tactile-pill fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full px-5 py-3 text-xs font-semibold text-[#f5f5f5] shadow-[0_16px_48px_rgba(0,0,0,0.8)] backdrop-blur-xl">
          <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
