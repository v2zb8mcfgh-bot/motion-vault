import type { DesignAsset, GlobalCopyMode, CodeVariant } from '../types';

export interface AiPromptOptions {
  scenario: 'replicate' | 'style-transfer' | 'convert-stack' | 'extend-set';
  targetStack?: string;
  customNote?: string;
  preferredVariantId?: string;
}

export function getPrimaryCodeVariant(asset: DesignAsset, preferredId?: string): CodeVariant {
  if (preferredId) {
    const found = asset.codeVariants.find((v) => v.id === preferredId);
    if (found) return found;
  }
  return (
    asset.codeVariants[0] || {
      id: 'default',
      label: 'Source',
      language: 'html',
      code: asset.previewHtml || asset.svgContent || '',
    }
  );
}

export function buildAiPromptPackage(
  asset: DesignAsset,
  categoryName: string,
  options: AiPromptOptions = { scenario: 'replicate' }
): string {
  const primaryVariant = getPrimaryCodeVariant(asset, options.preferredVariantId);
  const allVariantsBlocks = asset.codeVariants
    .map(
      (v) =>
        `### 代码文件：${v.label}${v.filename ? ` (\`${v.filename}\`)` : ''}\n\`\`\`${v.language}\n${v.code.trim()}\n\`\`\``
    )
    .join('\n\n');

  const svgSubBlocks =
    asset.svgItems && asset.svgItems.length > 0
      ? `\n\n### 包含的 SVG 图标集 (${asset.svgItems.length} 个)\n` +
        asset.svgItems
          .map((icon) => `#### ${icon.name}\n\`\`\`svg\n${icon.svg.trim()}\n\`\`\``)
          .join('\n\n')
      : '';

  const tokenBlocks =
    asset.tokenColors && asset.tokenColors.length > 0
      ? `\n\n### 设计变量色板 (Design Tokens)\n` +
        asset.tokenColors
          .map((t) => `- **${t.name}** (\`${t.variable}\`): \`${t.value}\`${t.usage ? ` — ${t.usage}` : ''}`)
          .join('\n')
      : '';

  const headerInstruction: Record<AiPromptOptions['scenario'], string> = {
    replicate: `请参考以下来自我个人设计素材库【${categoryName}】的设计与源码，将其**高质量复刻并无缝集成**到当前项目中。保持原有的视觉细节、色彩层次、圆角边框质感与动效曲线（缓动节奏）。`,
    'style-transfer': `请深入分析以下设计素材的**视觉语言、配色光影、毛玻璃/边框细节以及动效物理曲线**，提取这套设计风格（Design DNA），并将其应用到我接下来要你实现的页面或组件中。`,
    'convert-stack': `请将以下设计素材**1:1 无损转换**为 **${options.targetStack || 'React + TypeScript + Tailwind CSS'}** 技术栈实现。严格保留所有交互反馈、动画关键帧与视觉细节，代码需结构清晰、可直接复用。`,
    'extend-set': `请参考以下素材/图标的**线条粗细、圆角规范、光影质感与设计风格**，保持完全一致的视觉体系，帮我继续扩展设计同系列的更多元素。`,
  };

  const sections: string[] = [
    `# 🎨 设计素材参考：${asset.title}`,
    `> **任务指令**：${headerInstruction[options.scenario]}`,
    '',
    `## 1. 设计特征与视觉说明`,
    `- **分类**：${categoryName}`,
    `- **简介**：${asset.subtitle}`,
    `- **标签**：${asset.tags.join(' / ')}`,
    `- **设计要点**：${asset.aiSummary}`,
  ];

  if (asset.aiUsageTips) {
    sections.push(`- **集成与可调参数建议**：${asset.aiUsageTips}`);
  }
  if (asset.dependencies) {
    sections.push(`- **依赖环境**：\`${asset.dependencies}\``);
  }
  if (options.customNote?.trim()) {
    sections.push('', `## 2. 我的补充需求`, options.customNote.trim());
  }

  sections.push(
    '',
    `## ${options.customNote?.trim() ? '3' : '2'}. 参考源码实现`,
    allVariantsBlocks || `\`\`\`${primaryVariant.language}\n${primaryVariant.code}\n\`\`\``
  );

  if (svgSubBlocks) sections.push(svgSubBlocks);
  if (tokenBlocks) sections.push(tokenBlocks);

  return sections.join('\n');
}

export function buildCopyPayloadByGlobalMode(
  asset: DesignAsset,
  categoryName: string,
  mode: GlobalCopyMode
): { text: string; toastLabel: string } {
  if (mode === 'raw-code') {
    const primary = getPrimaryCodeVariant(asset);
    return {
      text: primary.code.trim(),
      toastLabel: `已复制纯源码 (${primary.label})`,
    };
  }
  if (mode === 'ai-style') {
    return {
      text: buildAiPromptPackage(asset, categoryName, { scenario: 'style-transfer' }),
      toastLabel: '已复制「AI 风格提取指令 + 源码」',
    };
  }
  return {
    text: buildAiPromptPackage(asset, categoryName, { scenario: 'replicate' }),
    toastLabel: '已复制「AI 完整复刻指令 + 源码」',
  };
}
