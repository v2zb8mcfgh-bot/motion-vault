import React, { useState } from 'react';
import {
  Compass,
  CloudUpload,
  Heart,
  Sparkles,
  FolderPlus,
  Check,
  X,
  Trash2,
} from 'lucide-react';
import type { ActiveRoute, CategoryItem, DesignAsset } from '../types';
import { CATEGORY_GROUPS } from '../data/categories';
import { CategoryIcon, AVAILABLE_CATEGORY_ICONS } from './CategoryIcon';

interface SidebarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  categories: CategoryItem[];
  assets: DesignAsset[];
  favorites: string[];
  onAddCategory: (cat: CategoryItem) => void;
  onDeleteCustomCategory: (categoryId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed?: boolean;
}

export function Sidebar({
  activeRoute,
  onNavigate,
  categories,
  assets,
  favorites,
  onAddCategory,
  onDeleteCustomCategory,
  mobileOpen,
  onCloseMobile,
  collapsed = false,
}: SidebarProps) {
  const [creatingCat, setCreatingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('FolderHeart');

  const myUploadsCount = assets.filter((a) => a.isCustom).length;
  const favCount = assets.filter((a) => favorites.includes(a.id)).length;

  const countByCategory = (catId: string) =>
    assets.filter((a) => a.categoryId === catId).length;

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const id = 'custom-' + Date.now().toString(36);
    onAddCategory({
      id,
      name: trimmed,
      enName: newCatEn.trim() || 'Custom Collection',
      group: 'custom',
      iconName: newCatIcon,
      description: `${trimmed} 专属自定义设计素材合集`,
      accentColor: '#ff5a43',
      isCustom: true,
    });
    setNewCatName('');
    setNewCatEn('');
    setCreatingCat(false);
    onNavigate({ type: 'category', categoryId: id });
  };

  const navClick = (route: ActiveRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const isRouteActive = (check: string) => {
    if (check === 'index') return activeRoute.type === 'index';
    if (check === 'my-uploads') return activeRoute.type === 'my-uploads';
    if (check === 'favorites') return activeRoute.type === 'favorites';
    if (check === 'ai-guide') return activeRoute.type === 'ai-guide';
    if (activeRoute.type === 'category') return activeRoute.categoryId === check;
    return false;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto px-3 py-5">
      <div className="space-y-6">
        {/* Directory Overview */}
        <div>
          <div className="mb-2 flex items-center justify-between px-3 text-[10px] font-bold uppercase tracking-widest text-[#7c7c7c]">
            <span>Directory · 总览</span>
          </div>
          <div className="space-y-1">
            <button
              onClick={() => navClick({ type: 'index', categoryFilter: 'all' })}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                isRouteActive('index')
                  ? 'ms-tactile-pill text-[#f5f5f5]'
                  : 'text-[#a3a3a3] hover:bg-[#1f1f1f] hover:text-[#f5f5f5]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Compass
                  size={15}
                  className={isRouteActive('index') ? 'text-[#ff5a43]' : 'text-[#777] group-hover:text-[#ececec]'}
                />
                <span>全部画廊索引</span>
              </span>
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-[#a3a3a3]">
                {assets.length}
              </span>
            </button>

            <button
              onClick={() => navClick({ type: 'my-uploads' })}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                isRouteActive('my-uploads')
                  ? 'ms-tactile-pill text-[#f5f5f5]'
                  : 'text-[#a3a3a3] hover:bg-[#1f1f1f] hover:text-[#f5f5f5]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <CloudUpload
                  size={15}
                  className={
                    isRouteActive('my-uploads') ? 'text-emerald-400' : 'text-[#777] group-hover:text-emerald-400'
                  }
                />
                <span>我的上传作品</span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                  myUploadsCount > 0
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-white/[0.06] text-[#888]'
                }`}
              >
                {myUploadsCount}
              </span>
            </button>

            <button
              onClick={() => navClick({ type: 'favorites' })}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                isRouteActive('favorites')
                  ? 'ms-tactile-pill text-[#f5f5f5]'
                  : 'text-[#a3a3a3] hover:bg-[#1f1f1f] hover:text-[#f5f5f5]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Heart
                  size={15}
                  className={isRouteActive('favorites') ? 'text-[#ff5a43]' : 'text-[#777] group-hover:text-[#ff5a43]'}
                />
                <span>灵感收藏夹</span>
              </span>
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-[#888]">
                {favCount}
              </span>
            </button>

            <button
              onClick={() => navClick({ type: 'ai-guide' })}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                isRouteActive('ai-guide')
                  ? 'ms-tactile-pill text-[#f5f5f5]'
                  : 'text-[#a3a3a3] hover:bg-[#1f1f1f] hover:text-[#f5f5f5]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Sparkles
                  size={15}
                  className={
                    isRouteActive('ai-guide') ? 'text-amber-400' : 'text-[#777] group-hover:text-amber-300'
                  }
                />
                <span>AI 喂码工作流</span>
              </span>
              <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[9px] font-bold text-[#ececec]">
                PROMPT
              </span>
            </button>
          </div>
        </div>

        {/* Grouped Design Categories */}
        {CATEGORY_GROUPS.map((group) => {
          const groupCats = categories.filter((c) => c.group === group.id);
          if (group.id === 'custom' && groupCats.length === 0 && !creatingCat) {
            return null;
          }
          return (
            <div key={group.id}>
              <div className="mb-2 flex items-center justify-between px-3 text-[10px] font-bold uppercase tracking-widest text-[#7c7c7c]">
                <span>{group.label}</span>
              </div>
              <div className="space-y-1">
                {groupCats.map((cat) => {
                  const active = isRouteActive(cat.id);
                  const count = countByCategory(cat.id);
                  return (
                    <div key={cat.id} className="group/row relative flex items-center">
                      <button
                        onClick={() => navClick({ type: 'category', categoryId: cat.id })}
                        className={`group flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                          active
                            ? 'ms-tactile-pill text-[#f5f5f5]'
                            : 'text-[#a3a3a3] hover:bg-[#1f1f1f] hover:text-[#f5f5f5]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <CategoryIcon
                            name={cat.iconName}
                            size={15}
                            className={
                              active
                                ? 'text-[#ff5a43] shrink-0'
                                : 'text-[#777] shrink-0 group-hover:text-[#ececec]'
                            }
                          />
                          <span className="truncate">{cat.name}</span>
                        </span>
                        <span className="ml-2 flex items-center gap-1">
                          {cat.isCustom && (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteCustomCategory(cat.id);
                              }}
                              title="删除自定义分类"
                              className="hidden rounded p-0.5 text-[#777] hover:bg-red-500/20 hover:text-red-300 group-hover/row:inline-flex"
                            >
                              <Trash2 size={11} />
                            </span>
                          )}
                          <span className="rounded-full bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-[#888]">
                            {count}
                          </span>
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Add Custom Category Button / Inline Form */}
        <div className="px-1">
          {!creatingCat ? (
            <button
              onClick={() => setCreatingCat(true)}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-dashed border-[#363636] bg-[#1a1a1a] px-3 py-2 text-xs font-medium text-[#9e9e9e] transition hover:border-[#555] hover:bg-[#222] hover:text-[#f5f5f5]"
            >
              <FolderPlus size={14} />
              <span>新建自定义分类</span>
            </button>
          ) : (
            <form
              onSubmit={handleCreateCategory}
              className="space-y-2.5 rounded-2xl border border-[#333] bg-[#1e1e1e] p-3"
            >
              <div className="text-[11px] font-bold text-[#f5f5f5]">新建分类</div>
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="分类名称，如：3D 展厅 / 车载 UI"
                autoFocus
                className="w-full rounded-xl border border-[#333] bg-[#121212] px-2.5 py-1.5 text-xs text-white placeholder:text-[#666] focus:border-[#666] focus:outline-none"
              />
              <input
                type="text"
                value={newCatEn}
                onChange={(e) => setNewCatEn(e.target.value)}
                placeholder="英文副标 (可选)"
                className="w-full rounded-xl border border-[#333] bg-[#121212] px-2.5 py-1.5 text-xs text-white placeholder:text-[#666] focus:border-[#666] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1">
                {AVAILABLE_CATEGORY_ICONS.slice(0, 8).map((iconKey) => (
                  <button
                    type="button"
                    key={iconKey}
                    onClick={() => setNewCatIcon(iconKey)}
                    className={`rounded-lg p-1.5 transition ${
                      newCatIcon === iconKey
                        ? 'bg-[#f5f5f5] text-[#0f0f0f]'
                        : 'bg-[#292929] text-[#999] hover:text-white'
                    }`}
                  >
                    <CategoryIcon name={iconKey} size={13} />
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCreatingCat(false)}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] text-[#999] hover:bg-white/10"
                >
                  <X size={12} /> 取消
                </button>
                <button
                  type="submit"
                  className="ms-chrome-cta flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold"
                >
                  <Check size={12} /> 创建
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Bottom Tip Footer */}
      <div className="mt-6 rounded-2xl border border-[#2a2a2a] bg-[#1c1c1c] p-3.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#f5f5f5]">
          <Sparkles size={12} className="text-[#ff5a43]" />
          <span>Copy-Paste to AI</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-[#8e8e8e]">
          点任意作品的 <span className="text-[#ececec]">「复制给 AI」</span>，一键打包色彩规范、动效参数与源码喂给 Claude / Cursor。
        </p>
      </div>
    </div>
  );

  return (
    <>
      {!collapsed && (
        <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-60 shrink-0 border-r border-[#242424] bg-[#171717] lg:block">
          {sidebarContent}
        </aside>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onCloseMobile} />
          <aside className="relative z-10 h-full w-72 border-r border-[#2a2a2a] bg-[#171717]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
