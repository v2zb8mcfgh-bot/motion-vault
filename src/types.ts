export type PreviewMode = 'html' | 'svg' | 'media' | 'tokens';

export type CodeLanguage = 'tsx' | 'html' | 'css' | 'svg' | 'js' | 'vue' | 'json' | 'prompt';

export interface CodeVariant {
  id: string;
  label: string;        // e.g. "React + Tailwind", "HTML + CSS", "SVG 源码", "CSS Keyframes"
  language: CodeLanguage;
  filename?: string;    // e.g. "SpotlightCard.tsx"
  code: string;
}

export interface SvgSubItem {
  id: string;
  name: string;
  svg: string;
}

export interface TokenColorItem {
  name: string;
  variable: string;
  value: string;
  usage?: string;
}

export interface DesignAsset {
  id: string;
  title: string;
  subtitle: string;
  categoryId: string;
  tags: string[];
  badge?: 'New' | 'Updated' | 'AI Ready' | 'Pro' | 'Custom';
  isCustom?: boolean;       // true for user-uploaded assets
  createdAt: string;
  updatedAt?: string;

  // Preview Engine Configuration
  previewMode: PreviewMode;
  previewHtml?: string;     // Self-contained HTML/CSS/JS snippet rendered in live stage
  svgContent?: string;      // Primary SVG string if previewMode === 'svg'
  svgItems?: SvgSubItem[];  // Optional multi-icon pack inside a single asset!
  mediaUrl?: string;        // Image / GIF / Video URL (/uploads/... or data URL)
  mediaType?: 'image' | 'video';
  tokenColors?: TokenColorItem[];

  // Multi-variant copyable code blocks
  codeVariants: CodeVariant[];
  dependencies?: string;    // e.g. "npm install framer-motion lucide-react"

  // AI Handoff Context ("给 AI 的说明与提示词")
  aiSummary: string;        // Explains design style, motion physics, layout structure to AI
  aiUsageTips?: string;     // Customization pointers when feeding to AI
}

export interface CategoryItem {
  id: string;
  name: string;
  enName: string;
  group: 'pages' | 'motion' | 'assets' | 'custom';
  iconName: string;
  description: string;
  accentColor: string;
  isCustom?: boolean;
}

export type GlobalCopyMode = 'ai-full' | 'ai-style' | 'raw-code';

export type ActiveRoute =
  | { type: 'index'; categoryFilter: string | 'all' }
  | { type: 'my-uploads' }
  | { type: 'favorites' }
  | { type: 'ai-guide' }
  | { type: 'category'; categoryId: string }
  | { type: 'asset'; assetId: string };
