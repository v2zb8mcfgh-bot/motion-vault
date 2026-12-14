import React from 'react';
import { Search, Plus, Heart, Cloud } from 'lucide-react';
import type { ActiveRoute } from '../types';
import type { StorageSyncStatus } from '../utils/storage';

interface TopNavbarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  onOpenSearch: () => void;
  onOpenUpload: () => void;
  onOpenCloudSync: () => void;
  syncStatus: StorageSyncStatus;
  favoritesCount: number;
}

export function TopNavbar({
  activeRoute,
  onNavigate,
  onOpenSearch,
  onOpenUpload,
  onOpenCloudSync,
  syncStatus,
  favoritesCount,
}: TopNavbarProps) {
  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-white/[0.06] bg-[#121212]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1680px] items-center justify-between gap-4 px-4 sm:px-8">
        {/* Left: Brand + Favorites & AI Guide */}
        <div className="flex items-center gap-6">
          <a
            href="#index"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ type: 'index', categoryFilter: 'all' });
            }}
            className="group flex items-center gap-2.5"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#363636] bg-[#1e1e1e] transition group-hover:border-white/40">
              <span className="h-2 w-2 rotate-45 bg-[#f5f5f5] transition-transform duration-300 group-hover:scale-110" />
            </span>
            <span className="text-[17px] font-black uppercase tracking-[-0.03em] text-[#f5f5f5]">
              Motion<span className="font-normal text-[#8e8e8e]">Vault</span>
            </span>
          </a>

          <nav className="hidden items-center gap-1 sm:flex">
            <button
              onClick={() => onNavigate({ type: 'favorites' })}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] font-medium transition ${
                activeRoute.type === 'favorites'
                  ? 'bg-white/[0.07] text-[#f5f5f5]'
                  : 'text-[#ececec]/60 hover:text-[#ececec]'
              }`}
            >
              <Heart
                size={13}
                className={activeRoute.type === 'favorites' ? 'text-[#f5f5f5]' : 'opacity-70'}
                fill={activeRoute.type === 'favorites' ? 'currentColor' : 'none'}
              />
              <span>收藏夹</span>
              {favoritesCount > 0 && (
                <span className="rounded-full bg-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-[#d4d4d4]">
                  {favoritesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onNavigate({ type: 'ai-guide' })}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] font-medium transition ${
                activeRoute.type === 'ai-guide'
                  ? 'bg-white/[0.07] text-[#f5f5f5]'
                  : 'text-[#ececec]/60 hover:text-[#ececec]'
              }`}
            >
              <span>AI 喂码指南</span>
              <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-white/55">
                PROMPT
              </span>
            </button>
          </nav>
        </div>

        {/* Right: Cloud Sync Icon + Search Icon + Upload Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenCloudSync}
            title={
              syncStatus === 'cloud-rw'
                ? '云端同步已开启（点击管理）'
                : '配置云端多端同步'
            }
            aria-label="云端同步设置"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#ececec]/70 transition hover:bg-white/[0.07] hover:text-white"
          >
            <Cloud size={17} />
            <span
              className={`absolute right-2 top-2.5 h-1.5 w-1.5 rounded-full ${
                syncStatus === 'cloud-rw'
                  ? 'bg-emerald-400'
                  : syncStatus === 'cloud-ro'
                  ? 'bg-sky-400'
                  : 'bg-white/30'
              }`}
            />
          </button>

          <button
            onClick={onOpenSearch}
            title="全局检索素材与源码 (Ctrl + K)"
            aria-label="全局搜索"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#ececec]/70 transition hover:bg-white/[0.07] hover:text-white"
          >
            <Search size={17} />
          </button>

          <button
            onClick={onOpenUpload}
            className="ms-tactile-pill flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-[#ececec] transition hover:text-white active:scale-[0.98]"
          >
            <Plus size={14} strokeWidth={2.2} />
            <span>上传素材</span>
          </button>
        </div>
      </div>
    </header>
  );
}
