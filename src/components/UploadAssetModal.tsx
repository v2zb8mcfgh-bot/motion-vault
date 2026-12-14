import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  UploadCloud,
  RefreshCw,
  Code2,
  Shapes,
  Film,
  Palette,
  Plus,
  Trash2,
  Wand2,
  Check,
  Eye,
} from 'lucide-react';
import type {
  CategoryItem,
  CodeLanguage,
  CodeVariant,
  DesignAsset,
  PreviewMode,
  SvgSubItem,
  TokenColorItem,
} from '../types';
import { AssetPreviewStage } from './AssetPreviewStage';
import { readFileAsText, uploadMediaToDisk, type StorageSyncStatus } from '../utils/storage';

interface UploadAssetModalProps {
  open: boolean;
  editingAsset: DesignAsset | null;
  defaultCategoryId?: string;
  categories: CategoryItem[];
  syncStatus?: StorageSyncStatus;
  onOpenCloudSync?: () => void;
  onClose: () => void;
  onSave: (asset: DesignAsset) => void;
  onNotify: (msg: string) => void;
}

function autoAnalyzeCodeForAi(
  title: string,
  mode: PreviewMode,
  code: string,
  tags: string[]
): string {
  const features: string[] = [];
  if (/backdrop-filter|blur\(/i.test(code)) features.push('磨砂玻璃质感 (backdrop-filter)');
  if (/radial-gradient|linear-gradient|conic-gradient/i.test(code))
    features.push('多层渐变金属光影层次');
  if (/@keyframes|animation:|requestAnimationFrame|framer-motion|gsap/i.test(code))
    features.push('流畅关键帧/帧循环动画');
  if (/cubic-bezier/i.test(code)) features.push('定制贝塞尔物理缓动曲线');
  if (/canvas/i.test(code)) features.push('HTML5 Canvas 动态图形渲染');
  if (/grid-template|grid-cols/i.test(code)) features.push('现代 CSS Grid 响应式网格排布');
  if (/<svg|viewBox/i.test(code)) features.push('可缩放矢量 SVG 路径规范');

  if (mode === 'svg') {
    return `「${title || '自定义矢量图标'}」SVG 矢量设计素材，${
      features.length ? `包含 ${features.join('、')}，` : ''
    }支持通过 currentColor 与尺寸属性自由缩放适配深浅色界面。`;
  }
  if (mode === 'media') {
    return `「${title || '视觉与动效参考'}」设计素材${
      tags.length ? `（风格标签：${tags.join(' / ')}）` : ''
    }，请严格参考其整体构图比例、色彩氛围与交互节奏进行高保真前端实现。`;
  }
  if (mode === 'tokens') {
    return `「${title || '自定义主题规范'}」全局色彩与 CSS 变量 Token 体系，请将其作为页面背景层级、强调色与边框规范统一应用。`;
  }
  return `「${title || '自定义组件/页面'}」前端设计与交互实现${
    features.length ? `，核心视觉特征包含：${features.join('、')}` : ''
  }。复刻时请保持一致的圆角间距、色彩对比度与交互反馈细节。`;
}

function parseCssVarsToTokens(cssText: string): TokenColorItem[] {
  const regex = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
  const list: TokenColorItem[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cssText)) !== null) {
    const variable = match[1].trim();
    const value = match[2].trim();
    list.push({
      name: variable.replace(/^--/, '').replace(/[-_]/g, ' '),
      variable,
      value,
    });
  }
  return list;
}

