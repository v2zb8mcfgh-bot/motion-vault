import React from 'react';
import {
  Globe,
  LayoutGrid,
  PanelTop,
  Type,
  MousePointerClick,
  Sparkles,
  Waves,
  Component,
  Shapes,
  Image,
  Palette,
  FolderHeart,
  Code2,
  Layers,
  Cpu,
  Wand2,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Globe,
  LayoutGrid,
  PanelTop,
  Type,
  MousePointerClick,
  Sparkles,
  Waves,
  Component,
  Shapes,
  Image,
  Palette,
  FolderHeart,
  Code2,
  Layers,
  Cpu,
  Wand2,
};

export function CategoryIcon({
  name,
  size = 16,
  className = '',
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const IconComp = ICON_MAP[name] || FolderHeart;
  return <IconComp size={size} className={className} />;
}

export const AVAILABLE_CATEGORY_ICONS = Object.keys(ICON_MAP);
