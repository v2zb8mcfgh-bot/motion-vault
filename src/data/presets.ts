import type { DesignAsset } from '../types';

export const PRESET_ASSETS: DesignAsset[] = [
  // 1. Text Animations: Matrix Scramble & Liquid Chrome Text
  {
    id: 'preset-scramble-text',
    title: '矩阵解码金属流光字 (Decrypted Chrome Text)',
    subtitle: '鼠标移入或点击触发矩阵字符逐帧锁定，收敛为银白与烈焰橙高对比金属光泽文字',
    categoryId: 'text-animations',
    tags: ['文字动效', '解码动画', '金属渐变', '交互标题'],
    badge: 'AI Ready',
    createdAt: '2026-12-10T10:00:00Z',
    previewMode: 'html',
    aiSummary:
      '采用字符逐帧随机替换收敛算法（Scramble / Decrypt Text），从左至右逐字锁定目标文本，未锁定字符以半透明烈焰橙（#ff5a43）等宽字体跳动，锁定后呈现 MotionSites 标志性的冰银白至暖金渐变（#ffffff -> #ffeed8 -> #ff5a43），背景为纯净哑光碳黑（#111111）。',
    aiUsageTips: '可让 AI 调整解码帧间隔（speed=30ms）、字符池（glyphs）以及触发方式（onHover 或滚动进入视口自动播放）。',
    dependencies: '零第三方依赖（纯 React Hooks / 原生 JS 均可运行）',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: radial-gradient(circle at 50% 30%, #1f1916 0%, #111111 72%);
    color: #f5f5f5;
    font-family: 'Inter', system-ui, sans-serif;
    height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    cursor: pointer;
    user-select: none;
  }
  .tag {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #ff8a6b;
    background: #1c1c1c;
    border-top: 1px solid #3b3b3b;
    border-right: 1px solid #292929;
    border-bottom: 1px solid #262626;
    border-left: 1px solid #292929;
    padding: 5px 12px;
    border-radius: 999px;
    margin-bottom: 14px;
  }
  .title {
    font-size: clamp(22px, 4.6vw, 38px);
    font-weight: 900;
    letter-spacing: -0.03em;
    font-family: 'JetBrains Mono', monospace;
    text-align: center;
    line-height: 1.15;
  }
  .locked {
    background: linear-gradient(95deg, #ffffff 15%, #ffeed8 58%, #ff5a43 96%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .cipher {
    color: #ff5a43;
    opacity: 0.72;
  }
  .hint {
    margin-top: 16px;
    font-size: 11px;
    color: rgba(255,255,255,0.38);
  }
</style>
</head>
<body>
  <div class="tag">KINETIC TYPE · HOVER TO DECRYPT</div>
  <div id="target" class="title"></div>
  <div class="hint">移入或点击重播字符解码序列</div>
  <script>
    const phrases = ['MOTION SITES AI', 'AWARD GRADE UI', 'LIQUID CHROME'];
    let idx = 0;
    const chars = '!<>-_\\\\/[]{}—=+*^?#01';
    const el = document.getElementById('target');
    let timer = null;

    function scramble(text) {
      let iteration = 0;
      clearInterval(timer);
      timer = setInterval(() => {
        el.innerHTML = text.split('').map((ch, i) => {
          if (ch === ' ') return ' ';
          if (i < iteration) return '<span class="locked">' + ch + '</span>';
          const rand = chars[Math.floor(Math.random() * chars.length)];
          return '<span class="cipher">' + rand + '</span>';
        }).join('');
        if (iteration >= text.length) clearInterval(timer);
        iteration += 0.45;
      }, 30);
    }

    scramble(phrases[0]);
    document.body.addEventListener('mouseenter', () => {
      idx = (idx + 1) % phrases.length;
      scramble(phrases[idx]);
    });
    document.body.addEventListener('click', () => {
      idx = (idx + 1) % phrases.length;
      scramble(phrases[idx]);
    });
  </script>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'DecryptedChromeText.tsx',
        code: `import React, { useState, useEffect, useCallback } from 'react';

interface DecryptedTextProps {
  text: string;
  speed?: number;
  glyphs?: string;
  className?: string;
}

export function DecryptedChromeText({
  text,
  speed = 30,
  glyphs = '!<>-_\\\\/[]{}—=+*^?#01',
  className = '',
}: DecryptedTextProps) {
  const [output, setOutput] = useState<{ char: string; locked: boolean }[]>([]);

  const triggerDecrypt = useCallback(() => {
    let progress = 0;
    const interval = window.setInterval(() => {
      setOutput(
        text.split('').map((ch, index) => {
          if (ch === ' ') return { char: ' ', locked: true };
          if (index < progress) return { char: ch, locked: true };
          return {
            char: glyphs[Math.floor(Math.random() * glyphs.length)],
            locked: false,
          };
        })
      );
      progress += 0.45;
      if (progress >= text.length + 1) window.clearInterval(interval);
    }, speed);
    return () => window.clearInterval(interval);
  }, [text, speed, glyphs]);

  useEffect(() => {
    return triggerDecrypt();
  }, [triggerDecrypt]);

  return (
    <span
      onMouseEnter={triggerDecrypt}
      className={\`inline-block cursor-pointer font-mono font-black tracking-tight \${className}\`}
    >
      {output.map((item, idx) => (
        <span
          key={idx}
          className={
            item.locked
              ? 'bg-gradient-to-r from-white via-[#ffeed8] to-[#ff5a43] bg-clip-text text-transparent'
              : 'text-[#ff5a43]/70'
          }
        >
          {item.char}
        </span>
      ))}
    </span>
  );
}`,
      },
      {
        id: 'html',
        label: 'HTML + JS',
        language: 'html',
        filename: 'decrypted-chrome-text.html',
        code: `<h1 id="decrypt-heading" data-text="MOTION SITES AI"></h1>
<script>
  function runDecrypt(el, speed = 30) {
    const text = el.dataset.text || el.textContent;
    const glyphs = '!<>-_\\\\/[]{}—=+*^?#01';
    let progress = 0;
    const timer = setInterval(() => {
      el.textContent = text
        .split('')
        .map((c, i) => (c === ' ' || i < progress ? c : glyphs[Math.floor(Math.random() * glyphs.length)]))
        .join('');
      if (progress >= text.length) clearInterval(timer);
      progress += 0.45;
    }, speed);
  }
  const heading = document.getElementById('decrypt-heading');
  runDecrypt(heading);
  heading.addEventListener('mouseenter', () => runDecrypt(heading));
</script>`,
      },
    ],
  },

  // 2. Micro-Interactions: Brushed Titanium Spotlight 3D Card
  {
    id: 'preset-spotlight-card',
    title: '拉丝钛金聚光灯 3D 卡片 (Titanium Spotlight Card)',
    subtitle: '实时追踪光标渲染暖琥珀与银白双层金属高光反射，结合顶光 1px 立体边缘与 3D 倾角',
    categoryId: 'micro-interactions',
    tags: ['聚光灯', 'Spotlight', '3D 倾斜', '钛金质感', '卡片交互'],
    badge: 'New',
    createdAt: '2026-12-11T09:00:00Z',
    previewMode: 'html',
    aiSummary:
      '采用 MotionSites 哑光石墨灰容器（#181818）与顶光立体描边（border-top: 1px solid #3b3b3b，其余三边 #282828），监听 mousemove 动态更新 CSS 变量 --x / --y 渲染柔和的暖白/烈焰橙径向金属反光，叠加 ±7deg 空间透视倾斜。',
    aiUsageTips: '适合高端 SaaS 特性卡片、Bento 模块与定价套餐。可调节光斑色彩为冷银白或暖琥珀色。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #111111;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Inter', system-ui, sans-serif;
    perspective: 900px;
    overflow: hidden;
  }
  .card {
    position: relative;
    width: 288px;
    padding: 22px;
    border-radius: 20px;
    background: #181818;
    border-top: 1px solid #3d3d3d;
    border-right: 1px solid #292929;
    border-bottom: 1px solid #242424;
    border-left: 1px solid #292929;
    color: #f5f5f5;
    transition: transform 0.15s ease-out, border-color 0.3s;
    transform-style: preserve-3d;
    overflow: hidden;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
  }
  .card::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(
      280px circle at var(--x, 145px) var(--y, 85px),
      rgba(255, 138, 107, 0.18),
      rgba(255, 255, 255, 0.04) 40%,
      transparent 70%
    );
    pointer-events: none;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #e5e5e5;
    background: #222222;
    border-top: 1px solid #444;
    border-bottom: 1px solid #2c2c2c;
    padding: 4px 10px;
    border-radius: 99px;
    margin-bottom: 14px;
  }
  .dot {
    width: 6px; height: 6px; border-radius: 50%; background: #ff5a43;
    box-shadow: 0 0 8px #ff5a43;
  }
  h3 { font-size: 17px; font-weight: 700; margin-bottom: 7px; letter-spacing: -0.02em; }
  p { font-size: 12.5px; line-height: 1.55; color: #a3a3a3; }
  .footer {
    margin-top: 16px;
    padding-top: 13px;
    border-top: 1px solid #292929;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11.5px;
    color: #f5f5f5;
    font-weight: 600;
  }
  .arrow { color: #ff5a43; }
</style>
</head>
<body>
  <div class="card" id="card">
    <div class="badge"><span class="dot"></span>Titanium Surface</div>
    <h3>拉丝金属聚光卡片</h3>
    <p>移动鼠标感受顶光立体边框、金属表面漫反射与丝滑 3D 视差倾角。</p>
    <div class="footer">
      <span style="color:#8e8e8e;font-weight:500">CSS Vars · 60fps</span>
      <span>Copy Prompt <span class="arrow">→</span></span>
    </div>
  </div>
  <script>
    const card = document.getElementById('card');
    document.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--x', x + 'px');
      card.style.setProperty('--y', y + 'px');
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const rx = ((y - cy) / cy) * -7;
      const ry = ((x - cx) / cx) * 7;
      if (x >= -40 && x <= rect.width + 40 && y >= -40 && y <= rect.height + 40) {
        card.style.transform = \`rotateX(\${rx}deg) rotateY(\${ry}deg)\`;
      } else {
        card.style.transform = 'rotateX(0deg) rotateY(0deg)';
      }
    });
  </script>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'TitaniumSpotlightCard.tsx',
        code: `import React, { useRef, useState } from 'react';

interface SpotlightCardProps {
  children: React.ReactNode;
  spotlightColor?: string;
  className?: string;
}

export function TitaniumSpotlightCard({
  children,
  spotlightColor = 'rgba(255, 120, 80, 0.16)',
  className = '',
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, rx: 0, ry: 0, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y - rect.height / 2) / (rect.height / 2)) * -7;
    const ry = ((x - rect.width / 2) / (rect.width / 2)) * 7;
    setPos({ x, y, rx, ry, active: true });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, rx: 0, ry: 0, active: false }))}
      style={{
        transform: \`perspective(900px) rotateX(\${pos.rx}deg) rotateY(\${pos.ry}deg)\`,
      }}
      className={\`relative overflow-hidden rounded-2xl border border-[#292929] border-t-[#3d3d3d] bg-[#181818] p-6 text-[#f5f5f5] shadow-2xl transition-transform duration-150 ease-out \${className}\`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: \`radial-gradient(300px circle at \${pos.x}px \${pos.y}px, \${spotlightColor}, transparent 68%)\`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}`,
      },
    ],
  },

  // 3. Backgrounds & Shaders: Solar Flare & Deep Cobalt Fluid Canvas
  {
    id: 'preset-aurora-shader',
    title: '日冕暖金与深海蓝流体背景 (Solar & Cobalt Fluid Canvas)',
    subtitle: '电影感 Canvas 多重流体光球混合：熔岩橙、香槟金与冰川蓝在哑光碳黑画布上呼吸交融',
    categoryId: 'backgrounds-shaders',
    tags: ['流体背景', 'Canvas', '电影感暗黑', 'Hero 背景', '3D 氛围'],
    badge: 'AI Ready',
    createdAt: '2026-12-11T12:00:00Z',
    previewMode: 'html',
    aiSummary:
      '基于 HTML5 Canvas 2D screen 滤色混合渲染低频正弦游走光球，配色严选熔岩烈焰橙（#e8400d）、香槟暖金（#f59e0b）与深海电光蓝（#1a40ff），底层为 #0f0f0f 碳黑，叠加建筑感细微网格，复刻 MotionSites 获奖级 3D 首屏氛围。',
    aiUsageTips: '作为 Hero 首屏绝对定位背景层，上方搭配超粗无衬线大写标题与液态银白胶囊按钮。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #0f0f0f; height: 100vh; overflow: hidden; position: relative; font-family: 'Inter', sans-serif; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; filter: blur(38px); }
  .grid {
    position: absolute; inset: 0;
    background-size: 28px 28px;
    background-image: linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px),
                      linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px);
  }
  .overlay {
    position: relative; z-index: 2; height: 100%;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    color: #f5f5f5; text-align: center; padding: 16px;
  }
  .pill {
    font-size: 10px; font-weight: 700; padding: 4px 12px; border-radius: 99px;
    background: rgba(24,24,24,0.75); border: 1px solid rgba(255,255,255,0.16);
    backdrop-filter: blur(10px); margin-bottom: 10px; letter-spacing: 0.12em;
  }
  h2 { font-size: 24px; font-weight: 900; letter-spacing: -0.03em; text-transform: uppercase; }
