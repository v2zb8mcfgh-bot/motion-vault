import React, { useState } from 'react';
import { Sparkles, Copy, Check, Layers, Wand2, Terminal } from 'lucide-react';

const MASTER_SYSTEM_PROMPT = `你是一位获奖级创意前端工程师与动效设计师（精通 MotionSites.ai / Awwwards 工业电影感审美体系）。
在实现我发给你的设计素材或参考源码时，请严格遵循以下准则：
1. 【拒绝廉价蓝紫渐变】：禁止使用千篇一律的 AI 默认蓝紫底色！暗黑模式统一采用零色偏纯中性哑光碳黑层级（#121212 画布 -> #171717 面板 -> #202020 交互胶囊）。
2. 【物理顶光立体描边】：卡片与胶囊按钮采用顶部 1px 亮光（#3b3b3b）搭配侧底微暗边框（#2a2a2a），营造精密拉丝金属边缘。
3. 【高反差行动点】：主 CTA 按钮采用冰银白高反差胶囊（#f5f5f5 背景 + #09090b 深黑粗体字），局部视觉焦点克制点缀烈焰暖橙（#ff5a43）或翡翠绿（#34d399）。
4. 【社论排印与弹簧缓动】：大标题大胆使用紧凑字距（tracking: -0.035em）与斜体衬线词混排；所有微交互统一采用弹簧贝塞尔曲线 cubic-bezier(0.16, 1, 0.3, 1)，确保 60fps GPU 流畅度。`;

export function AiWorkflowGuide({ onNotify }: { onNotify: (msg: string) => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopyMaster = () => {
    navigator.clipboard.writeText(MASTER_SYSTEM_PROMPT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onNotify('已复制「MotionSites 无紫色高级工业风全局 System Prompt」');
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="rounded-3xl border border-[#282828] border-t-[#383838] bg-[#171717] p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff5a43]/40 bg-[#ff5a43]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#ff9b85]">
          <Sparkles size={13} /> MotionSites Style AI Workflow
        </span>
        <h1 className="mt-3 text-2xl font-black tracking-tight text-[#f5f5f5] sm:text-3xl">
          如何把你的设计素材库最高效地喂给 AI？
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9e9e9e]">
          平时积累的网页布局、微动效按钮、Canvas 背景、SVG 图标上传到这里后，只需三步即可让 Claude、Cursor、Bolt 或 T3 Code 精准复刻获奖级审美。
        </p>

        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: Layers,
              step: 'STEP 01',
              title: '随手上传积累个人资产',
              desc: '支持直接粘贴 HTML/React/Vue/CSS 源码、批量拖入 SVG 图标文件，或上传你录制的动效 MP4/GIF 与视觉稿。',
            },
            {
              icon: Wand2,
              step: 'STEP 02',
              title: '顶栏一键切换复制预设',
              desc: '在顶栏胶囊轨道切换「喂给 AI 复刻」「AI 提风格」或「纯代码」，也可进入详情页转换目标框架。',
            },
            {
              icon: Terminal,
              step: 'STEP 03',
              title: '粘贴给任意 AI 编程工具',
              desc: '复制内容已自动封装「色彩 Token + 动效阻尼参数 + 完整参考源码」，彻底告别平庸 AI 模板感。',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-[#292929] border-t-[#383838] bg-[#1d1d1d] p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#ff5a43]">{item.step}</span>
                  <Icon size={18} className="text-[#ececec]" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#f5f5f5]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9e9e9e]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bonus Global System Prompt Card */}
      <div className="rounded-3xl border border-[#2b2b2b] bg-[#171717] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#f5f5f5]">
              ✦ 附赠：MotionSites 碳黑金属风全局 System Prompt（拒绝默认 AI 蓝紫风）
            </h2>
            <p className="mt-1 text-xs text-[#8e8e8e]">
              可放入 Cursor Rules / CLAUDE.md，或搭配素材库里的单组件代码一起发给 AI
            </p>
          </div>
          <button
            onClick={handleCopyMaster}
            className="ms-chrome-cta flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? '已复制全局规范!' : '复制全局 System Prompt'}</span>
          </button>
        </div>

        <pre className="mt-4 overflow-auto whitespace-pre-wrap rounded-2xl border border-[#292929] bg-[#111111] p-5 font-mono text-xs leading-relaxed text-[#d4d4d4]">
          {MASTER_SYSTEM_PROMPT}
        </pre>
      </div>
    </div>
  );
}
