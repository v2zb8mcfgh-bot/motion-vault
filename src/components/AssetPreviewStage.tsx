import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Check, Sparkles } from 'lucide-react';
import type { DesignAsset } from '../types';

export type ScalePreset = 'auto' | 'desktop-1440' | 'component-960' | 'fluid-100';

interface AssetPreviewStageProps {
  asset: DesignAsset;
  compact?: boolean;
  replayKey?: number;
  stageBg?: 'dark' | 'grid' | 'light';
  viewportWidth?: 'full' | 'tablet' | 'mobile';
  scalePreset?: ScalePreset;
  onScaleChange?: (percent: number) => void;
  onCopyText?: (text: string, label: string) => void;
}

function isFullWebpageAsset(asset: DesignAsset): boolean {
  if (asset.categoryId === 'web-pages') return true;
  const html = (asset.previewHtml || asset.codeVariants[0]?.code || '').toLowerCase();
  // Detect full-page documents uploaded into other categories too
  if (
    asset.isCustom &&
    (/^<!doctype html/.test(html.trim()) || /^<html/.test(html.trim())) &&
    (html.includes('100vw') ||
      html.includes('100vh') ||
      html.includes('min-height: 100vh') ||
      html.includes('min-h-screen') ||
      html.includes('<header') ||
      html.includes('login'))
  ) {
    return true;
  }
  return false;
}

function normalizeHtmlDocument(
  rawHtml: string,
  stageBg: 'dark' | 'grid' | 'light',
  lockOverflow: boolean
): string {
  const trimmed = rawHtml.trim();
  const scrollbarHideCss = `<style>
    ${lockOverflow ? 'html, body { overflow: hidden !important; }' : ''}
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.18); border-radius: 99px; }
  </style>`;

  if (/^<!doctype html/i.test(trimmed) || /^<html/i.test(trimmed)) {
    if (trimmed.includes('</head>')) {
      return trimmed.replace('</head>', `${scrollbarHideCss}</head>`);
    }
    return scrollbarHideCss + trimmed;
  }

  const bgCss =
    stageBg === 'light'
      ? 'background: #f5f5f4; color: #111111;'
      : stageBg === 'grid'
      ? 'background-color: #111111; background-size: 26px 26px; background-image: linear-gradient(to right, rgba(255,255,255,0.032) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.032) 1px, transparent 1px); color: #f5f5f5;'
      : 'background: #101010; color: #f5f5f5;';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    min-height: 100vh;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    ${lockOverflow ? 'overflow: hidden;' : ''}
    ${bgCss}
  }
  ::-webkit-scrollbar { display: none; }
