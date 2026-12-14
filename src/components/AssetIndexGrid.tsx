import React, { useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Code2,
  Heart,
  Check,
  ArrowUpRight,
  Plus,
  Layers,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import type { CategoryItem, DesignAsset, GlobalCopyMode } from '../types';
import { AssetPreviewStage } from './AssetPreviewStage';
import { CategoryIcon } from './CategoryIcon';
import { buildCopyPayloadByGlobalMode, getPrimaryCodeVariant } from '../utils/aiPrompt';

interface AssetIndexGridProps {
  isMainIndex?: boolean;
  title: string;
  enTitle: string;
  description?: string;
  assets: DesignAsset[];
  categories: CategoryItem[];
  favorites: string[];
  globalCopyMode: GlobalCopyMode;
  showCategoryPills?: boolean;
  groupByCategory?: boolean;
  onToggleFavorite: (assetId: string) => void;
  onSelectAsset: (assetId: string) => void;
  onOpenUpload: () => void;
  onDeleteCustomCategory?: (categoryId: string) => void;
  onNotify: (msg: string) => void;
}

export function AssetIndexGrid({
  isMainIndex = false,
  title,
  enTitle,
  description,
  assets,
  categories,
  favorites,
  globalCopyMode,
  showCategoryPills = true,
  groupByCategory: defaultGrouped = false,
  onToggleFavorite,
  onSelectAsset,
  onOpenUpload,
  onDeleteCustomCategory,
  onNotify,
}: AssetIndexGridProps) {
  const [sourceScope, setSourceScope] = useState<'all' | 'mine'>('all');
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>('all');
  const [groupedMode, setGroupedMode] = useState<boolean>(defaultGrouped);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const catScrollRef = useRef<HTMLDivElement>(null);

  const catMap = useMemo(() => {
    const m = new Map<string, CategoryItem>();
    categories.forEach((c) => m.set(c.id, c));
    return m;
  }, [categories]);

  const myUploadsCount = useMemo(() => assets.filter((a) => a.isCustom).length, [assets]);

  const scopedAssets = useMemo(() => {
    if (sourceScope === 'mine') return assets.filter((a) => a.isCustom);
    return assets;
  }, [assets, sourceScope]);

  const visibleAssets = useMemo(() => {
    if (selectedCatFilter === 'all') return scopedAssets;
    return scopedAssets.filter((a) => a.categoryId === selectedCatFilter);
  }, [scopedAssets, selectedCatFilter]);

  const scrollCategoryTrack = (dir: 'left' | 'right') => {
    if (!catScrollRef.current) return;
    catScrollRef.current.scrollBy({
      left: dir === 'left' ? -280 : 280,
      behavior: 'smooth',
    });
  };

  const handleCopyAi = (e: React.MouseEvent, asset: DesignAsset) => {
    e.stopPropagation();
    const catName = catMap.get(asset.categoryId)?.name || '设计素材';
    const modeToUse: GlobalCopyMode = globalCopyMode === 'raw-code' ? 'ai-full' : globalCopyMode;
    const { text, toastLabel } = buildCopyPayloadByGlobalMode(asset, catName, modeToUse);
    navigator.clipboard.writeText(text);
    setCopiedKey(asset.id + '-ai');
    setTimeout(() => setCopiedKey(null), 1800);
    onNotify(`${toastLabel}：${asset.title}`);
  };

  const handleCopyRawCode = (e: React.MouseEvent, asset: DesignAsset) => {
    e.stopPropagation();
    const variant = getPrimaryCodeVariant(asset);
    navigator.clipboard.writeText(variant.code.trim());
    setCopiedKey(asset.id + '-code');
    setTimeout(() => setCopiedKey(null), 1800);
    onNotify(`已复制纯代码 (${variant.label})：${asset.title}`);
  };

  const renderCard = (asset: DesignAsset) => {
    const cat = catMap.get(asset.categoryId);
    const isFav = favorites.includes(asset.id);
    const aiCopied = copiedKey === asset.id + '-ai';
    const codeCopied = copiedKey === asset.id + '-code';

    return (
      <article
        key={asset.id}
        className="group flex flex-col rounded-[22px] border border-[#232323] bg-[#171717] p-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-[#3a3a3a] hover:bg-[#1a1a1a]"
      >
        {/* 3:2 Live Proportional Stage */}
        <div
          className="relative w-full shrink-0 overflow-hidden rounded-2xl border border-[#262626] bg-[#111111]"
          style={{ aspectRatio: '1.5' }}
        >
          <div className="absolute inset-0">
            <AssetPreviewStage asset={asset} compact stageBg="grid" />
          </div>

          {/* Hover-Only Floating Action Pills */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-end gap-1.5 bg-gradient-to-b from-black/55 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(asset.id);
              }}
              title={isFav ? '取消收藏' : '加入收藏夹'}
              className={`pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
                isFav
                  ? 'border-white/40 bg-white text-[#0f0f0f]'
                  : 'border-white/20 bg-[#141414]/85 text-white/80 hover:bg-white hover:text-[#0f0f0f]'
              }`}
            >
              <Heart size={13} fill={isFav ? 'currentColor' : 'none'} />
            </button>
            <button
              onClick={() => onSelectAsset(asset.id)}
              title="打开详情与参数工作台"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#141414]/85 text-white/90 backdrop-blur-md transition hover:bg-[#f5f5f5] hover:text-[#0f0f0f]"
            >
              <ArrowUpRight size={14} />
            </button>
          </div>
        </div>

        {/* Clean Minimal Card Metadata & Copy Actions */}
        <div
          onClick={() => onSelectAsset(asset.id)}
          className="flex flex-1 cursor-pointer flex-col justify-between px-2 pt-3.5 pb-1.5"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8e8e8e]">
                <CategoryIcon name={cat?.iconName || 'Layers'} size={12} className="text-[#a3a3a3]" />
                <span>{cat?.name || '未分类'}</span>
              </span>
              <div className="flex items-center gap-1.5">
                {asset.isCustom && (
                  <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    我的上传
                  </span>
                )}
                <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#888]">
                  {asset.codeVariants[0]?.language || asset.previewMode}
                </span>
              </div>
            </div>

            <h3 className="mt-1.5 line-clamp-1 text-[15px] font-bold tracking-tight text-[#f5f5f5] group-hover:text-white">
              {asset.title}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#888888]">
              {asset.subtitle}
            </p>
          </div>

          {/* One-Click Copy Row */}
          <div className="mt-3.5 flex items-center gap-2 pt-1">
            <button
              onClick={(e) => handleCopyAi(e, asset)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${
                aiCopied
                  ? 'bg-emerald-400 text-[#09090b]'
                  : 'bg-[#f5f5f5] text-[#09090b] hover:bg-white'
              }`}
            >
              {aiCopied ? <Check size={13} strokeWidth={2.5} /> : <Sparkles size={13} />}
              <span>{aiCopied ? '已复制给 AI' : '复制给 AI'}</span>
            </button>

            <button
              onClick={(e) => handleCopyRawCode(e, asset)}
              title="直接复制纯净源代码"
              className={`flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                codeCopied
                  ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                  : 'ms-tactile-pill text-[#d4d4d4] hover:text-white'
              }`}
            >
              {codeCopied ? <Check size={13} /> : <Code2 size={13} />}
              <span>{codeCopied ? '已复制' : '代码'}</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-8 pb-20">
      {/* MotionSites.ai Clean Editorial Hero */}
      {isMainIndex ? (
        <header className="relative isolate flex flex-col items-center pt-8 pb-3 text-center sm:pt-12">
          <div className="mb-3.5 inline-flex items-center rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#d4d4d4]">
              Personal Motion &amp; UI Prompt Vault
            </span>
          </div>

          <h1 className="max-w-4xl text-4xl font-black uppercase leading-[0.95] tracking-[-0.035em] text-[#f5f5f5] sm:text-6xl md:text-[64px]">
            UNLOCK <em className="font-editorial font-normal lowercase italic text-[#d4d4d4]">your</em> AI
            <span className="block sm:mt-1">
              DESIGN <span className="ms-solar-text">SUPERPOWERS</span>
            </span>
          </h1>

          <div className="mt-7 flex items-center justify-center">
            <button
              onClick={onOpenUpload}
              className="ms-chrome-cta flex h-13 items-center justify-center gap-2 rounded-full px-8 text-[15px] font-bold"
            >
              <Plus size={17} strokeWidth={2.5} />
              <span>上传我的设计素材 →</span>
            </button>
          </div>
        </header>
      ) : (
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#262626] bg-[#171717] p-6 sm:p-7 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#9e9e9e]">
              {enTitle}
            </span>
            <h1 className="mt-1.5 text-2xl font-black tracking-tight text-[#f5f5f5] sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mt-2 text-sm leading-relaxed text-[#9e9e9e]">{description}</p>
            )}
          </div>
          <button
            onClick={onOpenUpload}
            className="ms-chrome-cta flex h-11 shrink-0 items-center gap-1.5 rounded-full px-6 text-xs font-bold"
          >
            <Plus size={15} strokeWidth={2.5} />
            <span>上传新素材</span>
          </button>
        </div>
      )}

      {/* Single-Row Dual Capsule Filter Bar */}
      {showCategoryPills && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Left Capsule Track */}
          <div className="inline-flex shrink-0 self-start items-center rounded-full border border-white/10 bg-[#151515] p-1">
            <button
              onClick={() => {
                setSourceScope('all');
                setGroupedMode(false);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                sourceScope === 'all' && !groupedMode
                  ? 'ms-tactile-pill text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              全部 ({assets.length})
            </button>
            <button
              onClick={() => {
                setSourceScope('mine');
                setGroupedMode(false);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                sourceScope === 'mine'
                  ? 'ms-tactile-pill text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              我的上传 ({myUploadsCount})
            </button>
            <button
              onClick={() => {
                setSourceScope('all');
                setGroupedMode((g) => !g);
                if (!groupedMode) setSelectedCatFilter('all');
              }}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                groupedMode ? 'ms-tactile-pill text-white' : 'text-white/65 hover:text-white'
              }`}
            >
              <Layers size={12} />
              <span>分类目录</span>
            </button>
          </div>

          {/* Right Scrollable Category Capsule Track */}
          <div className="relative flex min-w-0 flex-1 items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollCategoryTrack('left')}
              aria-label="向左滚动分类"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#181818] text-white/60 transition hover:border-white/25 hover:text-white sm:flex"
            >
              <ChevronLeft size={15} />
            </button>

            <div
              ref={catScrollRef}
              className="no-scrollbar flex min-w-0 flex-1 items-center overflow-x-auto rounded-full border border-white/10 bg-[#151515] p-1"
            >
              <button
                onClick={() => setSelectedCatFilter('all')}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                  selectedCatFilter === 'all'
                    ? 'ms-tactile-pill text-white'
                    : 'text-white/68 hover:text-white'
                }`}
              >
                全部分类
              </button>

              {categories.map((cat) => {
                const cnt = scopedAssets.filter((a) => a.categoryId === cat.id).length;
                const active = selectedCatFilter === cat.id;
                return (
                  <div key={cat.id} className="group/cat relative inline-flex shrink-0 items-center">
                    <button
                      onClick={() => {
                        setSelectedCatFilter(cat.id);
                        setGroupedMode(false);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                        active
                          ? 'ms-tactile-pill text-white'
                          : 'text-white/68 hover:text-white'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-[10px] opacity-45">{cnt}</span>
                    </button>
                    {cat.isCustom && onDeleteCustomCategory && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCustomCategory(cat.id);
                          if (selectedCatFilter === cat.id) setSelectedCatFilter('all');
                        }}
                        title="删除该自定义分类"
                        className="-ml-2 mr-1 hidden h-5 w-5 items-center justify-center rounded-full bg-[#2a2a2a] text-[10px] text-white/60 hover:bg-red-500/30 hover:text-red-200 group-hover/cat:inline-flex"
                      >
                        <X size={10} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollCategoryTrack('right')}
              aria-label="向右滚动分类"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#181818] text-white/60 transition hover:border-white/25 hover:text-white sm:flex"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {visibleAssets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#303030] bg-[#161616] py-20 text-center">
          <div className="ms-tactile-pill flex h-14 w-14 items-center justify-center rounded-full text-[#f5f5f5]">
            <Plus size={24} />
          </div>
          <h3 className="mt-4 text-base font-bold text-[#f5f5f5]">
            {sourceScope === 'mine' ? '你还没有上传过个人作品' : '该分类暂无作品'}
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[#8e8e8e]">
            支持直接粘贴 HTML / React / CSS / SVG 源码，或上传你平时制作的动效视频、GIF 与设计稿。
          </p>
          <button
            onClick={onOpenUpload}
            className="ms-chrome-cta mt-5 flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold"
          >
            <Plus size={15} />
            <span>立即上传第一个作品</span>
          </button>
        </div>
      ) : groupedMode && showCategoryPills && selectedCatFilter === 'all' ? (
        <div className="space-y-12">
          {categories.map((cat) => {
            const items = visibleAssets.filter((a) => a.categoryId === cat.id);
            if (items.length === 0) return null;
            return (
              <section key={cat.id} className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                  <div className="flex items-center gap-3">
                    <div className="ms-tactile-pill flex h-9 w-9 items-center justify-center rounded-xl text-[#ececec]">
                      <CategoryIcon name={cat.iconName} size={16} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-[#f5f5f5]">{cat.name}</h2>
                        <span className="font-mono text-xs text-[#777]">{cat.enName}</span>
                      </div>
                      <p className="text-xs text-[#8e8e8e]">{cat.description}</p>
                    </div>
                  </div>
                  <span className="ms-tactile-pill rounded-full px-3 py-1 font-mono text-xs text-[#bcbcbc]">
                    {items.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {items.map(renderCard)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleAssets.map(renderCard)}
        </div>
      )}
    </div>
  );
}
