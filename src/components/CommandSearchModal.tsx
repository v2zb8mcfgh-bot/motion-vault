import React, { useEffect, useMemo, useState } from 'react';
import { Search, Sparkles, ArrowRight, X, Code2 } from 'lucide-react';
import type { CategoryItem, DesignAsset } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  assets: DesignAsset[];
  categories: CategoryItem[];
  onSelectAsset: (assetId: string) => void;
  onQuickCopyAi: (asset: DesignAsset) => void;
}

export function CommandSearchModal({
  open,
  onClose,
  assets,
  categories,
  onSelectAsset,
  onQuickCopyAi,
}: CommandSearchModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const catMap = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return assets.slice(0, 10);
    return assets.filter((a) => {
      const cat = catMap.get(a.categoryId);
      return (
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q)) ||
        (cat && (cat.name.toLowerCase().includes(q) || cat.enName.toLowerCase().includes(q))) ||
        a.codeVariants.some((v) => v.code.toLowerCase().includes(q))
      );
    });
  }, [query, assets, catMap]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-[10vh] backdrop-blur-md">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-[#2f2f2f] bg-[#171717] shadow-[0_30px_100px_rgba(0,0,0,0.9)]">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-[#292929] px-5 py-4">
          <Search size={18} className="text-[#ececec]/70" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入关键词检索网页、动效、SVG 图标、标签或代码片段..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-[#f5f5f5] placeholder:text-[#777] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-[#888] hover:bg-white/10 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2.5">
          {results.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#777]">
              没有找到与「{query}」匹配的素材，试试换个词或直接上传新素材
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((asset) => {
                const cat = catMap.get(asset.categoryId);
                return (
                  <div
                    key={asset.id}
                    className="group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 transition hover:bg-[#222222]"
                  >
                    <button
                      onClick={() => {
                        onSelectAsset(asset.id);
                        onClose();
                      }}
                      className="flex flex-1 items-center gap-3 overflow-hidden text-left"
                    >
                      <div className="ms-tactile-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#ececec]">
                        <CategoryIcon name={cat?.iconName || 'Code2'} size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[#f5f5f5]">
                            {asset.title}
                          </span>
                          {asset.isCustom && (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                              我的上传
                            </span>
                          )}
                        </div>
                        <div className="truncate text-xs text-[#8e8e8e]">
                          {cat?.name} · {asset.subtitle}
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        onClick={() => onQuickCopyAi(asset)}
                        className="ms-chrome-cta flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold"
                      >
                        <Sparkles size={11} />
                        <span>复制给 AI</span>
                      </button>
                      <button
                        onClick={() => {
                          onSelectAsset(asset.id);
                          onClose();
                        }}
                        className="ms-tactile-pill rounded-full p-2 text-[#aaa] hover:text-white"
                        title="查看源码与实时预览"
                      >
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-[#262626] bg-[#121212] px-5 py-2.5 text-[11px] text-[#777]">
          <span className="flex items-center gap-2">
            <Code2 size={12} className="text-[#ff5a43]" />
            <span>支持按源码内容（如 radial-gradient / viewBox / keyframes）全文检索</span>
          </span>
          <span>ESC 关闭</span>
        </div>
      </div>
    </div>
  );
}
