import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useReactFlow, NodeResizer, NodeToolbar, Position, type NodeProps } from '@xyflow/react';
import { SlidersHorizontal, TrendingUp, Quote, X } from 'lucide-react';
import { SpecimenMark } from '../icons/StudioMarks';
import { bringToFront, sendToBack, resolveCardOverlaps } from '../../utils/cardArrangement';
import type {
  CreativeCardNodeData,
  CreativeCardShape,
  CreativeCardLayout,
  CreativeCardFont,
  CreativeCardBorderStyle,
  CreativeCardEffect,
  CreativeCardGradient,
  CardSizePreset,
  CardColor,
} from '../../types';
import { CardHeader } from './CardHeader';
import { CardFloatingToolbar } from './CardFloatingToolbar';
import { NodeHandles } from './NodeHandles';
import { CardRegistrationCorners } from './CardRegistrationCorners';
import { useIsNodeOverlapping, useIsSingleSelected } from '../../context/OverlapContext';
import { useAdaptiveTheme } from '../../context/AdaptiveThemeContext';
import { useGlassSurface } from '../../context/LiquidGlassContext';
import { isLightColor, getContrastRatio } from '../../utils/adaptiveTheme';

const PRESET_WIDTHS: Record<CardSizePreset, number> = {
  S: 260,
  M: 360,
  L: 480,
  XL: 600,
  auto: 360,
};

const GRADIENTS: Record<CreativeCardGradient, string> = {
  none: '',
  sunset: 'linear-gradient(135deg, rgba(249, 115, 22, 0.85) 0%, rgba(236, 72, 153, 0.85) 50%, rgba(139, 92, 246, 0.85) 100%)',
  aurora: 'linear-gradient(135deg, rgba(16, 185, 129, 0.85) 0%, rgba(6, 182, 212, 0.85) 50%, rgba(59, 130, 246, 0.85) 100%)',
  blueprint: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 58, 138, 0.9) 50%, rgba(2, 132, 199, 0.85) 100%)',
  neon: 'linear-gradient(135deg, rgba(6, 182, 212, 0.85) 0%, rgba(168, 85, 247, 0.85) 50%, rgba(236, 72, 153, 0.85) 100%)',
  obsidian: 'linear-gradient(135deg, rgba(39, 39, 42, 0.95) 0%, rgba(9, 9, 11, 0.98) 100%)',
  sand: 'linear-gradient(135deg, rgba(120, 53, 15, 0.85) 0%, rgba(217, 119, 6, 0.8) 50%, rgba(254, 243, 199, 0.75) 100%)',
  rose: 'linear-gradient(135deg, rgba(76, 5, 25, 0.9) 0%, rgba(159, 18, 57, 0.85) 50%, rgba(253, 164, 175, 0.8) 100%)',
};

const STUDIO_PALETTES = [
  { name: 'Studio Charcoal', bg: '#141418', text: '#f4f4f5', accent: '#3b82f6' },
  { name: 'Midnight Navy', bg: '#0f172a', text: '#f1f5f9', accent: '#38bdf8' },
  { name: 'Pine Studio', bg: '#0c231c', text: '#ecfdf5', accent: '#10b981' },
  { name: 'Espresso Clay', bg: '#231610', text: '#fef3c7', accent: '#f59e0b' },
  { name: 'Archival Ivory', bg: '#f4f1ea', text: '#18181b', accent: '#2563eb' },
  { name: 'Crisp Paper', bg: '#ffffff', text: '#18181b', accent: '#3b82f6' },
];