export function UploadAssetModal({
  open,
  editingAsset,
  defaultCategoryId,
  categories,
  syncStatus = 'local',
  onOpenCloudSync,
  onClose,
  onSave,
  onNotify,
}: UploadAssetModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [categoryId, setCategoryId] = useState(defaultCategoryId || categories[0]?.id || 'web-pages');
  const [tagsInput, setTagsInput] = useState('');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('html');

  const [previewHtml, setPreviewHtml] = useState('');
  const [useFirstCodeAsHtmlPreview, setUseFirstCodeAsHtmlPreview] = useState(true);
  const [svgItems, setSvgItems] = useState<SvgSubItem[]>([]);
  const [singleSvg, setSingleSvg] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [codeVariants, setCodeVariants] = useState<CodeVariant[]>([
    {
      id: 'v-1',
      label: 'HTML + CSS / 主源码',
      language: 'html',
      filename: 'index.html',
      code: '',
    },
  ]);
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);
  const [dependencies, setDependencies] = useState('');

  const [aiSummary, setAiSummary] = useState('');
  const [aiUsageTips, setAiUsageTips] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingAsset) {
      setTitle(editingAsset.title);
      setSubtitle(editingAsset.subtitle);
      setCategoryId(editingAsset.categoryId);
      setTagsInput(editingAsset.tags.join(', '));
      setPreviewMode(editingAsset.previewMode);
      setPreviewHtml(editingAsset.previewHtml || '');
      setUseFirstCodeAsHtmlPreview(!editingAsset.previewHtml);
      setSvgItems(editingAsset.svgItems || []);
      setSingleSvg(editingAsset.svgContent || '');
      setMediaUrl(editingAsset.mediaUrl || '');
      setMediaType(editingAsset.mediaType || 'image');
      setCodeVariants(
        editingAsset.codeVariants.length > 0
          ? editingAsset.codeVariants
          : [{ id: 'v-1', label: '主源码', language: 'html', code: '' }]
      );
      setActiveVariantIdx(0);
      setDependencies(editingAsset.dependencies || '');
      setAiSummary(editingAsset.aiSummary || '');
      setAiUsageTips(editingAsset.aiUsageTips || '');
    } else {
      setTitle('');
      setSubtitle('');
      setCategoryId(defaultCategoryId || 'ui-components');
      setTagsInput('');
      setPreviewMode('html');
      setPreviewHtml('');
      setUseFirstCodeAsHtmlPreview(true);
      setSvgItems([]);
      setSingleSvg('');
      setMediaUrl('');
      setMediaType('image');
      setCodeVariants([
        {
          id: 'v-1',
          label: 'HTML + CSS + JS',
          language: 'html',
          filename: 'snippet.html',
          code: `<div class="demo-card">\n  <span class="pill">NEW DROP</span>\n  <h3>我的新设计素材</h3>\n  <p>直接粘贴你的代码即可实时预览并喂给 AI</p>\n</div>\n<style>\n  .demo-card {\n    padding: 24px 28px;\n    border-radius: 20px;\n    background: #191919;\n    border: 1px solid #2a2a2a;\n    border-top: 1px solid #3d3d3d;\n    color: #f5f5f5;\n    text-align: center;\n    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);\n  }\n  .pill { font-size: 10px; font-weight: 700; color: #d4d4d4; letter-spacing: 0.12em; }\n  .demo-card h3 { margin: 6px 0 6px; font-size: 18px; }\n  .demo-card p { margin: 0; font-size: 12.5px; color: #9e9e9e; }\n</style>`,
        },
      ]);
      setActiveVariantIdx(0);
      setDependencies('');
      setAiSummary('');
      setAiUsageTips('');
    }
  }, [open, editingAsset, defaultCategoryId, categories]);

  if (!open) return null;

  const currentCodeVar = codeVariants[activeVariantIdx] || codeVariants[0];

  const updateCurrentVariant = (patch: Partial<CodeVariant>) => {
    setCodeVariants((prev) =>
      prev.map((item, idx) => (idx === activeVariantIdx ? { ...item, ...patch } : item))
    );
  };

  const addCodeVariant = () => {
    const next: CodeVariant = {
      id: 'v-' + Date.now().toString(36),
      label: `代码文件 ${codeVariants.length + 1}`,
      language: 'tsx',
      filename: 'Component.tsx',
      code: '',
    };
    setCodeVariants((prev) => [...prev, next]);
    setActiveVariantIdx(codeVariants.length);
  };

  const removeVariant = (idx: number) => {
    if (codeVariants.length <= 1) return;
    setCodeVariants((prev) => prev.filter((_, i) => i !== idx));
    setActiveVariantIdx(0);
  };

  const handleFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const arr = Array.from(files);

    const svgFiles = arr.filter((f) => f.name.toLowerCase().endsWith('.svg'));
    if (svgFiles.length > 0) {
      const loadedSvgs: SvgSubItem[] = [];
      for (const sf of svgFiles) {
        const text = await readFileAsText(sf);
        const cleanName = sf.name.replace(/\.svg$/i, '');
        loadedSvgs.push({
          id: 'svg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          name: cleanName,
          svg: text.trim(),
        });
      }
      setPreviewMode('svg');
      setCategoryId('icons-svg');
      if (!title) {
        setTitle(
          loadedSvgs.length > 1
            ? `${loadedSvgs[0].name} 等 ${loadedSvgs.length} 枚图标集`
            : loadedSvgs[0].name
        );
      }
      const merged = [...svgItems, ...loadedSvgs];
      setSvgItems(merged);
      setSingleSvg(merged[0]?.svg || '');
      setCodeVariants([
        {
          id: 'svg-pack',
          label: 'SVG 矢量源码',
          language: 'svg',
          filename: svgFiles[0].name,
          code: merged.map((s) => `<!-- ${s.name} -->\n${s.svg}`).join('\n\n'),
        },
      ]);
      onNotify(`已导入 ${loadedSvgs.length} 个 SVG 矢量图标`);
      return;
    }

    const mediaFile = arr.find((f) =>
      /\.(png|jpe?g|webp|gif|avif|mp4|webm|mov)$/i.test(f.name)
    );
    if (mediaFile) {
      setUploadingMedia(true);
      try {
        const savedUrl = await uploadMediaToDisk(mediaFile);
        const isVid = /\.(mp4|webm|mov)$/i.test(mediaFile.name);
        setMediaUrl(savedUrl);
        setMediaType(isVid ? 'video' : 'image');
        setPreviewMode('media');
        if (!title) setTitle(mediaFile.name.replace(/\.[^.]+$/, ''));
        onNotify(`已导入媒体文件：${mediaFile.name}`);
      } finally {
        setUploadingMedia(false);
      }
      return;
    }

    const codeFiles = arr.filter((f) =>
      /\.(html?|tsx|jsx|ts|js|vue|css|json)$/i.test(f.name)
    );
    if (codeFiles.length > 0) {
      const importedVariants: CodeVariant[] = [];
      for (const cf of codeFiles) {
        const content = await readFileAsText(cf);
        const ext = cf.name.split('.').pop()?.toLowerCase() || 'html';
        const langMap: Record<string, CodeLanguage> = {
          html: 'html',
          htm: 'html',
          tsx: 'tsx',
          ts: 'tsx',
          jsx: 'tsx',
          js: 'js',
          vue: 'vue',
          css: 'css',
          json: 'json',
        };
        importedVariants.push({
          id: 'file-' + Math.random().toString(36).slice(2, 8),
          label: cf.name,
          language: langMap[ext] || 'html',
          filename: cf.name,
          code: content,
        });
      }
      setCodeVariants(importedVariants);
      setActiveVariantIdx(0);
      if (!title) setTitle(codeFiles[0].name.replace(/\.[^.]+$/, ''));
      const htmlFile = importedVariants.find((v) => v.language === 'html');
      if (htmlFile) {
        setPreviewMode('html');
        setPreviewHtml(htmlFile.code);
        setUseFirstCodeAsHtmlPreview(true);
      }
      onNotify(`已导入 ${importedVariants.length} 个代码文件`);
    }
  };

  const handleConvertSvgCurrentColor = () => {
    const convert = (s: string) =>
      s
        .replace(/stroke="(?!none)[^"]+"/gi, 'stroke="currentColor"')
        .replace(/fill="(?!none)#[0-9a-fA-F]{3,8}"/gi, 'fill="currentColor"');
    if (svgItems.length > 0) {
      const updated = svgItems.map((it) => ({ ...it, svg: convert(it.svg) }));
      setSvgItems(updated);
      setSingleSvg(updated[0].svg);
      setCodeVariants([
        {
          id: 'svg-pack',
          label: 'SVG 矢量源码',
          language: 'svg',
          code: updated.map((s) => `<!-- ${s.name} -->\n${s.svg}`).join('\n\n'),
        },
      ]);
    } else if (singleSvg) {
      const next = convert(singleSvg);
      setSingleSvg(next);
      updateCurrentVariant({ code: next, language: 'svg' });
    }
    onNotify('已将 SVG 颜色替换为 currentColor');
  };

  const tagsList = tagsInput
    .split(/[,，\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const effectivePreviewHtml = useFirstCodeAsHtmlPreview
    ? codeVariants[0]?.code || ''
    : previewHtml;

  const liveDraftAsset: DesignAsset = {
    id: editingAsset?.id || 'draft-preview',
    title: title || '未命名设计素材',
    subtitle: subtitle || '实时预览效果',
    categoryId,
    tags: tagsList.length ? tagsList : ['自定义素材'],
    isCustom: true,
    createdAt: editingAsset?.createdAt || new Date().toISOString(),
    previewMode,
    previewHtml: previewMode === 'html' ? effectivePreviewHtml : undefined,
    svgContent:
      previewMode === 'svg'
        ? svgItems[0]?.svg || singleSvg || codeVariants[0]?.code
        : undefined,
    svgItems:
      previewMode === 'svg'
        ? svgItems.length > 0
          ? svgItems
          : singleSvg.trim()
          ? [{ id: 'single', name: title || 'Icon', svg: singleSvg }]
          : undefined
        : undefined,
    mediaUrl: previewMode === 'media' ? mediaUrl : undefined,
    mediaType: previewMode === 'media' ? mediaType : undefined,
    tokenColors:
      previewMode === 'tokens'
        ? parseCssVarsToTokens(codeVariants[0]?.code || '')
        : undefined,
    codeVariants,
    dependencies: dependencies.trim() || undefined,
    aiSummary:
      aiSummary.trim() ||
      autoAnalyzeCodeForAi(title, previewMode, codeVariants[0]?.code || singleSvg, tagsList),
    aiUsageTips: aiUsageTips.trim() || undefined,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onNotify('请先填写素材名称');
      return;
    }

    const finalCodeVariants: CodeVariant[] =
      previewMode === 'svg' && (!codeVariants[0]?.code.trim() || svgItems.length > 0)
        ? [
            {
              id: 'svg-source',
              label: 'SVG 源码',
              language: 'svg',
              filename: `${title.trim()}.svg`,
              code:
                svgItems.length > 0
                  ? svgItems.map((s) => `<!-- ${s.name} -->\n${s.svg}`).join('\n\n')
                  : singleSvg,
            },
          ]
        : codeVariants;

    const saved: DesignAsset = {
      ...liveDraftAsset,
      id: editingAsset?.id || 'asset-' + Date.now().toString(36),
      title: title.trim(),
      subtitle: subtitle.trim() || `${title.trim()} · 个人上传设计素材`,
      badge: editingAsset?.badge || 'Custom',
      isCustom: true,
      updatedAt: new Date().toISOString(),
      codeVariants: finalCodeVariants,
    };

    onSave(saved);
    onClose();
  };

  const handlePasteUpload = (e: React.ClipboardEvent) => {
    const targetEl = e.target as HTMLElement | null;
    const isTypingField =
      targetEl &&
      (targetEl.tagName === 'INPUT' ||
        targetEl.tagName === 'TEXTAREA' ||
        targetEl.isContentEditable);

    // 1. Pasted files / screenshots / copied images from clipboard always upload
    if (e.clipboardData.files && e.clipboardData.files.length > 0) {
      e.preventDefault();
      handleFilesUpload(e.clipboardData.files);
      return;
    }

    // 2. If pasting outside an input/textarea (e.g. directly onto the upload box/modal), import SVG or HTML/Code text!
    if (!isTypingField) {
      const pastedText = e.clipboardData.getData('text/plain')?.trim();
      if (pastedText) {
        e.preventDefault();
        if (/^<svg[\s>]/i.test(pastedText)) {
          setPreviewMode('svg');
          setCategoryId('icons-svg');
          setSingleSvg(pastedText);
          updateCurrentVariant({ code: pastedText, language: 'svg', label: 'SVG 源码' });
          onNotify('已通过粘贴导入 SVG 矢量代码');
        } else {
          setPreviewMode('html');
          updateCurrentVariant({ code: pastedText });
          onNotify('已通过粘贴导入代码');
        }
      }
    }
  };

  return (
    <div
      onPaste={handlePasteUpload}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        handleFilesUpload(e.dataTransfer.files);
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-[#303030] bg-[#161616] shadow-[0_30px_100px_rgba(0,0,0,0.9)]">
        {/* Clean Minimal Modal Header (Subtitle Removed!) */}
        <div className="flex items-center justify-between border-b border-[#262626] bg-[#1a1a1a] px-6 py-4">
          <h2 className="text-base font-extrabold text-[#f5f5f5] sm:text-lg">
            {editingAsset ? `编辑素材：${editingAsset.title}` : '上传我的设计素材 / 动效 / 图标'}
          </h2>
          <button
            onClick={onClose}
            className="ms-tactile-pill rounded-full p-2 text-[#aaa] hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Hidden Universal File Input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFilesUpload(e.target.files);
            e.target.value = '';
          }}
        />

        {/* Modal Body */}
        <form
          onSubmit={handleSubmit}
          className="grid flex-1 grid-cols-1 divide-y divide-[#262626] overflow-y-auto lg:grid-cols-12 lg:divide-x lg:divide-y-0"
        >
          {/* Left Column */}
          <div className="space-y-4 p-6 lg:col-span-7">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#8e8e8e]">
                1. 选择素材类型
              </label>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: 'html', label: '网页 / 动效代码', icon: Code2 },
                  { id: 'svg', label: '图标 / SVG 集', icon: Shapes },
                  { id: 'media', label: '动图 / 视频 / 视觉', icon: Film },
                  { id: 'tokens', label: '配色 / CSS 变量', icon: Palette },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = previewMode === m.id;
                  return (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => {
                        setPreviewMode(m.id as PreviewMode);
                        if (m.id === 'svg') setCategoryId('icons-svg');
                        if (m.id === 'tokens') setCategoryId('design-tokens');
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#f5f5f5] text-[#09090b]'
                          : 'ms-tactile-pill text-[#a3a3a3] hover:text-white'
                      }`}
                    >
                      <Icon size={14} />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Icon-Only Drag & Drop / Click / Ctrl+V Paste Zone (Text Removed!) */}
            <div
              tabIndex={0}
              role="button"
              aria-label="拖拽、点击或 Ctrl+V 粘贴上传"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleFilesUpload(e.dataTransfer.files);
              }}
              className="group flex cursor-pointer items-center justify-center rounded-2xl border border-dashed border-[#3d3d3d] bg-[#1c1c1c] py-4 transition hover:border-[#6e6e6e] hover:bg-[#222222] focus:border-white/50 focus:outline-none"
            >
              <div className="ms-tactile-pill flex h-11 w-11 items-center justify-center rounded-xl text-[#ececec] transition group-hover:scale-105 group-hover:text-white">
                {uploadingMedia ? (
                  <RefreshCw size={20} className="animate-spin" />
                ) : (
                  <UploadCloud size={20} />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#d4d4d4]">素材名称 *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例如：音频采集-登录页 / 线性图标集"
                  className="mt-1 w-full rounded-xl border border-[#2f2f2f] bg-[#111111] px-3 py-2 text-xs text-white placeholder:text-[#666] focus:border-[#666] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#d4d4d4]">所属分类</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#2f2f2f] bg-[#111111] px-3 py-2 text-xs text-white focus:border-[#666] focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.enName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#d4d4d4]">一句话简介</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="描述核心交互、动效感觉或适用场景"
                  className="mt-1 w-full rounded-xl border border-[#2f2f2f] bg-[#111111] px-3 py-2 text-xs text-white placeholder:text-[#666] focus:border-[#666] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#d4d4d4]">
                  检索标签（逗号或空格分隔）
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="如：登录页, 粒子波形, 金属风"
                  className="mt-1 w-full rounded-xl border border-[#2f2f2f] bg-[#111111] px-3 py-2 text-xs text-white placeholder:text-[#666] focus:border-[#666] focus:outline-none"
                />
              </div>
            </div>

            {previewMode === 'svg' && (
              <div className="space-y-3 rounded-2xl border border-[#2c2c2c] bg-[#141414] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#f5f5f5]">
                    SVG 图标管理 {svgItems.length > 0 ? `(已导入 ${svgItems.length} 枚)` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="ms-tactile-pill rounded-full px-3 py-1 text-[11px] font-medium text-[#d4d4d4] hover:text-white"
                    >
                      批量导入 .svg
                    </button>
                    <button
                      type="button"
                      onClick={handleConvertSvgCurrentColor}
                      className="ms-tactile-pill rounded-full px-3 py-1 text-[11px] font-medium text-emerald-300 hover:text-emerald-200"
                    >
                      转为 currentColor
                    </button>
                  </div>
                </div>

                {svgItems.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {svgItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 rounded-xl border border-[#303030] bg-[#1e1e1e] px-2.5 py-1.5 text-xs"
                      >
                        <span
                          className="h-4 w-4 text-[#f5f5f5] [&>svg]:h-full [&>svg]:w-full"
                          dangerouslySetInnerHTML={{ __html: item.svg }}
                        />
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSvgItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, name: val } : it))
                            );
                          }}
                          className="w-24 bg-transparent text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSvgItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[#777] hover:text-red-400"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={5}
                    value={singleSvg}
                    onChange={(e) => {
                      setSingleSvg(e.target.value);
                      updateCurrentVariant({ code: e.target.value, language: 'svg' });
                    }}
                    placeholder="直接粘贴 <svg viewBox='0 0 24 24'>...</svg> 代码..."
                    className="w-full rounded-xl border border-[#2c2c2c] bg-[#0f0f0f] p-3 font-mono text-xs text-[#e5e5e5] placeholder:text-[#555] focus:border-[#666] focus:outline-none"
                  />
                )}
              </div>
            )}

            {/* Multi-Tab Code Editor */}
            <div className="space-y-2.5 rounded-2xl border border-[#2c2c2c] bg-[#141414] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {codeVariants.map((v, idx) => (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() => setActiveVariantIdx(idx)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                        activeVariantIdx === idx
                          ? 'bg-[#f5f5f5] text-[#09090b]'
                          : 'bg-[#222] text-[#9e9e9e] hover:text-white'
                      }`}
                    >
                      <span>{v.label}</span>
                      {codeVariants.length > 1 && (
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            removeVariant(idx);
                          }}
                          className="opacity-60 hover:opacity-100"
                        >
                          <Trash2 size={11} />
                        </span>
                      )}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={addCodeVariant}
                    className="flex items-center gap-1 rounded-full border border-dashed border-[#3d3d3d] px-2.5 py-1 text-[11px] text-[#9e9e9e] hover:border-[#777] hover:text-white"
                  >
                    <Plus size={12} /> 多版本代码
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={currentCodeVar.label}
                    onChange={(e) => updateCurrentVariant({ label: e.target.value })}
                    placeholder="标签名 (如 React TSX)"
                    className="w-32 rounded-lg border border-[#303030] bg-[#0f0f0f] px-2 py-1 text-[11px] text-white"
                  />
                  <select
                    value={currentCodeVar.language}
                    onChange={(e) =>
                      updateCurrentVariant({ language: e.target.value as CodeLanguage })
                    }
                    className="rounded-lg border border-[#303030] bg-[#0f0f0f] px-2 py-1 text-[11px] text-white"
                  >
                    <option value="html">HTML+CSS+JS</option>
                    <option value="tsx">React / TSX</option>
                    <option value="vue">Vue 3</option>
                    <option value="css">CSS</option>
                    <option value="svg">SVG</option>
                    <option value="js">JS / GSAP</option>
                    <option value="prompt">纯 Prompt</option>
                  </select>
                </div>
              </div>

              <textarea
                rows={9}
                value={currentCodeVar.code}
                onChange={(e) => updateCurrentVariant({ code: e.target.value })}
                placeholder={
                  previewMode === 'tokens'
                    ? '粘贴 CSS 变量，如：\n:root {\n  --bg-primary: #121212;\n  --fg-primary: #f5f5f5;\n}'
                    : '在此粘贴完整源码（HTML/CSS/JS、React TSX、Vue、动画关键帧或给 AI 的实现代码）...'
                }
                className="w-full rounded-xl border border-[#2a2a2a] bg-[#0f0f0f] p-3 font-mono text-xs leading-relaxed text-[#e5e5e5] placeholder:text-[#555] focus:border-[#666] focus:outline-none"
              />

              {previewMode === 'html' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#9e9e9e]">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={useFirstCodeAsHtmlPreview}
                      onChange={(e) => setUseFirstCodeAsHtmlPreview(e.target.checked)}
                      className="accent-white"
                    />
                    <span>直接用第一个代码标签页渲染右侧实时沙盒预览</span>
                  </label>
                </div>
              )}

              {previewMode === 'html' && !useFirstCodeAsHtmlPreview && (
                <textarea
                  rows={4}
                  value={previewHtml}
                  onChange={(e) => setPreviewHtml(e.target.value)}
                  placeholder="可选：当你的主代码是纯 TSX/Vue 时，可在此贴一段等效 HTML+CSS 用于卡片实时动画预览..."
                  className="mt-2 w-full rounded-xl border border-[#2a2a2a] bg-[#0f0f0f] p-2.5 font-mono text-xs text-[#d4d4d4] placeholder:text-[#555] focus:border-[#666] focus:outline-none"
                />
              )}
            </div>

            {/* AI Prompt Context Notes */}
            <div className="space-y-2 rounded-2xl border border-[#2c2c2c] bg-[#1a1a1a] p-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#f5f5f5]">
                  给 AI 的设计要点说明（点击「复制给 AI」时自动附带）
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setAiSummary(
                      autoAnalyzeCodeForAi(
                        title,
                        previewMode,
                        codeVariants[0]?.code || singleSvg,
                        tagsList
                      )
                    )
                  }
                  className="ms-tactile-pill flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium text-[#ececec]"
                >
                  <Wand2 size={11} />
                  <span>从代码自动提取特征</span>
                </button>
              </div>
              <textarea
                rows={2}
                value={aiSummary}
                onChange={(e) => setAiSummary(e.target.value)}
                placeholder="留空也会自动根据代码特征生成！也可手动写明配色氛围、弹簧参数、适用位置..."
                className="w-full rounded-xl border border-[#2c2c2c] bg-[#111111] p-2.5 text-xs text-white placeholder:text-[#555] focus:border-[#666] focus:outline-none"
              />
            </div>
          </div>

          {/* Right Column: Live Real-Time Preview & Submit */}
          <div className="flex flex-col justify-between bg-[#141414] p-6 lg:col-span-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9e9e9e]">
                  <Eye size={14} className="text-[#ececec]" />
                  <span>实时 3:2 画廊预览效果</span>
                </span>
                <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Live Sandbox
                </span>
              </div>

              {/* Fixed Relative + Absolute Inset-0 so iframe ALWAYS gets definite height & auto-scales! */}
              <div
                className="relative w-full overflow-hidden rounded-2xl border border-[#2c2c2c] bg-[#101010] shadow-inner"
                style={{ aspectRatio: '1.5' }}
              >
                <div className="absolute inset-0">
                  <AssetPreviewStage asset={liveDraftAsset} compact stageBg="grid" />
                </div>
              </div>

              <div className="rounded-2xl border border-[#292929] bg-[#1a1a1a] p-4">
                <div className="text-sm font-bold text-[#f5f5f5]">
                  {liveDraftAsset.title}
                </div>
                <div className="mt-1 text-xs text-[#8e8e8e]">{liveDraftAsset.subtitle}</div>
                <div className="mt-3 rounded-xl border border-[#292929] bg-[#121212] p-2.5 text-[11px] leading-relaxed text-[#bdbdbd]">
                  <span className="font-semibold text-[#f5f5f5]">AI 摘要预览：</span>
                  {liveDraftAsset.aiSummary}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-[#262626] pt-4">
              {syncStatus !== 'cloud-rw' && onOpenCloudSync && (
                <button
                  type="button"
                  onClick={onOpenCloudSync}
                  className="flex w-full items-center justify-between rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2 text-left text-[11px] text-amber-200 transition hover:bg-amber-500/15"
                >
                  <span>当前仅保存在本机浏览器（未填云同步密钥）</span>
                  <span className="shrink-0 font-bold underline">去填 Token 开启上云 →</span>
                </button>
              )}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="ms-tactile-pill rounded-full px-5 py-2.5 text-xs font-medium text-[#bdbdbd] hover:text-white"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="ms-chrome-cta flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-bold"
                >
                  <Check size={15} />
                  <span>{editingAsset ? '保存修改' : '保存到我的素材库'}</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