</style>
</head>
<body>
${trimmed}
</body>
</html>`;
}

export function AssetPreviewStage({
  asset,
  compact = false,
  replayKey = 0,
  stageBg = 'grid',
  viewportWidth = 'full',
  scalePreset = 'auto',
  onScaleChange,
  onCopyText,
}: AssetPreviewStageProps) {
  const [svgColor, setSvgColor] = useState('#f5f5f5');
  const [svgSize, setSvgSize] = useState(compact ? 28 : 44);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Real-time container measurement for proportional auto-scaling
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();

    const ro = new ResizeObserver(() => update());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bgClass =
    stageBg === 'light'
      ? 'ms-checker-light text-neutral-900'
      : stageBg === 'grid'
      ? 'ms-grid-bg text-[#f5f5f5]'
      : 'bg-[#101010] text-[#f5f5f5]';

  const fullPage = useMemo(() => isFullWebpageAsset(asset), [asset]);

  // Compute Virtual Resolution (vw, vh) for proportional scaling
  const virtualSpec = useMemo((): { vw: number; vh: number; fluid: boolean; framed: boolean } => {
    if (compact) {
      // 3:2 card thumbnails: full web pages render at 1500x1000 desktop, components at 510x340
      return fullPage
        ? { vw: 1500, vh: 1000, fluid: false, framed: false }
        : { vw: 510, vh: 340, fluid: false, framed: false };
    }

    // Detail Studio Showcase
    if (viewportWidth === 'mobile') {
      return { vw: 390, vh: 780, fluid: false, framed: true };
    }
    if (viewportWidth === 'tablet') {
      return { vw: 820, vh: 615, fluid: false, framed: true };
    }

    // Desktop ('full')
    if (scalePreset === 'fluid-100') {
      return { vw: 0, vh: 0, fluid: true, framed: false };
    }
    if (scalePreset === 'desktop-1440') {
      return { vw: 1600, vh: 900, fluid: false, framed: false };
    }
    if (scalePreset === 'component-960') {
      return { vw: 960, vh: 540, fluid: false, framed: false };
    }

    // Default 'auto': full web pages use 1600x900 (16:9 HD desktop), isolated components use 960x540 (16:9 closeup)
    return fullPage
      ? { vw: 1600, vh: 900, fluid: false, framed: false }
      : { vw: 960, vh: 540, fluid: false, framed: false };
  }, [compact, viewportWidth, scalePreset, fullPage]);

  const computedScale = useMemo(() => {
    if (virtualSpec.fluid || stageSize.w === 0 || stageSize.h === 0) return 1;
    const pad = virtualSpec.framed ? 28 : 0;
    const availW = Math.max(80, stageSize.w - pad);
    const availH = Math.max(80, stageSize.h - pad);
    return Math.min(availW / virtualSpec.vw, availH / virtualSpec.vh);
  }, [virtualSpec, stageSize]);

  useEffect(() => {
    if (!compact && onScaleChange) {
      onScaleChange(Math.round(computedScale * 100));
    }
  }, [computedScale, compact, onScaleChange]);

  const htmlSrcDoc = useMemo(() => {
    if (asset.previewMode !== 'html') return '';
    const source =
      asset.previewHtml ||
      asset.codeVariants.find((v) => v.language === 'html')?.code ||
      `<div style="text-align:center;padding:20px;color:#a3a3a3;font-size:13px;">
        <div style="font-weight:700;color:#f5f5f5;margin-bottom:6px;">${asset.title}</div>
        <div>代码已就绪，点击「源码」或「复制给 AI」直接使用</div>
      </div>`;
    return normalizeHtmlDocument(source, stageBg, compact);
  }, [asset, stageBg, compact]);

  const handleCopySmall = (id: string, content: string, label: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
    onCopyText?.(content, label);
  };

  // 1. SVG / Icon Pack Renderer
  if (asset.previewMode === 'svg') {
    const icons =
      asset.svgItems && asset.svgItems.length > 0
        ? asset.svgItems
        : [
            {
              id: asset.id,
              name: asset.title,
              svg: asset.svgContent || asset.codeVariants[0]?.code || '',
            },
          ];

    if (compact) {
      return (
        <div ref={stageRef} className={`flex h-full w-full items-center justify-center p-4 ${bgClass}`}>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {icons.slice(0, 6).map((ic) => (
              <div
                key={ic.id}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#2e2e2e] border-t-[#404040] bg-[#1b1b1b] text-[#ececec] transition duration-200 group-hover:scale-105 group-hover:border-[#555] group-hover:text-white"
              >
                <div
                  style={{ width: 25, height: 25 }}
                  className="[&>svg]:h-full [&>svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: ic.svg }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div ref={stageRef} className={`flex h-full w-full flex-col justify-between overflow-y-auto p-6 ${bgClass}`}>
        <div className="mx-auto flex flex-wrap items-center gap-4 rounded-full border border-[#303030] bg-[#1a1a1a]/95 px-5 py-2.5 text-xs text-[#f5f5f5] backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="text-[#9e9e9e]">颜色预览:</span>
            {['#f5f5f5', '#38bdf8', '#34d399', '#f59e0b', '#e2e8f0', '#1a40ff', '#111111'].map(
              (col) => (
                <button
                  key={col}
                  onClick={() => setSvgColor(col)}
                  style={{ backgroundColor: col }}
                  className={`h-5 w-5 rounded-full border transition ${
                    svgColor === col ? 'scale-125 border-white ring-2 ring-white/70' : 'border-white/25'
                  }`}
                />
              )
            )}
            <input
              type="color"
              value={svgColor}
              onChange={(e) => setSvgColor(e.target.value)}
              className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
              title="自定义任意颜色"
            />
          </div>

          <div className="h-4 w-[1px] bg-[#333]" />

          <div className="flex items-center gap-2">
            <span className="text-[#9e9e9e]">尺寸: {svgSize}px</span>
            <input
              type="range"
              min={20}
              max={96}
              value={svgSize}
              onChange={(e) => setSvgSize(Number(e.target.value))}
              className="w-24 accent-white"
            />
          </div>
        </div>

        <div className="my-6 flex flex-1 flex-wrap items-center justify-center gap-5">
          {icons.map((ic) => (
            <div
              key={ic.id}
              className="group/icon flex min-w-[144px] flex-col items-center gap-3 rounded-2xl border border-[#2c2c2c] border-t-[#3d3d3d] bg-[#191919] p-5 transition hover:border-[#555]"
            >
              <div
                style={{ width: svgSize, height: svgSize, color: svgColor }}
                className="flex items-center justify-center transition-all [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: ic.svg }}
              />
              <span className="text-xs font-medium text-[#d4d4d4]">{ic.name}</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleCopySmall(ic.id + '-svg', ic.svg, `已复制 ${ic.name} SVG`)}
                  className="ms-tactile-pill flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] text-[#d4d4d4] hover:text-white"
                >
                  {copiedId === ic.id + '-svg' ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>SVG</span>
                </button>
                <button
                  onClick={() =>
                    handleCopySmall(
                      ic.id + '-ai',
                      `请参考并沿用以下 SVG 图标（${ic.name}）的线条粗细与双色规范，直接应用或扩展同系列图标：\n\`\`\`svg\n${ic.svg}\n\`\`\``,
                      `已复制 ${ic.name} 的 AI 指令`
                    )
                  }
                  className="flex items-center gap-1 rounded-full bg-[#f5f5f5] px-2.5 py-1 text-[10px] font-bold text-[#0f0f0f] hover:bg-white"
                >
                  {copiedId === ic.id + '-ai' ? (
                    <Check size={11} className="text-emerald-600" />
                  ) : (
                    <Sparkles size={11} />
                  )}
                  <span>喂 AI</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center text-[11px] text-[#7c7c7c]">
          点击单枚图标下方的「SVG」直接拿矢量源码，或点「喂 AI」让 AI 照着画一整套同风格图标
        </div>
      </div>
    );
  }

  // 2. Media Renderer (Proportional Object-Contain Auto-Scale!)
  if (asset.previewMode === 'media' && asset.mediaUrl) {
    const isVideo =
      asset.mediaType === 'video' || /\.(mp4|webm|mov)$/i.test(asset.mediaUrl);
    return (
      <div ref={stageRef} className={`flex h-full w-full items-center justify-center overflow-hidden p-3 ${bgClass}`}>
        {isVideo ? (
          <video
            key={replayKey}
            src={asset.mediaUrl}
            autoPlay
            loop
            muted
            playsInline
            controls={!compact}
            className="h-full w-full rounded-xl object-contain"
          />
        ) : (
          <img
            src={asset.mediaUrl}
            alt={asset.title}
            className={`h-full w-full rounded-xl object-contain transition duration-300 ${
              compact ? 'group-hover:scale-[1.03]' : ''
            }`}
          />
        )}
      </div>
    );
  }

  // 3. Design Tokens Swatch Renderer
  if (asset.previewMode === 'tokens' && asset.tokenColors) {
    if (compact) {
      return (
        <div ref={stageRef} className={`flex h-full w-full items-center justify-center p-4 ${bgClass}`}>
          <div className="grid w-full max-w-[270px] grid-cols-3 gap-2">
            {asset.tokenColors.slice(0, 6).map((tk) => (
              <div
                key={tk.variable}
                className="flex flex-col overflow-hidden rounded-xl border border-[#303030] bg-[#191919]"
              >
                <div className="h-9 w-full border-b border-white/10" style={{ background: tk.value }} />
                <div className="truncate px-2 py-1 font-mono text-[9px] text-[#bdbdbd]">
                  {tk.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div ref={stageRef} className={`flex h-full w-full items-center justify-center overflow-y-auto p-6 ${bgClass}`}>
        <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {asset.tokenColors.map((tk) => (
            <button
              key={tk.variable}
              onClick={() => handleCopySmall(tk.variable, `${tk.variable}: ${tk.value};`, `已复制变量 ${tk.variable}`)}
              className="group/tk flex flex-col overflow-hidden rounded-2xl border border-[#2d2d2d] border-t-[#3d3d3d] bg-[#181818] text-left transition hover:-translate-y-0.5 hover:border-[#555]"
            >
              <div className="h-20 w-full border-b border-[#2a2a2a]" style={{ background: tk.value }} />
              <div className="p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#f5f5f5]">{tk.name}</span>
                  {copiedId === tk.variable ? (
                    <Check size={12} className="text-emerald-400" />
                  ) : (
                    <Copy size={12} className="text-[#777] group-hover/tk:text-white" />
                  )}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#e5e5e5]">{tk.variable}</div>
                <div className="mt-0.5 font-mono text-[10px] text-[#9e9e9e]">{tk.value}</div>
                {tk.usage && <div className="mt-1 text-[10px] text-[#777]">{tk.usage}</div>}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 4. Live HTML / CSS / JS / Canvas Proportional Auto-Scaling Viewport Renderer!
  if (virtualSpec.fluid) {
    return (
      <div ref={stageRef} className={`relative h-full w-full overflow-hidden ${bgClass}`}>
        <iframe
          key={`${asset.id}-${replayKey}-${stageBg}-fluid`}
          title={asset.title}
          srcDoc={htmlSrcDoc}
          sandbox="allow-scripts"
          className="h-full w-full border-0 bg-transparent"
        />
      </div>
    );
  }

  const scaledW = Math.round(virtualSpec.vw * computedScale);
  const scaledH = Math.round(virtualSpec.vh * computedScale);

  return (
    <div
      ref={stageRef}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${bgClass}`}
    >
      {stageSize.w > 0 && stageSize.h > 0 && (
        <div
          style={{ width: scaledW, height: scaledH }}
          className={`relative shrink-0 overflow-hidden ${
            virtualSpec.framed
              ? 'rounded-2xl border border-[#383838] shadow-[0_20px_60px_rgba(0,0,0,0.75)]'
              : ''
          }`}
        >
          <iframe
            key={`${asset.id}-${replayKey}-${stageBg}`}
            title={asset.title}
            srcDoc={htmlSrcDoc}
            scrolling={compact ? 'no' : 'auto'}
            sandbox="allow-scripts"
            style={{
              width: virtualSpec.vw,
              height: virtualSpec.vh,
              transform: `scale(${computedScale})`,
              transformOrigin: 'top left',
            }}
            className="border-0 bg-transparent"
          />
        </div>
      )}
    </div>
  );
}
