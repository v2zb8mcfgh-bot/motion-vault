import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Code2,
  Sparkles,
  RotateCcw,
  Monitor,
  Tablet,
  Smartphone,
  Grid,
  Sun,
  Moon,
  Copy,
  Check,
  Heart,
  Pencil,
  Trash2,
  Download,
  Terminal,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import type { CategoryItem, DesignAsset } from '../types';
import { AssetPreviewStage, type ScalePreset } from './AssetPreviewStage';
import { CategoryIcon } from './CategoryIcon';
import { buildAiPromptPackage, type AiPromptOptions } from '../utils/aiPrompt';

interface AssetDetailStudioProps {
  asset: DesignAsset;
  category?: CategoryItem;
  isFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (asset: DesignAsset) => void;
  onDelete: (asset: DesignAsset) => void;
  onNotify: (msg: string) => void;
}

export function AssetDetailStudio({
  asset,
  category,
  isFavorite,
  onBack,
  onToggleFavorite,
  onEdit,
  onDelete,
  onNotify,
}: AssetDetailStudioProps) {
  const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'ai'>('preview');
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    asset.codeVariants[0]?.id || 'default'
  );
  const [replayKey, setReplayKey] = useState(0);
  const [stageBg, setStageBg] = useState<'dark' | 'grid' | 'light'>('grid');
  const [viewportWidth, setViewportWidth] = useState<'full' | 'tablet' | 'mobile'>('full');
  const [scalePreset, setScalePreset] = useState<ScalePreset>('auto');
  const [currentScalePct, setCurrentScalePct] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [aiScenario, setAiScenario] = useState<AiPromptOptions['scenario']>('replicate');
  const [targetStack, setTargetStack] = useState('React + TypeScript + Tailwind CSS');
  const [customAiNote, setCustomAiNote] = useState('');
  const [copiedFlag, setCopiedFlag] = useState<string | null>(null);

  const currentVariant = useMemo(() => {
    return (
      asset.codeVariants.find((v) => v.id === selectedVariantId) ||
      asset.codeVariants[0] || {
        id: 'default',
        label: 'Source Code',
        language: 'html' as const,
        code: asset.previewHtml || asset.svgContent || '',
      }
    );
  }, [asset, selectedVariantId]);

  const generatedAiPrompt = useMemo(() => {
    return buildAiPromptPackage(asset, category?.name || '设计素材', {
      scenario: aiScenario,
      targetStack,
      customNote: customAiNote,
      preferredVariantId: currentVariant.id,
    });
  }, [asset, category, aiScenario, targetStack, customAiNote, currentVariant.id]);

  const copyWithFeedback = (key: string, text: string, msg: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFlag(key);
    setTimeout(() => setCopiedFlag(null), 1800);
    onNotify(msg);
  };

  const handleDownloadCodeFile = () => {
    const extMap: Record<string, string> = {
      tsx: 'tsx',
      html: 'html',
      css: 'css',
      svg: 'svg',
      js: 'js',
      vue: 'vue',
      json: 'json',
      prompt: 'md',
    };
    const filename =
      currentVariant.filename ||
      `${asset.title.replace(/\s+/g, '-').toLowerCase()}.${extMap[currentVariant.language] || 'txt'}`;
    const blob = new Blob([currentVariant.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Top Breadcrumb & Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onBack}
            className="ms-tactile-pill flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-[#d4d4d4] transition hover:text-white"
          >
            <ArrowLeft size={14} />
            <span>返回画廊</span>
          </button>
          {category && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2f2f2f] bg-[#1a1a1a] px-3.5 py-1.5 text-xs font-medium text-[#bdbdbd]">
              <CategoryIcon name={category.iconName} size={13} className="text-[#d4d4d4]" />
              <span>{category.name}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleFavorite(asset.id)}
            className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              isFavorite
                ? 'border-white/40 bg-white text-[#0f0f0f]'
                : 'ms-tactile-pill text-[#bdbdbd] hover:text-white'
            }`}
          >
            <Heart size={13} fill={isFavorite ? 'currentColor' : 'none'} />
            <span>{isFavorite ? '已收藏' : '收藏'}</span>
          </button>

          <button
            onClick={() => onEdit(asset)}
            className="ms-tactile-pill flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#d4d4d4] hover:text-white"
          >
            <Pencil size={13} />
            <span>编辑素材</span>
          </button>

          <button
            onClick={() => onDelete(asset)}
            className="flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20"
          >
            <Trash2 size={13} />
            <span>删除</span>
          </button>
        </div>
      </div>

      {/* Title & Primary Quick-Copy Header */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#282828] border-t-[#383838] bg-[#171717] p-6 md:flex-row md:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-black tracking-tight text-[#f5f5f5] sm:text-2xl">
              {asset.title}
            </h1>
            {asset.isCustom && (
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                我的上传
              </span>
            )}
          </div>
          <p className="max-w-2xl text-sm text-[#9e9e9e]">{asset.subtitle}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {asset.tags.map((t) => (
              <span
                key={t}
                className="rounded-full border border-[#2c2c2c] bg-[#202020] px-2.5 py-0.5 text-[11px] text-[#a3a3a3]"
              >
                #{t}
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            onClick={() =>
              copyWithFeedback(
                'top-ai',
                generatedAiPrompt,
                `已复制「${asset.title}」的完整 AI 指令与源码包`
              )
            }
            className="ms-chrome-cta flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            {copiedFlag === 'top-ai' ? <Check size={15} /> : <Sparkles size={15} />}
            <span>{copiedFlag === 'top-ai' ? '已复制 AI 完整包!' : '一键复制给 AI (含指令+源码)'}</span>
          </button>

          <button
            onClick={() =>
              copyWithFeedback(
                'top-raw',
                currentVariant.code.trim(),
                `已复制纯净代码 (${currentVariant.label})`
              )
            }
            className="ms-tactile-pill flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-[#ececec]"
          >
            {copiedFlag === 'top-raw' ? <Check size={15} className="text-emerald-400" /> : <Code2 size={15} />}
            <span>{copiedFlag === 'top-raw' ? '代码已复制!' : '仅复制纯源码'}</span>
          </button>
        </div>
      </div>

      {/* Main Studio Window (Supports Fullscreen Toggle & Proportional 16:9 Auto-Scaling!) */}
      <div
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex flex-col bg-[#111111]'
            : 'overflow-hidden rounded-3xl border border-[#282828] bg-[#141414] shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
        }
      >
        {/* Studio Window Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] bg-[#1a1a1a] px-4 py-3 sm:px-6">
          {/* Primary Mode Tabs */}
          <div className="inline-flex items-center rounded-full border border-white/10 p-1">
            <button
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeTab === 'preview'
                  ? 'ms-tactile-pill text-white'
                  : 'text-[#9e9e9e] hover:text-white'
              }`}
            >
              <Eye size={14} />
              <span>实时预览</span>
            </button>
            <button
              onClick={() => setActiveTab('code')}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeTab === 'code'
                  ? 'ms-tactile-pill text-white'
                  : 'text-[#9e9e9e] hover:text-white'
              }`}
            >
              <Code2 size={14} />
              <span>源码 ({asset.codeVariants.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('ai')}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeTab === 'ai'
                  ? 'bg-[#f5f5f5] text-[#09090b]'
                  : 'text-[#9e9e9e] hover:text-white'
              }`}
            >
              <Sparkles size={14} />
              <span>喂给 AI 定制器</span>
            </button>
          </div>

          {activeTab === 'preview' && (
            <div className="flex flex-wrap items-center gap-2">
              {/* Scale Preset Selector + Live Scale % Badge */}
              {asset.previewMode === 'html' && viewportWidth === 'full' && (
                <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-[#141414] px-3 py-1 text-xs md:flex">
                  <select
                    value={scalePreset}
                    onChange={(e) => setScalePreset(e.target.value as ScalePreset)}
                    className="cursor-pointer bg-transparent text-xs font-medium text-[#d4d4d4] focus:outline-none"
                    title="选择虚拟画布基准分辨率（窗口变化时自动等比缩放）"
                  >
                    <option value="auto" className="bg-[#181818]">
                      智能等比缩放 ({currentScalePct}%)
                    </option>
                    <option value="desktop-1440" className="bg-[#181818]">
                      桌面整页 1440×810 ({currentScalePct}%)
                    </option>
                    <option value="component-960" className="bg-[#181818]">
                      组件特写 960×540 ({currentScalePct}%)
                    </option>
                    <option value="fluid-100" className="bg-[#181818]">
                      1:1 流式填充 (100%)
                    </option>
                  </select>
                </div>
              )}

              {asset.previewMode === 'html' && (
                <div className="hidden items-center rounded-full border border-white/10 p-1 sm:flex">
                  <button
                    onClick={() => setViewportWidth('full')}
                    title="桌面端等比视口"
                    className={`rounded-full p-1.5 transition ${
                      viewportWidth === 'full' ? 'bg-[#2a2a2a] text-white' : 'text-[#777] hover:text-white'
                    }`}
                  >
                    <Monitor size={14} />
                  </button>
                  <button
                    onClick={() => setViewportWidth('tablet')}
                    title="平板视口 (820×615 等比缩放)"
                    className={`rounded-full p-1.5 transition ${
                      viewportWidth === 'tablet' ? 'bg-[#2a2a2a] text-white' : 'text-[#777] hover:text-white'
                    }`}
                  >
                    <Tablet size={14} />
                  </button>
                  <button
                    onClick={() => setViewportWidth('mobile')}
                    title="手机视口 (390×780 等比缩放)"
                    className={`rounded-full p-1.5 transition ${
                      viewportWidth === 'mobile' ? 'bg-[#2a2a2a] text-white' : 'text-[#777] hover:text-white'
                    }`}
                  >
                    <Smartphone size={14} />
                  </button>
                </div>
              )}

              <div className="flex items-center rounded-full border border-white/10 p-1">
                <button
                  onClick={() => setStageBg('grid')}
                  title="碳黑网格画布"
                  className={`rounded-full p-1.5 transition ${
                    stageBg === 'grid' ? 'bg-[#2a2a2a] text-white' : 'text-[#777] hover:text-white'
                  }`}
                >
                  <Grid size={14} />
                </button>
                <button
                  onClick={() => setStageBg('dark')}
                  title="纯碳黑画布"
                  className={`rounded-full p-1.5 transition ${
                    stageBg === 'dark' ? 'bg-[#2a2a2a] text-white' : 'text-[#777] hover:text-white'
                  }`}
                >
                  <Moon size={14} />
                </button>
                <button
                  onClick={() => setStageBg('light')}
                  title="浅灰对比画布"
                  className={`rounded-full p-1.5 transition ${
                    stageBg === 'light' ? 'bg-[#2a2a2a] text-white' : 'text-[#777] hover:text-white'
                  }`}
                >
                  <Sun size={14} />
                </button>
              </div>

              <button
                onClick={() => setReplayKey((k) => k + 1)}
                title="重播入场与关键帧动画"
                className="ms-tactile-pill flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#d4d4d4] hover:text-white"
              >
                <RotateCcw size={13} />
                <span>重播动效</span>
              </button>

              <button
                onClick={() => setIsFullscreen((f) => !f)}
                title={isFullscreen ? '退出全屏预览' : '全屏沉浸预览'}
                className="ms-tactile-pill flex h-8 w-8 items-center justify-center rounded-full text-[#d4d4d4] hover:text-white"
              >
                {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
            </div>
          )}

          {activeTab === 'code' && (
            <div className="flex flex-wrap items-center gap-2">
              {asset.codeVariants.length > 1 && (
                <div className="flex items-center gap-1 rounded-full border border-white/10 p-1">
                  {asset.codeVariants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        currentVariant.id === v.id
                          ? 'ms-tactile-pill text-white'
                          : 'text-[#8e8e8e] hover:text-white'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={handleDownloadCodeFile}
                className="ms-tactile-pill flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-[#d4d4d4] hover:text-white"
              >
                <Download size={13} />
                <span>下载代码</span>
              </button>

              <button
                onClick={() =>
                  copyWithFeedback(
                    'code-tab-copy',
                    currentVariant.code.trim(),
                    `已复制 ${currentVariant.label}`
                  )
                }
                className="ms-chrome-cta flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
              >
                {copiedFlag === 'code-tab-copy' ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedFlag === 'code-tab-copy' ? '已复制' : '复制代码'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Window Content Area: True 16:9 Responsive Cinema Stage! */}
        {activeTab === 'preview' && (
          <div
            className={
              isFullscreen
                ? 'relative flex-1 w-full overflow-hidden'
                : 'relative aspect-video max-h-[76vh] min-h-[360px] w-full overflow-hidden'
            }
          >
            <div className="absolute inset-0">
              <AssetPreviewStage
                asset={asset}
                compact={false}
                replayKey={replayKey}
                stageBg={stageBg}
                viewportWidth={viewportWidth}
                scalePreset={scalePreset}
                onScaleChange={setCurrentScalePct}
                onCopyText={(_, label) => onNotify(label)}
              />
            </div>
          </div>
        )}

        {activeTab === 'code' && (
          <div className="bg-[#111111]">
            {asset.dependencies && (
              <div className="flex items-center justify-between border-b border-[#242424] bg-[#161616] px-6 py-2.5 text-xs">
                <span className="flex items-center gap-2 font-mono text-[#a3a3a3]">
                  <Terminal size={13} className="text-emerald-400" />
                  <span>{asset.dependencies}</span>
                </span>
                <button
                  onClick={() =>
                    copyWithFeedback('dep-copy', asset.dependencies || '', '已复制依赖说明')
                  }
                  className="font-medium text-[#ececec] hover:underline"
                >
                  {copiedFlag === 'dep-copy' ? '已复制 ✓' : '复制'}
                </button>
              </div>
            )}
            <div className="max-h-[540px] overflow-auto p-6 font-mono text-xs leading-relaxed text-[#e5e5e5]">
              <pre className="whitespace-pre">
                <code>{currentVariant.code.trim()}</code>
              </pre>
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="grid grid-cols-1 divide-y divide-[#262626] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="space-y-5 p-6 lg:col-span-5">
              <div>
                <h3 className="text-sm font-bold text-[#f5f5f5]">1. 选择让 AI 执行的任务模式</h3>
                <p className="mt-1 text-xs text-[#8e8e8e]">
                  将视觉规范、色彩 Token、动效曲线与完整源码打包发给 AI
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2">
                  {[
                    {
                      id: 'replicate',
                      title: '✦ 1:1 复刻并融入我的项目',
                      desc: '保留全部色彩细节、顶光边框与动画曲线，无缝嵌入当前业务页面',
                    },
                    {
                      id: 'style-transfer',
                      title: '🎨 提取视觉与动效风格 (Design DNA)',
                      desc: '让 AI 学习该素材的质感光影与缓动曲线，应用到你指定的新组件上',
                    },
                    {
                      id: 'convert-stack',
                      title: '🔄 跨框架无损转换技术栈',
                      desc: '在 React / Vue 3 / 纯原生 HTML+CSS / Svelte 之间精准互转',
                    },
                    {
                      id: 'extend-set',
                      title: '🧩 保持同风格继续扩展一套',
                      desc: '特别适合图标集、按钮组、卡片系列：让 AI 按相同规范续写更多元素',
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setAiScenario(opt.id as AiPromptOptions['scenario'])}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        aiScenario === opt.id
                          ? 'border-[#f5f5f5]/50 bg-[#242424]'
                          : 'border-[#292929] bg-[#181818] hover:border-[#3d3d3d]'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#f5f5f5]">{opt.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#8e8e8e]">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {aiScenario === 'convert-stack' && (
                <div>
                  <label className="block text-xs font-semibold text-[#d4d4d4]">
                    目标技术栈
                  </label>
                  <input
                    type="text"
                    value={targetStack}
                    onChange={(e) => setTargetStack(e.target.value)}
                    placeholder="如：Vue 3 + Tailwind CSS / 纯原生 HTML+CSS"
                    className="mt-1.5 w-full rounded-xl border border-[#303030] bg-[#111111] px-3 py-2 text-xs text-white focus:border-[#666] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#d4d4d4]">
                  2. 附加你的具体业务要求（可选）
                </label>
                <textarea
                  rows={3}
                  value={customAiNote}
                  onChange={(e) => setCustomAiNote(e.target.value)}
                  placeholder="例如：把品牌名改成 KINETIC，或者加上滚动视差触发..."
                  className="mt-1.5 w-full rounded-xl border border-[#303030] bg-[#111111] p-3 text-xs text-white placeholder:text-[#666] focus:border-[#666] focus:outline-none"
                />
              </div>

              <button
                onClick={() =>
                  copyWithFeedback(
                    'ai-studio-copy',
                    generatedAiPrompt,
                    '已复制定制 AI 提示词包，快去粘贴给 AI 吧！'
                  )
                }
                className="ms-chrome-cta flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-bold"
              >
                {copiedFlag === 'ai-studio-copy' ? <Check size={15} /> : <Sparkles size={15} />}
                <span>
                  {copiedFlag === 'ai-studio-copy'
                    ? '已复制到剪贴板！'
                    : '复制完整 AI 提示词 + 源码'}
                </span>
              </button>
            </div>

            <div className="flex flex-col bg-[#111111] lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[#242424] px-5 py-2.5 text-[11px] text-[#888]">
                <span>实时生成的 AI 喂码上下文预览 (Markdown)</span>
                <span className="font-mono text-[#d4d4d4]">{generatedAiPrompt.length} chars</span>
              </div>
              <pre className="max-h-[500px] flex-1 overflow-auto whitespace-pre-wrap p-5 font-mono text-xs leading-relaxed text-[#d4d4d4]">
                {generatedAiPrompt}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* Design Spec & AI Notes Bottom Card */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-[#282828] border-t-[#363636] bg-[#171717] p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#d4d4d4]">
            设计特征与动效物理规范 (AI 理解摘要)
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#a3a3a3]">{asset.aiSummary}</p>
        </div>
        <div className="rounded-3xl border border-[#282828] border-t-[#363636] bg-[#171717] p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            喂给 AI 时的可调参数与改装建议
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#a3a3a3]">
            {asset.aiUsageTips ||
              '可直接要求 AI 修改强调色、圆角尺寸、排版文案或响应触发时机（如改为滚动进入视口触发）。'}
          </p>
        </div>
      </div>
    </div>
  );
}