export const CreativeCardNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const nodeData = data as unknown as CreativeCardNodeData;
  const { setNodes, setEdges } = useReactFlow();

  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'shape' | 'surface' | 'typography' | 'effects'>('shape');
  const [showTagInput, setShowTagInput] = useState(false);
  const [isNarrowScreen, setIsNarrowScreen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const adaptiveTheme = useAdaptiveTheme();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsNarrowScreen(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isOverlapping = useIsNodeOverlapping(id);
  const isSingleSelected = useIsSingleSelected(id);

  useEffect(() => {
    if (!selected || !isSingleSelected) {
      setIsInspectorOpen(false);
    }
  }, [selected, isSingleSelected]);

  useEffect(() => {
    if (!isInspectorOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsInspectorOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isInspectorOpen]);

  const title = nodeData.title || 'Specimen';
  const content = nodeData.content || '';
  const color: CardColor = nodeData.color || 'blue';
  const shape: CreativeCardShape = nodeData.shape || 'rounded';
  const layout: CreativeCardLayout = nodeData.layout || 'standard';
  const font: CreativeCardFont = nodeData.fontFamily || 'sans';
  const borderStyle: CreativeCardBorderStyle = nodeData.borderStyle || 'solid';
  const borderWidth = nodeData.borderWidth ?? 1;
  const bgType = nodeData.bgType || 'solid';
  const bgColor = nodeData.bgColor || adaptiveTheme.cardBg;
  const gradientPreset: CreativeCardGradient = nodeData.gradientPreset || 'none';
  const accentColor = nodeData.accentColor || adaptiveTheme.accentHex;
  const effect: CreativeCardEffect = nodeData.effect || 'subtle';
  const opacity = nodeData.opacity ?? 1;
  const fontSize = nodeData.fontSize || 'base';
  const alignment = nodeData.alignment || 'left';
  const pinned = !!nodeData.pinned;
  const collapsed = !!nodeData.collapsed;
  const tags = nodeData.tags || [];
  const sizePreset = nodeData.sizePreset || 'M';

  // Determine whether the card's actual surface is light or dark (independent of user canvas override)
  const isLightSurface =
    bgType === 'gradient' && gradientPreset !== 'none'
      ? gradientPreset === 'sand'
      : bgType === 'glass'
      ? adaptiveTheme.isLight
      : isLightColor(bgColor, 0.38);

  const borderColor =
    nodeData.borderColor ||
    (isLightSurface ? 'rgba(24, 24, 27, 0.14)' : 'rgba(255, 255, 255, 0.12)');

  // Guarantee legible text contrast on glass, light solid, sand gradient, or custom colors
  const resolvedTextColor = useMemo(() => {
    if (bgType === 'glass') {
      return adaptiveTheme.isLight ? '#18181b' : '#f4f4f5';
    }
    if (bgType === 'gradient' && gradientPreset !== 'none') {
      return gradientPreset === 'sand' ? '#18181b' : '#ffffff';
    }
    if (nodeData.textColor) {
      if (getContrastRatio(nodeData.textColor, bgColor) >= 3.0) {
        return nodeData.textColor;
      }
      return isLightSurface ? '#18181b' : '#f4f4f5';
    }
    return isLightSurface ? '#18181b' : '#f4f4f5';
  }, [bgType, gradientPreset, adaptiveTheme.isLight, nodeData.textColor, bgColor, isLightSurface]);
  const textColor = resolvedTextColor;

  const metricValue = nodeData.metricValue || '98.5%';
  const metricLabel = nodeData.metricLabel || 'Accuracy Index';
  const metricTrend = nodeData.metricTrend || '+14.2%';
  const quoteAuthor = nodeData.quoteAuthor || 'Dieter Rams';
  const secondaryContent = nodeData.secondaryContent || 'Key constraints & observations...';

  const updateData = useCallback(
    (updates: Partial<CreativeCardNodeData>) => {
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === id) {
            return {
              ...node,
              draggable: updates.pinned !== undefined ? !updates.pinned : node.draggable,
              data: {
                ...node.data,
                ...updates,
                updatedAt: Date.now(),
              },
            };
          }
          return node;
        })
      );
    },
    [id, setNodes]
  );

  const handleSizePresetChange = useCallback(
    (preset: CardSizePreset) => {
      window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
      const targetWidth = PRESET_WIDTHS[preset] || 360;
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === id) {
            return {
              ...n,
              style: {
                ...n.style,
                width: targetWidth,
                height: undefined,
              },
              data: {
                ...n.data,
                sizePreset: preset,
                customWidth: targetWidth,
                customHeight: undefined,
                updatedAt: Date.now(),
              },
            };
          }
          return n;
        })
      );
    },
    [id, setNodes]
  );

  const handleDelete = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  }, [id, setNodes, setEdges]);

  const handleDuplicate = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    const newId = `creative-${Date.now()}`;
    setNodes((nds) => {
      const current = nds.find((n) => n.id === id);
      if (!current) return nds;
      return [
        ...nds,
        {
          ...current,
          id: newId,
          position: {
            x: current.position.x + 28,
            y: current.position.y + 28,
          },
          data: {
            ...current.data,
            title: `${title} (Copy)`,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          selected: false,
        },
      ];
    });
  }, [id, title, setNodes]);

  const handleBringToFront = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => bringToFront(nds, new Set([id])));
  }, [id, setNodes]);

  const handleSendToBack = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => sendToBack(nds, new Set([id])));
  }, [id, setNodes]);

  const handleSeparateOverlap = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => resolveCardOverlaps(nds, new Set([id])));
  }, [id, setNodes]);

  const shapeClass = useMemo(() => {
    switch (shape) {
      case 'sharp':
        return 'rounded-none';
      case 'pill':
        return 'rounded-[36px]';
      case 'squircle':
        return 'rounded-[26px]';
      case 'chamfer':
        return 'chamfer-card';
      case 'badge':
        return 'rounded-t-2xl rounded-b-md';
      case 'rounded':
      default:
        return 'rounded-lg';
    }
  }, [shape]);

  const fontClass = useMemo(() => {
    switch (font) {
      case 'mono':
        return 'font-mono';
      case 'serif':
        return 'font-serif';
      case 'display':
        return 'font-sans tracking-wide uppercase';
      case 'sans':
      default:
        return 'font-sans';
    }
  }, [font]);

  const effectStyle = useMemo(() => {
    switch (effect) {
      case 'deep':
        return isLightSurface
          ? '0 22px 44px -12px rgba(15, 23, 42, 0.22), 0 4px 12px rgba(15, 23, 42, 0.08)'
          : '0 20px 40px -15px rgba(0,0,0,0.7), 0 0 1px 1px rgba(255,255,255,0.05)';
      case 'glass':
        return isLightSurface
          ? '0 10px 30px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.85)'
          : '0 8px 32px 0 rgba(0, 0, 0, 0.37), inset 0 1px 0 0 rgba(255, 255, 255, 0.15)';
      case 'neon':
        return `0 0 24px ${accentColor}40, 0 4px 16px rgba(0,0,0,0.35)`;
      case 'none':
        return 'none';
      case 'subtle':
      default:
        return isLightSurface
          ? '0 12px 28px -8px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06)'
          : '0 10px 25px -5px rgba(0,0,0,0.45)';
    }
  }, [effect, accentColor, isLightSurface]);

  const { style: inspectorGlassStyle } = useGlassSurface('floatingToolbar', 'elevated');
  const { style: cardGlassStyle } = useGlassSurface('cards', 'card');

  const cardBgStyle = useMemo(() => {
    if (bgType === 'gradient' && gradientPreset !== 'none') {
      return GRADIENTS[gradientPreset] || GRADIENTS.blueprint;
    }
    if (bgType === 'glass') {
      return (cardGlassStyle as Record<string, string>)['--glass-bg'] ||
        (adaptiveTheme.isLight ? 'rgba(255, 255, 255, 0.56)' : 'rgba(16, 16, 19, 0.62)');
    }
    return bgColor;
  }, [bgType, gradientPreset, bgColor, cardGlassStyle, adaptiveTheme.isLight]);

  return (
    <>
      {/* Unified Floating Card Bar above Selected Card */}
      <CardFloatingToolbar
        isVisible={Boolean(selected && isSingleSelected)}
        color={color}
        sizePreset={sizePreset}
        onSizePresetChange={handleSizePresetChange}
        pinned={pinned}
        onTogglePin={() => updateData({ pinned: !pinned })}
        collapsed={collapsed}
        onToggleCollapse={() => updateData({ collapsed: !collapsed })}
        onToggleTagInput={() => setShowTagInput((prev) => !prev)}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onBringToFront={handleBringToFront}
        onSendToBack={handleSendToBack}
        onSeparateOverlap={handleSeparateOverlap}
        isOverlapping={isOverlapping}
        extraLeadingActions={
          <button
            type="button"
            onClick={() => setIsInspectorOpen((prev) => !prev)}
            aria-label="Open Specimen Style Inspector"
            title="Design Style Inspector (Shapes, Layouts, Colors, Effects)"
            className={`btn-tactile flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-sans font-medium transition-colors ${
              isInspectorOpen
                ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] shadow-sm'
                : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
            }`}
          >
            <SlidersHorizontal size={12} />
            <span>Style</span>
          </button>
        }
      />

      {/* Detached Side/Bottom Floating Style Inspector (adapts placement on mobile vs desktop) */}
      <NodeToolbar
        position={isNarrowScreen ? Position.Bottom : Position.Right}
        align="start"
        isVisible={Boolean(selected && isSingleSelected && isInspectorOpen)}
        offset={12}
        className="z-50"
      >
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={inspectorGlassStyle}
          className="drawer-right-enter ui-elevated ui-glass-radius w-[min(290px,calc(100vw-24px))] max-h-[min(430px,56dvh)] overflow-y-auto border p-3.5 text-xs select-none"
        >
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[var(--ui-divider)]">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-text-primary)] flex items-center gap-1.5">
              <SlidersHorizontal size={12} className="text-[var(--ui-accent-text)]" />
              <span>Specimen Style</span>
            </span>
            <button
              type="button"
              onClick={() => setIsInspectorOpen(false)}
              aria-label="Close Style Inspector"
              className="p-1 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
            >
              <X size={13} />
            </button>
          </div>

          {/* Inspector Tabs */}
          <div className="grid grid-cols-4 gap-1 pb-2.5 border-b border-[var(--ui-divider)] mb-3 font-mono text-[10px]">
            {[
              { id: 'shape', label: 'Layout' },
              { id: 'surface', label: 'Surface' },
              { id: 'typography', label: 'Type' },
              { id: 'effects', label: 'FX' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-1 rounded-md transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-semibold'
                    : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: SHAPE & LAYOUT */}
          {activeTab === 'shape' && (
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Card Geometry
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['rounded', 'sharp', 'pill', 'chamfer', 'squircle', 'badge'] as CreativeCardShape[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateData({ shape: s })}
                      className={`btn-tactile px-2 py-1 text-[11px] capitalize rounded-md border transition-colors ${
                        shape === s
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Layout Archetype
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['standard', 'minimal', 'metric', 'quote', 'split', 'banner'] as CreativeCardLayout[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => updateData({ layout: l })}
                      className={`btn-tactile px-2 py-1 text-[11px] capitalize rounded-md border transition-colors ${
                        layout === l
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SURFACE & PALETTES */}
          {activeTab === 'surface' && (
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Background Style
                </label>
                <div className="flex gap-1">
                  {(['solid', 'gradient', 'glass'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateData({ bgType: t })}
                      className={`btn-tactile flex-1 py-1 text-[11px] capitalize rounded-md border transition-colors ${
                        bgType === t
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {bgType === 'gradient' && (
                <div>
                  <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                    Gradient Preset
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['sunset', 'aurora', 'blueprint', 'neon', 'obsidian', 'sand', 'rose'] as CreativeCardGradient[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() =>
                          updateData({
                            gradientPreset: g,
                            textColor: g === 'sand' ? '#18181b' : '#ffffff',
                          })
                        }
                        className={`btn-tactile px-2 py-1 text-[10px] capitalize rounded-md border transition-colors truncate ${
                          gradientPreset === g
                            ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                            : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {bgType === 'solid' && (
                <div>
                  <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                    Curated Studio Palettes
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {STUDIO_PALETTES.map((pal) => (
                      <button
                        key={pal.name}
                        type="button"
                        onClick={() =>
                          updateData({
                            bgColor: pal.bg,
                            textColor: pal.text,
                            accentColor: pal.accent,
                          })
                        }
                        className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-left transition-all ${
                          bgColor === pal.bg
                            ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]'
                            : 'border-[var(--ui-chrome-border)] bg-[var(--modal-item-bg)] hover:border-[var(--ui-chrome-border-strong)]'
                        }`}
                        title={pal.name}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: pal.bg }}
                        />
                        <span className="text-[10px] text-[var(--ui-text-primary)] truncate">
                          {pal.name.split(' ')[1] || pal.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Accent Color
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e', '#71717a'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateData({ accentColor: col })}
                      className={`w-5 h-5 rounded-md border transition-transform hover:scale-110 ${
                        accentColor === col
                          ? 'border-[var(--ui-text-primary)] ring-1 ring-[var(--ui-text-primary)] scale-110 shadow-sm'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TYPOGRAPHY */}
          {activeTab === 'typography' && (
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Font Family
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {(['sans', 'mono', 'serif', 'display'] as CreativeCardFont[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => updateData({ fontFamily: f })}
                      className={`btn-tactile px-2 py-1 text-[10px] capitalize rounded-md border transition-colors ${
                        font === f
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Text Alignment
                </label>
                <div className="flex gap-1">
                  {(['left', 'center', 'right'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => updateData({ alignment: a })}
                      className={`btn-tactile flex-1 py-1 text-[10px] capitalize rounded-md border transition-colors ${
                        alignment === a
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Text Size
                </label>
                <div className="flex gap-1">
                  {(['sm', 'base', 'lg', 'xl'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateData({ fontSize: sz })}
                      className={`btn-tactile flex-1 py-1 text-[10px] uppercase rounded-md border transition-colors ${
                        fontSize === sz
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BORDERS & EFFECTS */}
          {activeTab === 'effects' && (
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Border Style
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['solid', 'dashed', 'dotted', 'double', 'glow', 'none'] as CreativeCardBorderStyle[]).map((bs) => (
                    <button
                      key={bs}
                      type="button"
                      onClick={() => updateData({ borderStyle: bs })}
                      className={`btn-tactile px-2 py-1 text-[10px] capitalize rounded-md border transition-colors ${
                        borderStyle === bs
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {bs}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] text-[var(--ui-text-muted)] uppercase tracking-wider font-mono block mb-1.5">
                  Elevation & Shadow
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['none', 'subtle', 'deep', 'glass', 'neon'] as CreativeCardEffect[]).map((eff) => (
                    <button
                      key={eff}
                      type="button"
                      onClick={() => updateData({ effect: eff })}
                      className={`btn-tactile px-2 py-1 text-[10px] capitalize rounded-md border transition-colors ${
                        effect === eff
                          ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {eff}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-[var(--ui-text-muted)] font-mono mb-1">
                  <span>Surface Opacity</span>
                  <span className="text-[var(--ui-text-primary)]">{Math.round(opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => updateData({ opacity: parseFloat(e.target.value) })}
                  style={{ accentColor: 'var(--ui-accent)' }}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      </NodeToolbar>

      {/* Resizer locked when pinned */}
      <NodeResizer
        minWidth={240}
        minHeight={120}
        isVisible={selected && !pinned}
        lineClassName="!border-blue-500/60 !border-dashed"
        handleClassName="!w-2.5 !h-2.5 !bg-blue-500 !border !border-white !rounded-sm"
        onResizeEnd={(_evt, params) => {
          updateData({
            customWidth: Math.round(params.width),
            customHeight: Math.round(params.height),
          });
        }}
      />

      {/* Unified Card Shell */}
      <div
        onDoubleClick={(e) => e.stopPropagation()}
        style={{
          width: nodeData.customWidth ? `${nodeData.customWidth}px` : undefined,
          height: !collapsed && nodeData.customHeight ? `${nodeData.customHeight}px` : undefined,
        }}
        className="node-entrance-animate group relative w-full h-full min-w-[240px] flex flex-col"
      >
        <CardRegistrationCorners selected={selected} />
        <NodeHandles colorHex={accentColor} />

        <div
          className={`transition-all duration-150 w-full h-full flex flex-col flex-1 overflow-hidden ${fontClass} ${shapeClass} ${
            selected ? 'ring-2 ring-blue-500/80 shadow-2xl' : ''
          }`}
          style={{
            background: cardBgStyle,
            backdropFilter:
              bgType === 'glass'
                ? (cardGlassStyle as Record<string, string>)['--glass-backdrop'] || 'blur(16px)'
                : undefined,
            WebkitBackdropFilter:
              bgType === 'glass'
                ? (cardGlassStyle as Record<string, string>)['--glass-backdrop'] || 'blur(16px)'
                : undefined,
            borderStyle: borderStyle === 'glow' ? 'solid' : borderStyle,
            borderWidth: borderStyle === 'none' ? 0 : `${borderWidth}px`,
            borderColor: selected ? '#3b82f6' : borderStyle === 'glow' ? accentColor : borderColor,
            boxShadow: effectStyle,
            opacity,
            color: textColor,
          }}
        >
          <CardHeader
            title={title}
            onTitleChange={(nextTitle) => updateData({ title: nextTitle })}
            color={color}
            accentColorOverride={accentColor}
            textColorOverride={textColor}
            isLightSurface={isLightSurface}
            tags={tags}
            onAddTag={(tag) => updateData({ tags: [...tags, tag] })}
            onRemoveTag={(tag) => updateData({ tags: tags.filter((t) => t !== tag) })}
            showTagInput={showTagInput}
            onCloseTagInput={() => setShowTagInput(false)}
            pinned={pinned}
            onTogglePin={() => updateData({ pinned: !pinned })}
            collapsed={collapsed}
            onToggleCollapse={() => updateData({ collapsed: !collapsed })}
            placeholder="Specimen Title"
            icon={<SpecimenMark size={13} style={{ color: accentColor }} />}
            onSeparateOverlap={handleSeparateOverlap}
            isOverlapping={isOverlapping}
          />

          {/* Body */}
          <div
            className={`collapse-accordion ${collapsed ? '' : 'flex-1 min-h-0'}`}
            data-collapsed={collapsed}
            aria-hidden={collapsed}
          >
            <div className="collapse-accordion-inner flex-1">
            <div className="p-3.5 space-y-3 flex-1 flex flex-col min-h-0" style={{ textAlign: alignment }}>
              {layout === 'metric' && (
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <input
                      type="text"
                      value={metricValue}
                      onChange={(e) => updateData({ metricValue: e.target.value })}
                      placeholder="0.0"
                      className="w-2/3 bg-transparent font-bold text-3xl tracking-tight outline-none"
                      style={{ color: textColor }}
                      onMouseDown={(e) => e.stopPropagation()}
                    />
                    <span
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                        isLightSurface
                          ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      <TrendingUp size={11} />
                      <input
                        type="text"
                        value={metricTrend}
                        onChange={(e) => updateData({ metricTrend: e.target.value })}
                        className="w-12 bg-transparent outline-none font-mono"
                        onMouseDown={(e) => e.stopPropagation()}
                      />
                    </span>
                  </div>
                  <input
                    type="text"
                    value={metricLabel}
                    onChange={(e) => updateData({ metricLabel: e.target.value })}
                    placeholder="Metric Label"
                    className={`w-full bg-transparent text-xs outline-none uppercase font-mono tracking-wider ${
                      isLightSurface ? 'text-zinc-600' : 'text-zinc-400'
                    }`}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                </div>
              )}

              {layout === 'quote' && (
                <div className="relative pl-5 py-1 border-l-2" style={{ borderColor: accentColor }}>
                  <Quote
                    size={20}
                    className={`absolute -top-1 left-0 -translate-x-1/2 ${
                      isLightSurface ? 'text-zinc-400/50' : 'text-white/20'
                    }`}
                  />
                  <textarea
                    value={content}
                    onChange={(e) => updateData({ content: e.target.value })}
                    placeholder="Enter quote or key principle..."
                    rows={3}
                    className="w-full bg-transparent text-sm italic font-serif leading-relaxed outline-none resize-none"
                    style={{ color: textColor }}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                  <div className="mt-2 text-right">
                    <span className={`text-xs font-mono ${isLightSurface ? 'text-zinc-600' : 'text-zinc-400'}`}>— </span>
                    <input
                      type="text"
                      value={quoteAuthor}
                      onChange={(e) => updateData({ quoteAuthor: e.target.value })}
                      placeholder="Author"
                      className={`bg-transparent text-xs font-mono outline-none text-right ${
                        isLightSurface ? 'text-zinc-700' : 'text-zinc-300'
                      }`}
                      onMouseDown={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
              )}

              {layout === 'split' && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <div className={`text-[10px] font-mono uppercase tracking-wider ${isLightSurface ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      Primary
                    </div>
                    <textarea
                      value={content}
                      onChange={(e) => updateData({ content: e.target.value })}
                      placeholder="Primary points..."
                      rows={4}
                      className={`w-full p-2 rounded text-xs leading-relaxed outline-none resize-none border ${
                        isLightSurface ? 'bg-black/5 border-black/10' : 'bg-black/25 border-white/10'
                      }`}
                      style={{ color: textColor }}
                      onMouseDown={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className={`text-[10px] font-mono uppercase tracking-wider ${isLightSurface ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      Comparison
                    </div>
                    <textarea
                      value={secondaryContent}
                      onChange={(e) => updateData({ secondaryContent: e.target.value })}
                      placeholder="Observations..."
                      rows={4}
                      className={`w-full p-2 rounded text-xs leading-relaxed outline-none resize-none border ${
                        isLightSurface ? 'bg-black/5 border-black/10' : 'bg-black/25 border-white/10'
                      }`}
                      style={{ color: textColor }}
                      onMouseDown={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
              )}

              {(layout === 'standard' || layout === 'minimal' || layout === 'banner') && (
                <textarea
                  value={content}
                  onChange={(e) => updateData({ content: e.target.value })}
                  placeholder="Write key points, directives, or notes..."
                  rows={layout === 'minimal' ? 3 : 4}
                  className={`w-full flex-1 bg-transparent outline-none resize-none leading-relaxed ${
                    fontSize === 'sm'
                      ? 'text-xs'
                      : fontSize === 'lg'
                      ? 'text-base'
                      : fontSize === 'xl'
                      ? 'text-lg font-medium'
                      : 'text-sm'
                  }`}
                  style={{ color: textColor }}
                  onMouseDown={(e) => e.stopPropagation()}
                />
              )}
            </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