</style>
</head>
<body>
  <canvas id="c"></canvas>
  <div class="grid"></div>
  <div class="overlay">
    <span class="pill">CINEMATIC FLUID CANVAS</span>
    <h2>Solar &amp; Cobalt Horizon</h2>
  </div>
  <script>
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    let t = 0;
    function resize() {
      canvas.width = window.innerWidth * 0.5;
      canvas.height = window.innerHeight * 0.5;
    }
    resize();
    window.addEventListener('resize', resize);
    const orbs = [
      { color: 'rgba(232, 64, 13, 0.72)', r: 125, sx: 0.013, sy: 0.011, ox: 0.32, oy: 0.42 },
      { color: 'rgba(26, 64, 255, 0.62)', r: 120, sx: 0.011, sy: 0.015, ox: 0.72, oy: 0.48 },
      { color: 'rgba(245, 158, 11, 0.48)', r: 95, sx: 0.017, sy: 0.012, ox: 0.5, oy: 0.62 }
    ];
    function loop() {
      t += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'screen';
      orbs.forEach((o, i) => {
        const x = canvas.width * (o.ox + Math.sin(t * o.sx + i * 2) * 0.25);
        const y = canvas.height * (o.oy + Math.cos(t * o.sy + i) * 0.22);
        const g = ctx.createRadialGradient(x, y, 0, x, y, o.r);
        g.addColorStop(0, o.color);
        g.addColorStop(1, 'rgba(15,15,15,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, o.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'SolarFluidBackground.tsx',
        code: `import React, { useEffect, useRef } from 'react';

export function SolarFluidBackground({ children }: { children?: React.ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let t = 0;
    const resize = () => {
      canvas.width = canvas.offsetWidth * 0.5;
      canvas.height = canvas.offsetHeight * 0.5;
    };
    resize();
    window.addEventListener('resize', resize);

    const orbs = [
      { color: 'rgba(232, 64, 13, 0.72)', r: 150, sx: 0.013, sy: 0.011, ox: 0.32, oy: 0.42 },
      { color: 'rgba(26, 64, 255, 0.62)', r: 145, sx: 0.011, sy: 0.015, ox: 0.72, oy: 0.48 },
      { color: 'rgba(245, 158, 11, 0.48)', r: 115, sx: 0.017, sy: 0.012, ox: 0.5, oy: 0.62 },
    ];

    const render = () => {
      t += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'screen';
      orbs.forEach((o, i) => {
        const x = canvas.width * (o.ox + Math.sin(t * o.sx + i * 2) * 0.25);
        const y = canvas.height * (o.oy + Math.cos(t * o.sy + i) * 0.22);
        const grad = ctx.createRadialGradient(x, y, 0, x, y, o.r);
        grad.addColorStop(0, o.color);
        grad.addColorStop(1, 'rgba(15, 15, 15, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, o.r, 0, Math.PI * 2);
        ctx.fill();
      });
      animId = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="relative overflow-hidden bg-[#0f0f0f]">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full blur-3xl" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}`,
      },
    ],
  },

  // 4. Web Pages: MotionSites Award-Style Editorial SaaS Landing Page
  {
    id: 'preset-saas-hero-page',
    title: 'MotionSites 获奖风产品官网首屏 (Editorial Chrome Hero)',
    subtitle: '碳黑极简顶栏、斜体衬线混排超大标题、液态铬银高光主按钮与立体控制台预览窗',
    categoryId: 'web-pages',
    tags: ['整页设计', 'MotionSites 同款', 'Hero 首屏', '碳黑金属风', '官网模版'],
    badge: 'Pro',
    createdAt: '2026-12-12T08:00:00Z',
    previewMode: 'html',
    aiSummary:
      '原汁原味复刻 MotionSites.ai 视觉架构：#121212 哑光碳黑画布；顶部无边框极简导航 + #262626 胶囊次按钮；主标题采用 font-weight:900 紧凑大写几何无衬线混排斜体强调词 + 冰银至暖橙（#cfdef6 -> #ffeed8 -> #e8400d）发光主词；主 CTA 采用顶边纯白高光的液态银渐变圆胶囊按钮。',
    aiUsageTips: '直接复制给 AI 并替换你的品牌名与三句核心文案，立刻生成极具高级工作室设计感的官网首页。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    background: #121212;
    color: #f5f5f5;
    font-family: 'Inter', system-ui, sans-serif;
    height: 100vh;
    overflow: hidden;
    padding: 28px 48px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
  }
  .nav {
    display: flex; align-items: center; justify-content: space-between;
    width: 100%; max-width: 1120px;
    padding: 8px 12px;
    font-size: 15px;
  }
  .brand { font-weight: 800; font-size: 18px; letter-spacing: -0.03em; display: flex; align-items: center; gap: 10px; }
  .orb { width: 10px; height: 10px; border-radius: 50%; background: #f5f5f5; }
  .links { display: flex; gap: 32px; color: rgba(236,236,236,0.62); }
  .nav-btn { background: #262626; border-top: 1px solid #3d3d3d; color: #ececec; padding: 10px 24px; border-radius: 99px; font-weight: 500; }
  .hero { text-align: center; max-width: 880px; margin-top: 20px; }
  .announce {
    display: inline-block; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.14em;
    color: #e5e5e5; border: 1px solid rgba(255,255,255,0.16);
    padding: 6px 16px; border-radius: 99px; margin-bottom: 20px;
  }
  h1 {
    font-size: 64px;
    font-weight: 900; line-height: 1.02; letter-spacing: -0.035em;
    text-transform: uppercase; color: #f5f5f5;
  }
  h1 em { font-family: Georgia, serif; font-weight: 400; text-transform: lowercase; font-style: italic; color: #d4d4d4; }
  .solar {
    background: radial-gradient(85% 120% at 40% 35%, #dbeafe 0%, #ffeed8 45%, #e85d2a 90%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  p { font-size: 18px; color: #9e9e9e; margin-top: 18px; line-height: 1.5; }
  .actions { display: flex; gap: 16px; justify-content: center; margin-top: 28px; }
  .btn-chrome {
    background: linear-gradient(to top, #cfdef6 20%, #fafafa 82%);
    border: none; border-top: 2px solid #ffffff;
    color: #09090b; padding: 15px 34px; border-radius: 999px; font-size: 16px; font-weight: 700; cursor: pointer;
  }
  .btn-dark {
    background: #202020; border: 1px solid #2c2c2c; border-top-color: #3d3d3d;
    color: #e5e5e5; padding: 15px 30px; border-radius: 999px; font-size: 16px; font-weight: 500; cursor: pointer;
  }
  .mockup {
    width: 100%; max-width: 1040px; height: 220px;
    border-radius: 24px 24px 0 0;
    background: #181818;
    border: 1px solid #2a2a2a;
    border-top: 1px solid #3b3b3b;
    border-bottom: none;
    padding: 20px 28px;
    display: flex; flex-direction: column; gap: 18px;
  }
  .dots { display: flex; gap: 8px; }
  .dots span { width: 11px; height: 11px; border-radius: 50%; background: #333; }
  .bars { display: flex; gap: 16px; flex: 1; align-items: stretch; }
  .bar-card { flex: 1; border-radius: 14px; background: #212121; border-top: 1px solid #333; }
</style>
</head>
<body>
  <nav class="nav">
    <div class="brand"><span class="orb"></span>KINETIC.STUDIO</div>
    <div class="links"><span>Templates</span><span>3D Sites</span><span>Motion</span><span>Pricing</span></div>
    <span class="nav-btn">Sign up</span>
  </nav>
  <section class="hero">
    <span class="announce">Fresh Drops Everyday</span>
    <h1>UNLOCK <em>your</em> AI<br/>DESIGN <span class="solar">SUPERPOWERS</span></h1>
    <p>Build award-winning animated interfaces in minutes with copy-paste motion architecture.</p>
    <div class="actions">
      <button class="btn-chrome">Launch Studio →</button>
      <button class="btn-dark">Browse Prompts</button>
    </div>
  </section>
  <div class="mockup">
    <div class="dots"><span></span><span></span><span></span></div>
    <div class="bars"><div class="bar-card"></div><div class="bar-card"></div><div class="bar-card"></div></div>
  </div>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'EditorialChromeHero.tsx',
        code: `import React from 'react';

export function EditorialChromeHero() {
  return (
    <div className="min-h-screen bg-[#121212] text-[#f5f5f5]">
      {/* Minimal Topbar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5 text-base font-extrabold tracking-tight">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5a43]" />
          <span>KINETIC.STUDIO</span>
        </div>
        <nav className="hidden items-center gap-7 text-sm text-[#ececec]/65 md:flex">
          <a href="#sites" className="hover:text-[#ececec] transition">Sites</a>
          <a href="#3d" className="hover:text-[#ececec] transition">3D & Motion</a>
          <a href="#pricing" className="hover:text-[#ececec] transition">Pricing</a>
        </nav>
        <button className="rounded-full border border-[#2a2a2a] border-t-[#3d3d3d] bg-[#262626] px-5 py-2 text-sm font-medium text-[#ececec] hover:bg-[#2e2e2e] transition">
          Get Access
        </button>
      </header>

      {/* Editorial Display Hero */}
      <main className="mx-auto flex max-w-4xl flex-col items-center px-6 pt-16 pb-14 text-center">
        <span className="mb-4 rounded-full border border-[#e8400d]/45 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#ffbc9a]">
          Fresh Drops Everyday
        </span>
        <h1 className="text-5xl font-black uppercase leading-[0.96] tracking-[-0.035em] sm:text-7xl">
          UNLOCK <em className="font-serif font-normal lowercase italic text-neutral-300">your</em> AI
          <br />
          DESIGN{' '}
          <span className="bg-[radial-gradient(85%_120%_at_40%_35%,#dbeafe_0%,#ffeed8_45%,#e8400d_90%)] bg-clip-text text-transparent">
            SUPERPOWERS
          </span>
        </h1>
        <p className="mt-5 max-w-md text-base font-medium text-[#ababab]">
          Stop guessing prompts from scratch. Ship award-grade animated web experiences in minutes.
        </p>
        <div className="mt-8 flex items-center gap-3">
          <button className="h-13 rounded-full border-t-2 border-white bg-gradient-to-t from-[#cfdef6] to-[#fafafa] px-8 text-base font-semibold text-[#09090b] transition hover:opacity-95">
            Go Unlimited →
          </button>
          <button className="h-13 rounded-full border border-[#2a2a2a] border-t-[#3b3b3b] bg-[#202020] px-7 text-base font-medium text-white/80 hover:text-white transition">
            Explore Gallery
          </button>
        </div>
      </main>
    </div>
  );
}`,
      },
    ],
  },

  // 5. Sections & Bento: Carbon Industrial Bento Grid
  {
    id: 'preset-magic-bento',
    title: '工业碳黑模块化便当盒 (Carbon Modular Bento)',
    subtitle: '非对称 3 列工业仪表风 Bento 布局，采用顶光 1px 立体灰卡片与翡翠绿/琥珀橙实时状态条',
    categoryId: 'sections-bento',
    tags: ['Bento Grid', '区块布局', '工业极简', '响应式网格'],
    badge: 'AI Ready',
    createdAt: '2026-12-12T10:30:00Z',
    previewMode: 'html',
    aiSummary:
      '工业极简 Bento Grid 布局：画布采用 #121212 中性黑，卡片使用 #191919 搭配顶边高光 #3a3a3a 营造精密铝合金模块触感，数据高亮采用高可读性的翡翠绿（#34d399）与烈焰橙（#ff5a43）渐变进度条，完全摒弃廉价彩色背景。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #121212; color: #f5f5f5; font-family: 'Inter', sans-serif;
    height: 100vh; display: flex; align-items: center; justify-content: center; padding: 14px;
  }
  .bento {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    width: 100%;
    max-width: 440px;
  }
  .box {
    background: #191919;
    border: 1px solid #292929;
    border-top: 1px solid #3b3b3b;
    border-radius: 16px;
    padding: 13px;
    transition: all 0.2s ease;
  }
  .box:hover {
    background: #1f1f1f;
    border-top-color: #525252;
    transform: translateY(-2px);
  }
  .span-2 { grid-column: span 2; }
  .kicker { font-size: 9.5px; color: #a3a3a3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
  .title { font-size: 13px; font-weight: 700; margin-top: 4px; color: #f5f5f5; }
  .desc { font-size: 11px; color: #8a8a8a; margin-top: 3px; }
  .stat { font-size: 22px; font-weight: 800; color: #34d399; margin-top: 8px; font-family: monospace; }
  .meter { height: 5px; border-radius: 99px; background: #262626; margin-top: 11px; overflow: hidden; }
  .fill { height: 100%; width: 78%; background: linear-gradient(90deg, #ff5a43, #fbbf24); border-radius: 99px; animation: pulse 2.2s infinite alternate; }
  @keyframes pulse { from { width: 62%; } to { width: 92%; } }
</style>
</head>
<body>
  <div class="bento">
    <div class="box span-2">
      <div class="kicker" style="color:#ff7849">AI Context Engine</div>
      <div class="title">一键封装设计规范与源码喂给 AI</div>
      <div class="desc">精准保留色彩 Token、顶光边框细节与动效阻尼参数。</div>
      <div class="meter"><div class="fill"></div></div>
    </div>
    <div class="box">
      <div class="kicker">Motion</div>
      <div class="stat">60fps</div>
      <div class="desc">硬件加速</div>
    </div>
    <div class="box">
      <div class="kicker">Surface</div>
      <div class="title">哑光碳黑</div>
      <div class="desc">1px 顶光雕塑感</div>
    </div>
    <div class="box span-2">
      <div class="kicker">Universal Vault</div>
      <div class="title">支持网页 / 动效 / SVG 图标 / 视频素材</div>
      <div class="desc">拖拽即可持久化存入本地磁盘目录</div>
    </div>
  </div>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'CarbonBentoGrid.tsx',
        code: `import React from 'react';

export function CarbonBentoGrid() {
  return (
    <section className="mx-auto grid max-w-5xl grid-cols-1 gap-3.5 p-6 md:grid-cols-3">
      <div className="rounded-2xl border border-[#292929] border-t-[#3b3b3b] bg-[#191919] p-6 transition hover:-translate-y-0.5 hover:bg-[#1f1f1f] md:col-span-2">
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#ff5a43]">Architecture</span>
        <h3 className="mt-2 text-lg font-bold text-[#f5f5f5]">工业级碳黑模块化 Bento 网格</h3>
        <p className="mt-1 text-sm text-[#9e9e9e]">利用顶边 1px 亮光与三边暗线的微差对比，无需杂乱彩色即可塑造高级立体边界。</p>
      </div>

      <div className="rounded-2xl border border-[#292929] border-t-[#3b3b3b] bg-[#191919] p-6 transition hover:-translate-y-0.5 hover:bg-[#1f1f1f]">
        <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">Frame Rate</span>
        <div className="mt-3 font-mono text-4xl font-extrabold text-emerald-400">60 FPS</div>
        <p className="mt-1 text-xs text-[#8e8e8e]">纯 GPU 复合层变换动画</p>
      </div>

      <div className="rounded-2xl border border-[#292929] border-t-[#3b3b3b] bg-[#191919] p-6 transition hover:-translate-y-0.5 hover:bg-[#1f1f1f]">
        <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Material</span>
        <h3 className="mt-2 text-base font-bold text-[#f5f5f5]">拉丝石墨质感</h3>
        <p className="mt-1 text-xs text-[#8e8e8e]">#121212 画布与 #191919 容器</p>
      </div>

      <div className="rounded-2xl border border-[#292929] border-t-[#3b3b3b] bg-[#191919] p-6 transition hover:-translate-y-0.5 hover:bg-[#1f1f1f] md:col-span-2">
        <span className="text-[11px] font-bold uppercase tracking-widest text-sky-400">AI Handoff</span>
        <h3 className="mt-2 text-lg font-bold text-[#f5f5f5]">无缝衔接 Cursor / Claude / Bolt</h3>
        <p className="mt-1 text-sm text-[#9e9e9e]">结构化打包布局规则与色彩参数，一次粘贴生成获奖级页面。</p>
      </div>
    </section>
  );
}`,
      },
    ],
  },

  // 6. Nav & Menus: Graphite & Chrome Magnification Floating Dock
  {
    id: 'preset-floating-dock',
    title: '石墨金属高斯缩放悬浮栏 (Graphite Floating Dock)',
    subtitle: '基于光标距离实时插值相邻按钮缩放尺寸，搭配磨砂深灰底座与顶边金属高光',
    categoryId: 'nav-menus',
    tags: ['Dock 导航', '高斯缩放', 'macOS 风格', '底部悬浮栏'],
    badge: 'New',
    createdAt: '2026-12-12T13:00:00Z',
    previewMode: 'html',
    aiSummary:
      '极简石墨风 macOS 悬浮 Dock：底座采用 rgba(24,24,24,0.85) + backdrop-filter: blur(16px) 与顶光边框 #3d3d3d，内部每个图标块采用 #242424 金属灰渐变，鼠标滑过时平滑放大中心及两侧相邻图标（42px -> 64px），悬停点亮白色高光边框。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: radial-gradient(circle at 50% 85%, #222222, #111111 70%);
    height: 100vh; display: flex; flex-direction: column;
    align-items: center; justify-content: center; font-family: 'Inter', sans-serif; color: #f5f5f5;
  }
  .label { font-size: 11px; color: #8a8a8a; margin-bottom: 26px; }
  .dock {
    display: flex; align-items: flex-end; gap: 10px;
    height: 66px; padding: 10px 16px;
    background: rgba(24, 24, 24, 0.85);
    border: 1px solid #2b2b2b;
    border-top: 1px solid #404040;
    border-radius: 22px;
    backdrop-filter: blur(16px);
    box-shadow: 0 20px 50px rgba(0,0,0,0.65);
  }
  .item {
    width: 42px; height: 42px;
    border-radius: 13px;
    background: linear-gradient(180deg, #2d2d2d, #1e1e1e);
    border: 1px solid #333;
    border-top-color: #4a4a4a;
    display: flex; align-items: center; justify-content: center;
    font-size: 17px; cursor: pointer;
    transition: width 0.12s ease-out, height 0.12s ease-out, border-color 0.2s;
  }
  .item:hover { border-color: #f5f5f5; box-shadow: 0 8px 20px rgba(0,0,0,0.5); }
</style>
</head>
<body>
  <div class="label">掠过 Dock 图标体验物理邻近联动放大</div>
  <div class="dock" id="dock">
    <div class="item">⌘</div>
    <div class="item">✦</div>
    <div class="item">◈</div>
    <div class="item">⚡</div>
    <div class="item">▣</div>
    <div class="item">↗</div>
  </div>
  <script>
    const dock = document.getElementById('dock');
    const items = Array.from(dock.querySelectorAll('.item'));
    dock.addEventListener('mousemove', (e) => {
      items.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const dist = Math.abs(e.clientX - center);
        const scale = Math.max(1, 1.52 - dist / 150);
        const size = Math.round(42 * scale);
        el.style.width = size + 'px';
        el.style.height = size + 'px';
      });
    });
    dock.addEventListener('mouseleave', () => {
      items.forEach((el) => {
        el.style.width = '42px';
        el.style.height = '42px';
      });
    });
  </script>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'GraphiteFloatingDock.tsx',
        code: `import React, { useRef, useState } from 'react';

export interface DockItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
}

export function GraphiteFloatingDock({ items }: { items: DockItem[] }) {
  const [mouseX, setMouseX] = useState<number | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  return (
    <div
      onMouseMove={(e) => setMouseX(e.clientX)}
      onMouseLeave={() => setMouseX(null)}
      className="inline-flex h-16 items-end gap-2.5 rounded-2xl border border-[#2b2b2b] border-t-[#404040] bg-[#181818]/85 px-4 py-2.5 shadow-2xl backdrop-blur-xl"
    >
      {items.map((item, i) => {
        let size = 42;
        const el = refs.current[i];
        if (mouseX !== null && el) {
          const rect = el.getBoundingClientRect();
          const dist = Math.abs(mouseX - (rect.left + rect.width / 2));
          const scale = Math.max(1, 1.52 - dist / 150);
          size = Math.round(42 * scale);
        }
        return (
          <button
            key={item.id}
            ref={(node) => { refs.current[i] = node; }}
            onClick={item.onClick}
            title={item.label}
            style={{ width: size, height: size }}
            className="flex items-center justify-center rounded-xl border border-[#333] border-t-[#4a4a4a] bg-gradient-to-b from-[#2d2d2d] to-[#1e1e1e] text-[#f5f5f5] transition-[width,height] duration-100 ease-out hover:border-white"
          >
            {item.icon}
          </button>
        );
      })}
    </div>
  );
}`,
      },
    ],
  },

  // 7. Animations & Loaders: Precision Gyroscope Solar Orbit Loader
  {
    id: 'preset-orbital-loader',
    title: '精密陀螺仪星轨加载器 (Gyroscope Solar Loader)',
    subtitle: '三维斜交金属银与烈焰橙双环轨道旋转 + 暖金能量核呼吸，零 JS 纯 CSS 硬件加速',
    categoryId: 'keyframe-animations',
    tags: ['加载动画', 'Loader', '陀螺仪', 'CSS Keyframes', '纯 CSS'],
    badge: 'AI Ready',
    createdAt: '2026-12-12T15:00:00Z',
    previewMode: 'html',
    aiSummary:
      '零 JS 纯 CSS 3D 陀螺仪加载动效：三层斜交椭圆轨道分别采用烈焰橙（#ff5a43）、冰川蓝（#38bdf8）与液态银（#f5f5f5）高光旋转，中心悬浮暖白金属核，适合 AI 渲染等待态或 3D 场景加载页。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #111111; height: 100vh;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    font-family: 'Inter', sans-serif; color: #a3a3a3;
  }
  .scene {
    position: relative; width: 92px; height: 92px;
    perspective: 600px; display: flex; align-items: center; justify-content: center;
  }
  .core {
    width: 18px; height: 18px; border-radius: 50%;
    background: radial-gradient(circle, #ffffff 15%, #ffbc9a 55%, #ff5a43 100%);
    box-shadow: 0 0 22px rgba(255, 90, 67, 0.8), 0 0 42px rgba(255, 188, 154, 0.35);
    animation: breathe 1.8s ease-in-out infinite alternate;
  }
  .ring {
    position: absolute; inset: 0; border-radius: 50%;
    border: 2px solid transparent;
  }
  .r1 { border-top-color: #ff5a43; border-right-color: rgba(255,90,67,0.3); animation: spin1 1.8s linear infinite; }
  .r2 { border-top-color: #f5f5f5; border-left-color: rgba(255,255,255,0.25); animation: spin2 2.2s linear infinite; }
  .r3 { border-top-color: #38bdf8; animation: spin3 2.6s linear infinite; }
  @keyframes breathe { from { transform: scale(0.86); } to { transform: scale(1.16); } }
  @keyframes spin1 {
    from { transform: rotateX(66deg) rotateY(15deg) rotateZ(0deg); }
    to   { transform: rotateX(66deg) rotateY(15deg) rotateZ(360deg); }
  }
  @keyframes spin2 {
    from { transform: rotateX(66deg) rotateY(-55deg) rotateZ(0deg); }
    to   { transform: rotateX(66deg) rotateY(-55deg) rotateZ(360deg); }
  }
  @keyframes spin3 {
    from { transform: rotateX(66deg) rotateY(60deg) rotateZ(360deg); }
    to   { transform: rotateX(66deg) rotateY(60deg) rotateZ(0deg); }
  }
  .txt { margin-top: 18px; font-size: 10px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: #8e8e8e; }
</style>
</head>
<body>
  <div class="scene">
    <div class="ring r1"></div>
    <div class="ring r2"></div>
    <div class="ring r3"></div>
    <div class="core"></div>
  </div>
  <div class="txt">Rendering Scene...</div>
</body>
</html>`,
    codeVariants: [
      {
        id: 'css',
        label: 'HTML + 纯 CSS Keyframes',
        language: 'html',
        filename: 'gyroscope-loader.html',
        code: `<div class="gyro-loader">
  <span class="ring r1"></span>
  <span class="ring r2"></span>
  <span class="ring r3"></span>
  <span class="core"></span>
</div>

<style>
.gyro-loader {
  position: relative;
  width: 92px;
  height: 92px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.gyro-loader .core {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: radial-gradient(circle, #fff 15%, #ffbc9a 55%, #ff5a43 100%);
  box-shadow: 0 0 22px rgba(255, 90, 67, 0.8);
  animation: g-breathe 1.8s ease-in-out infinite alternate;
}
.gyro-loader .ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid transparent;
}
.gyro-loader .r1 { border-top-color: #ff5a43; animation: g-spin1 1.8s linear infinite; }
.gyro-loader .r2 { border-top-color: #f5f5f5; animation: g-spin2 2.2s linear infinite; }
.gyro-loader .r3 { border-top-color: #38bdf8; animation: g-spin3 2.6s linear infinite; }
@keyframes g-breathe { from { transform: scale(0.86); } to { transform: scale(1.16); } }
@keyframes g-spin1 {
  from { transform: rotateX(66deg) rotateY(15deg) rotateZ(0deg); }
  to   { transform: rotateX(66deg) rotateY(15deg) rotateZ(360deg); }
}
@keyframes g-spin2 {
  from { transform: rotateX(66deg) rotateY(-55deg) rotateZ(0deg); }
  to   { transform: rotateX(66deg) rotateY(-55deg) rotateZ(360deg); }
}
@keyframes g-spin3 {
  from { transform: rotateX(66deg) rotateY(60deg) rotateZ(360deg); }
  to   { transform: rotateX(66deg) rotateY(60deg) rotateZ(0deg); }
}
</style>`,
      },
    ],
  },

  // 8. UI Components: Liquid Chrome & Solar Beam CTA Buttons
  {
    id: 'preset-border-beam-cta',
    title: '液态铬银与熔岩流光按钮组 (Chrome & Solar Beam CTA)',
    subtitle: '含 MotionSites 同款顶边高光银白主按钮 + 360° 暖金银白流光环绕胶囊按钮',
    categoryId: 'ui-components',
    tags: ['流光按钮', 'Border Beam', '液态铬银', 'CTA 按钮'],
    badge: 'AI Ready',
    createdAt: '2026-12-13T09:00:00Z',
    previewMode: 'html',
    aiSummary:
      '两组高转化工业风主按钮：第一枚为 MotionSites 招牌液态冰银胶囊（linear-gradient(to top, #cfdef6, #fafafa) + 2px 纯白顶边高光）；第二枚采用旋转 conic-gradient 锥形光束沿碳黑胶囊边缘 360° 巡航（暖橙 #ff5a43 -> 纯白 #ffffff）。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #121212; height: 100vh;
    display: flex; flex-direction: column; gap: 14px;
    align-items: center; justify-content: center;
    font-family: 'Inter', sans-serif;
  }
  .chrome-btn {
    padding: 11px 26px;
    border-radius: 999px;
    border: none;
    border-top: 2px solid #ffffff;
    background-image: linear-gradient(to top, rgb(207, 222, 246) 20%, rgb(252, 252, 252) 82%);
    color: #09090b;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 8px 25px rgba(0,0,0,0.45);
    transition: transform 0.18s, filter 0.18s;
  }
  .chrome-btn:hover { transform: translateY(-1px); filter: brightness(1.03); }
  .beam-btn {
    position: relative;
    display: inline-flex;
    padding: 1.5px;
    border-radius: 999px;
    overflow: hidden;
    background: #262626;
    cursor: pointer;
    border: none;
    transition: transform 0.2s;
  }
  .beam-btn:hover { transform: scale(1.03); }
  .beam-btn::before {
    content: '';
    position: absolute;
    inset: -160%;
    background: conic-gradient(from 0deg, transparent 68%, #ff5a43 85%, #ffeed8 95%, #ffffff 100%);
    animation: rotateBeam 2.8s linear infinite;
  }
  .inner {
    position: relative; z-index: 1;
    display: inline-flex; align-items: center; gap: 8px;
    padding: 9px 22px; border-radius: 999px;
    background: #171717; color: #f5f5f5;
    font-size: 12.5px; font-weight: 600;
  }
  .spark { color: #ff5a43; }
  @keyframes rotateBeam { to { transform: rotate(360deg); } }
</style>
</head>
<body>
  <button class="chrome-btn">Go Unlimited →</button>
  <button class="beam-btn">
    <span class="inner"><span class="spark">✦</span> Copy AI Design Prompt</span>
  </button>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'MotionCtaButtons.tsx',
        code: `import React from 'react';

export function LiquidChromeButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={\`inline-flex items-center justify-center gap-1.5 rounded-full border-t-2 border-white bg-gradient-to-t from-[#cfdef6] to-[#fafafa] px-7 py-3 text-sm font-bold text-[#09090b] shadow-xl transition hover:-translate-y-0.5 hover:brightness-105 \${className}\`}
    >
      {children}
    </button>
  );
}

export function SolarBeamButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={\`relative inline-flex overflow-hidden rounded-full bg-[#262626] p-[1.5px] transition hover:scale-[1.03] \${className}\`}
    >
      <span className="absolute inset-[-200%] animate-[spin_2.8s_linear_infinite] bg-[conic-gradient(from_0deg,transparent_68%,#ff5a43_85%,#ffeed8_95%,#ffffff_100%)]" />
      <span className="relative z-10 inline-flex items-center gap-2 rounded-full bg-[#171717] px-6 py-2.5 text-sm font-semibold text-[#f5f5f5]">
        {children}
      </span>
    </button>
  );
}`,
      },
    ],
  },

  // 9. Icons & SVGs: Precision Industrial Dual-Tone Vector Icon Pack
  {
    id: 'preset-ai-neon-icons',
    title: '工业精密双色矢量图标集 (Precision Studio Icons)',
    subtitle: '一套 6 枚 24×24 像素级对齐双色 SVG 图标，支持在线自由换色、缩放与单枚独立复制',
    categoryId: 'icons-svg',
    tags: ['SVG 图标', 'Icon 图标集', '双色图标', '工业设计', '矢量素材'],
    badge: 'New',
    createdAt: '2026-12-13T11:00:00Z',
    previewMode: 'svg',
    aiSummary:
      '24x24 标准网格双色线性矢量图标集（1.75px 圆头描边 stroke-linecap="round"，主线条采用 currentColor，次级体块层采用 0.2 透明度同色系半透明填充），线条克制干练，适配高端碳黑仪表盘与现代工具栏。',
    aiUsageTips: '复制给 AI 后可输入“请完全沿用这套 SVG 的 24x24 网格、1.75px 线宽与 0.2 透明度双色填充规范，再帮我画【搜索、下载、图层】3 个图标”，即可扩展整套风格统一的图标。',
    svgContent: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 3L14.4 8.6L20 11L14.4 13.4L12 19L9.6 13.4L4 11L9.6 8.6L12 3Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
  <path d="M19 3V7M17 5H21M5 17V20M3.5 18.5H6.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
</svg>`,
    svgItems: [
      {
        id: 'ai-spark',
        name: '智能星芒 (AI Spark)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 3L14.4 8.6L20 11L14.4 13.4L12 19L9.6 13.4L4 11L9.6 8.6L12 3Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
  <path d="M19 3V7M17 5H21M5 17V20M3.5 18.5H6.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
</svg>`,
      },
      {
        id: 'motion-wave',
        name: '缓动曲线 (Easing Curve)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="5" cy="18" r="2.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.75"/>
  <circle cx="19" cy="6" r="2.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.75"/>
  <path d="M7.5 18C13 18 11 6 16.5 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
  <path d="M5 6H10M14 18H19" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 2"/>
</svg>`,
      },
      {
        id: 'layers-stack',
        name: '三维图层 (3D Stack)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 3L21 8L12 13L3 8L12 3Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
  <path d="M3 12.5L12 17.5L21 12.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M3 16.8L12 21.5L21 16.8" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
      },
      {
        id: 'code-portal',
        name: '代码终端 (Code Terminal)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="3" y="4" width="18" height="16" rx="4" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.75"/>
  <path d="M9.5 9.5L7 12L9.5 14.5M14.5 9.5L17 12L14.5 14.5M13 8.5L11 15.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
      },
      {
        id: 'shader-prism',
        name: '几何棱镜 (Prism Mesh)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 3L21 19H3L12 3Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
  <path d="M12 3V19" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`,
      },
      {
        id: 'prompt-chip',
        name: '算力核心 (Compute Core)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.75"/>
  <rect x="9.5" y="9.5" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/>
  <path d="M9 3V6M15 3V6M9 18V21M15 18V21M3 9H6M3 15H6M18 9H21M18 15H21" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
</svg>`,
      },
    ],
    codeVariants: [
      {
        id: 'svg',
        label: 'SVG 矢量源码包',
        language: 'svg',
        filename: 'precision-studio-icons.svg',
        code: `<!-- 1. AI Spark -->
<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 3L14.4 8.6L20 11L14.4 13.4L12 19L9.6 13.4L4 11L9.6 8.6L12 3Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
  <path d="M19 3V7M17 5H21M5 17V20M3.5 18.5H6.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
</svg>

<!-- 2. Easing Curve -->
<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="5" cy="18" r="2.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.75"/>
  <circle cx="19" cy="6" r="2.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.75"/>
  <path d="M7.5 18C13 18 11 6 16.5 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
</svg>`,
      },
      {
        id: 'tsx',
        label: 'React Icon 组件 (TSX)',
        language: 'tsx',
        filename: 'StudioIcons.tsx',
        code: `import React from 'react';

export function StudioSparkIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" width="24" height="24" {...props}>
      <path
        d="M12 3L14.4 8.6L20 11L14.4 13.4L12 19L9.6 13.4L4 11L9.6 8.6L12 3Z"
        fill="currentColor"
        fillOpacity={0.2}
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
      <path
        d="M19 3V7M17 5H21M5 17V20M3.5 18.5H6.5"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
      />
    </svg>
  );
}`,
      },
    ],
  },

  // 10. Visual & 3D Assets: Frosted Glass & Solar Amber 3D Sculpture
  {
    id: 'preset-holo-glass-orb',
    title: '磨砂晶体与暖阳折射几何素材 (Frosted Solar Prism)',
    subtitle: '纯 CSS 合成的 3D 悬浮磨砂玻璃立方圆盘，折射后方游走的熔岩橙与冰川蓝光球',
    categoryId: 'visual-3d-assets',
    tags: ['3D 视觉素材', '磨砂玻璃', '折射光影', '零图片素材'],
    badge: 'Pro',
    createdAt: '2026-12-13T14:00:00Z',
    previewMode: 'html',
    aiSummary:
      '利用多层内高光阴影（inset box-shadow）模拟高折射磨砂亚克力边缘，背景放置缓慢呼吸漂移的暖阳橙金（#ff5a43 -> #f59e0b）与冰川蓝（#0ea5e9 -> #1a40ff）双光球，前方覆盖 backdrop-filter: blur(18px) 半透明几何块。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #111111; height: 100vh;
    display: flex; align-items: center; justify-content: center; overflow: hidden;
  }
  .stage { position: relative; width: 180px; height: 180px; display: flex; align-items: center; justify-content: center; }
  .blob1 {
    position: absolute; width: 92px; height: 92px; border-radius: 50%;
    background: linear-gradient(135deg, #ff5a43, #f59e0b);
    top: 16px; left: 14px;
    animation: drift 4s ease-in-out infinite alternate;
  }
  .blob2 {
    position: absolute; width: 82px; height: 82px; border-radius: 50%;
    background: linear-gradient(135deg, #38bdf8, #1a40ff);
    bottom: 18px; right: 14px;
    animation: drift 4s ease-in-out infinite alternate-reverse;
  }
  .glass-sphere {
    position: relative; z-index: 2;
    width: 118px; height: 118px; border-radius: 30px;
    transform: rotate(15deg);
    background: rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid rgba(255, 255, 255, 0.24);
    box-shadow:
      inset 0 2px 12px rgba(255,255,255,0.38),
      inset 0 -8px 20px rgba(255,90,67,0.22),
      0 24px 48px rgba(0,0,0,0.65);
    animation: floatGlass 3.6s ease-in-out infinite alternate;
  }
  @keyframes drift {
    from { transform: translate(-8px, -6px) scale(0.95); }
    to { transform: translate(10px, 8px) scale(1.08); }
  }
  @keyframes floatGlass {
    from { transform: rotate(12deg) translateY(4px); }
    to { transform: rotate(18deg) translateY(-6px); }
  }
</style>
</head>
<body>
  <div class="stage">
    <div class="blob1"></div>
    <div class="blob2"></div>
    <div class="glass-sphere"></div>
  </div>
</body>
</html>`,
    codeVariants: [
      {
        id: 'html',
        label: 'HTML + CSS 3D 玻璃折射素材',
        language: 'html',
        filename: 'frosted-solar-prism.html',
        code: `<div class="prism-stage">
  <div class="prism-blob-solar"></div>
  <div class="prism-blob-cobalt"></div>
  <div class="prism-glass"></div>
</div>

<style>
.prism-stage {
  position: relative;
  width: 200px;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.prism-blob-solar {
  position: absolute;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff5a43, #f59e0b);
  top: 18px;
  left: 16px;
}
.prism-blob-cobalt {
  position: absolute;
  width: 88px;
  height: 88px;
  border-radius: 50%;
  background: linear-gradient(135deg, #38bdf8, #1a40ff);
  bottom: 20px;
  right: 16px;
}
.prism-glass {
  position: relative;
  z-index: 2;
  width: 124px;
  height: 124px;
  border-radius: 30px;
  transform: rotate(15deg);
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow:
    inset 0 2px 12px rgba(255, 255, 255, 0.38),
    inset 0 -8px 20px rgba(255, 90, 67, 0.22),
    0 24px 48px rgba(0, 0, 0, 0.65);
}
</style>`,
      },
    ],
  },

  // 11. Design Tokens: MotionSites Matte Carbon & Liquid Chrome Theme System
  {
    id: 'preset-obsidian-tokens',
    title: 'MotionSites 碳黑与液态铬银配色规范 (Carbon & Chrome Tokens)',
    subtitle: '纯净无紫色的中性石墨暗黑层级、顶光 1px 立体灰边框、银白高对比 CTA 与烈焰橙点缀规范',
    categoryId: 'design-tokens',
    tags: ['MotionSites 配色', 'Design Tokens', 'CSS 变量', '碳黑主题', '无紫色'],
    badge: 'AI Ready',
    createdAt: '2026-12-13T16:00:00Z',
    previewMode: 'tokens',
    aiSummary:
      '提炼自 MotionSites.ai 的工业级无紫色暗黑配色系统：完全采用零色偏纯中性碳黑画布（#121212 -> #171717 -> #202020 逐级抬升），胶囊与卡片采用顶部高光描边（#3b3b3b）+ 侧底暗边（#2a2a2a）塑造物理微凸质感，主行动点采用 #f5f5f5 冰银白反差色，局部点缀烈焰橙（#ff5a43）与电光钴蓝（#1a40ff）。',
    aiUsageTips: '开新项目时先把这套 CSS 变量喂给 AI，明确要求禁止使用默认蓝紫渐变，AI 输出的界面立刻拥有高级工业设计工作室质感！',
    tokenColors: [
      { name: 'Matte Carbon', variable: '--bg-background', value: '#121212', usage: '全局中性碳黑画布' },
      { name: 'Graphite Panel', variable: '--bg-sidebar', value: '#171717', usage: '侧边栏与一级容器' },
      { name: 'Tactile Pill', variable: '--bg-pill', value: '#202020', usage: '胶囊开关与悬浮卡片' },
      { name: 'Chrome White', variable: '--fg-primary', value: '#f5f5f5', usage: '主标题与高反差银白按钮' },
      { name: 'Solar Flame', variable: '--accent-flame', value: '#ff5a43', usage: '视觉焦点与暖调能量点缀' },
      { name: 'Electric Cobalt', variable: '--accent-cobalt', value: '#1a40ff', usage: '科技蓝高亮与选中环' },
    ],
    codeVariants: [
      {
        id: 'css',
        label: 'MotionSites CSS Variables 规范',
        language: 'css',
        filename: 'motionsites-carbon-tokens.css',
        code: `:root {
  /* 纯中性碳黑背景层级 (0% 紫色倾向) */
  --background: #121212;
  --sidebar-background: #171717;
  --surface-card: #191919;
  --surface-pill: #202020;
  --surface-elevated: #292929;

  /* 物理顶光 1px 立体边框 */
  --border-top-highlight: #3b3b3b;
  --border-subtle: #2a2a2a;

  /* 高对比排印层级 */
  --foreground: #f5f5f5;
  --muted-foreground: #ababab;

  /* 核心强调色：液态银、烈焰橙、电光钴蓝 */
  --cta-chrome: linear-gradient(to top, #cfdef6 20%, #fafafa 80%);
  --accent-flame: #ff5a43;
  --accent-cobalt: #1a40ff;
}`,
      },
    ],
  },

  // 12. Text Animations: Editorial Serif & Sans Blur Split Reveal
  {
    id: 'preset-blur-split-text',
    title: '社论风逐字模糊弹性标题 (Editorial Blur Reveal)',
    subtitle: '每个字符沿弹簧贝塞尔曲线由高斯模糊向上聚焦落位，支持无衬线与斜体衬线混排',
    categoryId: 'text-animations',
    tags: ['Split Text', '模糊渐显', '弹簧曲线', '开场大标题'],
    badge: 'New',
    createdAt: '2026-12-13T17:00:00Z',
    previewMode: 'html',
    aiSummary:
      '将大标题拆分为独立字符节点，按 36ms 递增延迟交错执行模糊上浮聚焦（filter: blur(12px) + translateY(20px) -> 清晰归位），使用 cubic-bezier(0.16, 1, 0.3, 1) 物理缓动，呈现杂志社论级开场质感。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #121212; color: #f5f5f5; height: 100vh;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    font-family: 'Inter', sans-serif; cursor: pointer;
  }
  .line { display: flex; flex-wrap: wrap; justify-content: center; font-size: clamp(22px, 4.4vw, 35px); font-weight: 900; letter-spacing: -0.035em; text-transform: uppercase; }
  .ch {
    display: inline-block;
    opacity: 0;
    filter: blur(12px);
    transform: translateY(20px) scale(0.92);
    animation: reveal 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  .ch.accent { color: #ff5a43; }
  @keyframes reveal {
    to { opacity: 1; filter: blur(0); transform: translateY(0) scale(1); }
  }
  .sub { margin-top: 14px; font-size: 11px; color: #7c7c7c; }
</style>
</head>
<body>
  <div id="box" class="line"></div>
  <div class="sub">点击画面重播逐字模糊弹性入场</div>
  <script>
    const box = document.getElementById('box');
    const str = 'MOTION CRAFT 2026';
    function play() {
      box.innerHTML = '';
      str.split('').forEach((c, i) => {
        const s = document.createElement('span');
        s.className = i >= 13 ? 'ch accent' : 'ch';
        s.style.animationDelay = (i * 36) + 'ms';
        s.innerHTML = c === ' ' ? '&nbsp;' : c;
        box.appendChild(s);
      });
    }
    play();
    document.body.addEventListener('click', play);
  </script>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'EditorialBlurText.tsx',
        code: `import React from 'react';

export function EditorialBlurText({ text, delayStep = 36 }: { text: string; delayStep?: number }) {
  return (
    <h2 className="inline-flex flex-wrap text-4xl font-black uppercase tracking-tight text-[#f5f5f5]">
      {text.split('').map((char, idx) => (
        <span
          key={idx}
          style={{ animationDelay: \`\${idx * delayStep}ms\` }}
          className="inline-block opacity-0 animate-[blurReveal_0.75s_cubic-bezier(0.16,1,0.3,1)_forwards]"
        >
          {char === ' ' ? '\\u00A0' : char}
        </span>
      ))}
      <style>{\`
        @keyframes blurReveal {
          0% { opacity: 0; filter: blur(12px); transform: translateY(20px) scale(0.92); }
          100% { opacity: 1; filter: blur(0); transform: translateY(0) scale(1); }
        }
      \`}</style>
    </h2>
  );
}`,
      },
    ],
  },

  // 13. Micro-Interactions: Chrome Magnetic Pull Button
  {
    id: 'preset-magnetic-button',
    title: '液态银双层磁吸按钮 (Magnetic Chrome Pill)',
    subtitle: '鼠标靠近时按钮本体与内部文案按双层视差阻尼产生磁性吸附，移出后弹簧归位',
    categoryId: 'micro-interactions',
    tags: ['磁性按钮', 'Magnetic', '物理阻尼', '按钮动效'],
    badge: 'AI Ready',
    createdAt: '2026-12-13T18:00:00Z',
    previewMode: 'html',
    aiSummary:
      'Awwwards / MotionSites 经典物理磁吸按钮：采用高反差纯白银渐变胶囊外观，外层按鼠标偏移乘以 0.35 吸引，内层文字按 0.16 二次视差位移，mouseleave 时以弹簧曲线 cubic-bezier(0.22, 1, 0.36, 1) 回弹。',
    previewHtml: `<!DOCTYPE html>
<html>
<head>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #121212; height: 100vh;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Inter', sans-serif;
  }
  .zone { padding: 48px; display: flex; align-items: center; justify-content: center; }
  .mag-btn {
    padding: 13px 28px;
    border-radius: 999px;
    border: none;
    border-top: 2px solid #ffffff;
    background: linear-gradient(to top, #cfdef6 18%, #fafafa 84%);
    color: #09090b;
    font-size: 13.5px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .mag-btn span {
    display: inline-block;
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }
</style>
</head>
<body>
  <div class="zone" id="zone">
    <button class="mag-btn" id="btn"><span id="txt">Launch Project ↗</span></button>
  </div>
  <script>
    const zone = document.getElementById('zone');
    const btn = document.getElementById('btn');
    const txt = document.getElementById('txt');
    zone.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      btn.style.transition = 'transform 0.08s ease-out';
      txt.style.transition = 'transform 0.08s ease-out';
      btn.style.transform = \`translate(\${dx * 0.35}px, \${dy * 0.35}px)\`;
      txt.style.transform = \`translate(\${dx * 0.16}px, \${dy * 0.16}px)\`;
    });
    zone.addEventListener('mouseleave', () => {
      btn.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
      txt.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
      btn.style.transform = 'translate(0, 0)';
      txt.style.transform = 'translate(0, 0)';
    });
  </script>
</body>
</html>`,
    codeVariants: [
      {
        id: 'tsx',
        label: 'React + Tailwind (TSX)',
        language: 'tsx',
        filename: 'MagneticChromeButton.tsx',
        code: `import React, { useRef, useState } from 'react';

export function MagneticChromeButton({ children }: { children: React.ReactNode }) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: dx * 0.35, y: dy * 0.35 });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      className="inline-flex p-8"
    >
      <button
        ref={btnRef}
        style={{ transform: \`translate(\${offset.x}px, \${offset.y}px)\` }}
        className="rounded-full border-t-2 border-white bg-gradient-to-t from-[#cfdef6] to-[#fafafa] px-7 py-3 text-sm font-bold text-[#09090b] shadow-2xl transition-transform duration-300 ease-out"
      >
        <span
          style={{ transform: \`translate(\${offset.x * 0.4}px, \${offset.y * 0.4}px)\` }}
          className="inline-block transition-transform duration-300 ease-out"
        >
          {children}
        </span>
      </button>
    </div>
  );
}`,
      },
    ],
  },

  // 14. Icons & SVGs: Self-Contained Kinetic Animated SVGs
  {
    id: 'preset-animated-svg-icons',
    title: '自包含微动效动态 SVG 图标组 (Kinetic Animated SVGs)',
    subtitle: '内嵌 CSS 关键帧的信号脉冲波、星轨公转核与描边能量闪电，零外部样式粘贴即动',
    categoryId: 'icons-svg',
    tags: ['动态图标', 'Animated SVG', '状态图标', '微动效 Icon'],
    badge: 'AI Ready',
    createdAt: '2026-12-13T19:00:00Z',
    previewMode: 'svg',
    aiSummary:
      '纯内联 <style> 驱动的自包含动态 SVG 图标集：包含呼吸扩散雷达信号、匀速公转星轨、路径描边闪电，继承父级 currentColor，粘贴到任意 HTML、React 或 Vue 中无需额外 CSS 即可自动循环播放。',
    svgContent: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <style>
    .pulse-r { transform-origin: 12px 12px; animation: svgPulse 2s ease-out infinite; }
    @keyframes svgPulse { 0% { transform: scale(0.5); opacity: 0.9; } 100% { transform: scale(1.35); opacity: 0; } }
  </style>
  <circle class="pulse-r" cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/>
  <circle cx="12" cy="12" r="3.5" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.75"/>
</svg>`,
    svgItems: [
      {
        id: 'radar-live',
        name: '实时信号脉冲 (Live Radar)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <style>
    .pulse-r { transform-origin: 12px 12px; animation: svgPulse 2s ease-out infinite; }
    @keyframes svgPulse { 0% { transform: scale(0.5); opacity: 0.9; } 100% { transform: scale(1.35); opacity: 0; } }
  </style>
  <circle class="pulse-r" cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/>
  <circle cx="12" cy="12" r="3.5" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.75"/>
</svg>`,
      },
      {
        id: 'orbit-sync',
        name: '星轨旋转核 (Orbit Core)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <style>
    .spin-g { transform-origin: 12px 12px; animation: svgSpin 3.2s linear infinite; }
    @keyframes svgSpin { to { transform: rotate(360deg); } }
  </style>
  <circle cx="12" cy="12" r="2.6" fill="currentColor"/>
  <g class="spin-g">
    <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="6 4"/>
    <circle cx="12" cy="4" r="1.8" fill="currentColor"/>
  </g>
</svg>`,
      },
      {
        id: 'stroke-bolt',
        name: '能量描边闪电 (Energy Bolt)',
        svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <style>
    .bolt-p { stroke-dasharray: 60; animation: boltDraw 2.2s ease-in-out infinite; }
    @keyframes boltDraw { 0% { stroke-dashoffset: 60; } 50%, 100% { stroke-dashoffset: 0; } }
  </style>
  <path class="bolt-p" d="M13 2L4.5 13.5H12L11 22L19.5 10.5H12L13 2Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
</svg>`,
      },
    ],
    codeVariants: [
      {
        id: 'svg',
        label: '自包含动态 SVG 源码',
        language: 'svg',
        filename: 'kinetic-icons.svg',
        code: `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" xmlns="http://www.w3.org/2000/svg">
  <style>
    .spin-g { transform-origin: 12px 12px; animation: svgSpin 3.2s linear infinite; }
    @keyframes svgSpin { to { transform: rotate(360deg); } }
  </style>
  <circle cx="12" cy="12" r="2.6" fill="currentColor"/>
  <g class="spin-g">
    <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="6 4"/>
    <circle cx="12" cy="4" r="1.8" fill="currentColor"/>
  </g>
</svg>`,
      },
    ],
  },
];
