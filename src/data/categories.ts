import type { CategoryItem } from '../types';

export const CATEGORY_GROUPS: { id: CategoryItem['group']; label: string; enLabel: string }[] = [
  { id: 'pages', label: '网页与区块布局', enLabel: 'Sites & Layouts' },
  { id: 'motion', label: '动效与交互动画', enLabel: 'Motion & Shaders' },
  { id: 'assets', label: '组件、图标与素材', enLabel: 'UI, Icons & Media' },
  { id: 'custom', label: '我的自定义分类', enLabel: 'Custom Collections' },
];

export const BUILTIN_CATEGORIES: CategoryItem[] = [
  // 1. Pages & Layouts
  {
    id: 'web-pages',
    name: '整页与落地页',
    enName: 'Landing Pages',
    group: 'pages',
    iconName: 'Globe',
    description: '完整产品官网、作品集网页、SaaS 首页与电影感视觉首屏模版',
    accentColor: '#ff5a43',
  },
  {
    id: 'sections-bento',
    name: '区块与 Bento 布局',
    enName: 'Sections & Bento',
    group: 'pages',
    iconName: 'LayoutGrid',
    description: 'Bento Grid 模块化卡片组、特性展示区、图文叙事排版与页脚区块',
    accentColor: '#f59e0b',
  },
  {
    id: 'nav-menus',
    name: '导航与悬浮栏',
    enName: 'Navbars & Docks',
    group: 'pages',
    iconName: 'PanelTop',
    description: 'macOS 悬浮 Dock、磨砂顶栏、极简侧边栏与 Command 快捷面板',
    accentColor: '#e5e5e5',
  },

  // 2. Motion & Shaders
  {
    id: 'text-animations',
    name: '文字排版动效',
    enName: 'Kinetic Typography',
    group: 'motion',
    iconName: 'Type',
    description: '逐字弹性揭示、矩阵字符解码、液态金属流光字、社论风大标题动效',
    accentColor: '#ff7849',
  },
  {
    id: 'micro-interactions',
    name: '微交互与悬浮光效',
    enName: 'Micro Interactions',
    group: 'motion',
    iconName: 'MousePointerClick',
    description: '光标聚光灯金属卡片、物理磁吸按钮、3D 视差倾斜、顶光边缘追迹',
    accentColor: '#38bdf8',
  },
  {
    id: 'keyframe-animations',
    name: '动画与加载动效',
    enName: 'Animations & Loaders',
    group: 'motion',
    iconName: 'Sparkles',
    description: '精密机械星轨 Loader、SVG 路径生长动画、无缝滚屏跑马灯、转场序列',
    accentColor: '#10b981',
  },
  {
    id: 'backgrounds-shaders',
    name: '背景光效与粒子',
    enName: '3D & Backgrounds',
    group: 'motion',
    iconName: 'Waves',
    description: '熔岩日冕流体光斑、深海青蓝极光 Canvas、建筑感噪点网格与粒子背景',
    accentColor: '#0ea5e9',
  },

  // 3. UI, Icons & Assets
  {
    id: 'ui-components',
    name: 'UI 交互组件',
    enName: 'UI Components',
    group: 'assets',
    iconName: 'Component',
    description: '液态铬银胶囊按钮、顶光拟物开关、磨砂弹窗、状态徽章与动态卡片',
    accentColor: '#1a40ff',
  },
  {
    id: 'icons-svg',
    name: '图标与 SVG 矢量',
    enName: 'Icons & SVGs',
    group: 'assets',
    iconName: 'Shapes',
    description: '自包含动态微交互 SVG、双色精密线性图标集、品牌几何徽标与矢量装饰',
    accentColor: '#eab308',
  },
  {
    id: 'visual-3d-assets',
    name: '视觉素材与动图',
    enName: '3D & Visual Media',
    group: 'assets',
    iconName: 'Image',
    description: '3D 液态金属与磨砂玻璃几何、动效录屏参考 (MP4/GIF)、质感纹理与插画',
    accentColor: '#f97316',
  },
  {
    id: 'design-tokens',
    name: '配色与设计规范',
    enName: 'Color & Tokens',
    group: 'assets',
    iconName: 'Palette',
    description: 'MotionSites 碳黑金属色板、顶光 1px 立体描边规范、CSS 变量与字体排印系统',
    accentColor: '#34d399',
  },
];
