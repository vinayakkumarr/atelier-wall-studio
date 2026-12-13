import React, { useState, useRef, useEffect } from 'react';
import { usePresence } from '../hooks/usePresence';
import { useGlassSurface } from '../context/LiquidGlassContext';
import {
  X,
  Check,
  Upload,
  Image as ImageIcon,
  Grid,
  Trash2,
  Sliders,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import type {
  BackgroundCategory,
  WorkspaceBackgroundState,
  CustomBackgroundConfig,
  BackgroundPreset,
} from '../types';
import {
  BACKGROUND_CATEGORIES,
  BACKGROUND_PRESETS,
} from '../constants/backgrounds';
import { derivePresetWithCustomColor } from '../utils/adaptiveTheme';
import { ColorWheelPopover } from './drawing/ColorWheelPopover';

const COMPACT_CATEGORY_LABELS: Record<BackgroundCategory, string> = {
  'cutting-mat': 'Mats',
  technical: 'Grids',
  neutral: 'Plain',
  custom: 'Image',
};

const SURFACE_COLOR_SWATCHES = [
  { id: 'obsidian', label: 'Obsidian', hex: '#0b0c0f' },
  { id: 'midnight', label: 'Midnight Navy', hex: '#0b2847' },
  { id: 'forest', label: 'Studio Green', hex: '#0e1d15' },
  { id: 'terracotta', label: 'Warm Clay', hex: '#2e1612' },
  { id: 'sage', label: 'Soft Sage', hex: '#d8e4db' },
  { id: 'ivory', label: 'Warm Ivory', hex: '#f4f1ea' },
  { id: 'white', label: 'Crisp White', hex: '#ffffff' },
];

interface BackgroundPickerProps {
  isOpen: boolean;
  onClose: () => void;
  currentBackground: WorkspaceBackgroundState;
  onSelectPreset: (presetId: string) => void;
  onApplyCustom: (config: CustomBackgroundConfig) => void;
  onUpdateContrast?: (contrast: number) => void;
  onUpdateCustomColor?: (hex: string | undefined) => void;
}

/** Renders a miniature swatch reflecting the preset's grid pattern and polarity. */
const PresetPreviewSwatch: React.FC<{ preset: BackgroundPreset; isSelected: boolean }> = ({
  preset,
  isSelected,
}) => {
  const isLight = !preset.isDark;

  return (
    <div
      className="w-full h-24 relative flex items-center justify-center overflow-hidden border-b border-zinc-800/80"
      style={{ backgroundColor: preset.bgColor }}
    >
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        {/* Cutting mats */}
        {(preset.styleType === 'cutting-mat-numbered' ||
          preset.styleType === 'cutting-mat-ticks' ||
          preset.styleType === 'cutting-mat-minimal') && (
          <g>
            <defs>
              <pattern id={`preview-grid-${preset.id}`} width={24} height={24} patternUnits="userSpaceOnUse">
                <line x1={0} y1={12} x2={24} y2={12} stroke={preset.gridColor} strokeWidth={0.6} />
                <line x1={12} y1={0} x2={12} y2={24} stroke={preset.gridColor} strokeWidth={0.6} />
                <line x1={0} y1={0} x2={24} y2={0} stroke={preset.majorGridColor} strokeWidth={1} />
                <line x1={0} y1={0} x2={0} y2={24} stroke={preset.majorGridColor} strokeWidth={1} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#preview-grid-${preset.id})`} />
          </g>
        )}

        {/* Blueprint cyanotype */}
        {preset.styleType === 'technical-blueprint' && (
          <g>
            <defs>
              <pattern id={`preview-grid-${preset.id}`} width={20} height={20} patternUnits="userSpaceOnUse">
                <line x1={0} y1={10} x2={20} y2={10} stroke={preset.gridColor || 'rgba(255,255,255,0.12)'} strokeWidth={0.5} />
                <line x1={10} y1={0} x2={10} y2={20} stroke={preset.gridColor || 'rgba(255,255,255,0.12)'} strokeWidth={0.5} />
                <line x1={0} y1={0} x2={20} y2={0} stroke={preset.majorGridColor || 'rgba(255,255,255,0.28)'} strokeWidth={0.9} />
                <line x1={0} y1={0} x2={0} y2={20} stroke={preset.majorGridColor || 'rgba(255,255,255,0.28)'} strokeWidth={0.9} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#preview-grid-${preset.id})`} />
            {/* Top Coordinate Header (A B C D) */}
            <rect x={0} y={0} width="100%" height={10} fill={preset.bgColor} fillOpacity={0.85} stroke={preset.borderColor || 'rgba(255,255,255,0.3)'} strokeWidth={0.8} />
            {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((char, i) => (
              <text key={char} x={16 + i * 24} y={7.5} fill={preset.numberColor || 'rgba(255,255,255,0.8)'} fontSize={6} fontFamily="monospace" textAnchor="middle">
                {char}
              </text>
            ))}
          </g>
        )}

        {/* Coordinate crosshairs */}
        {preset.styleType === 'technical-matrix' && (
          <g>
            <defs>
              <pattern id={`preview-grid-${preset.id}`} width={22} height={22} patternUnits="userSpaceOnUse">
                <path d="M 11 8 L 11 14 M 8 11 L 14 11" stroke={preset.gridColor || '#383e52'} strokeWidth={0.8} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#preview-grid-${preset.id})`} />
          </g>
        )}

        {/* Dot matrix */}
        {preset.styleType === 'dot-matrix' && (
          <g>
            <defs>
              <pattern id={`preview-grid-${preset.id}`} width={16} height={16} patternUnits="userSpaceOnUse">
                <circle cx={8} cy={8} r={1.1} fill={preset.gridColor || '#353a4a'} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#preview-grid-${preset.id})`} />
          </g>
        )}

        {/* Plain surface (no grid) */}
        {preset.styleType === 'plain' && <g />}
      </svg>

      {/* Miniature Sample Card Floating on Top to show Real Adaptive Contrast */}
      <div
        className={`relative z-10 w-20 h-11 rounded-md border p-1.5 flex flex-col justify-between transition-transform duration-200 group-hover:scale-105 ${
          isLight
            ? 'bg-white/95 border-zinc-900/15 shadow-[0_6px_16px_rgba(15,23,42,0.14)]'
            : 'bg-[#141417]/95 border-white/15 shadow-lg'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className={`w-6 h-1 rounded-full ${isLight ? 'bg-zinc-800/75' : 'bg-zinc-300/80'}`} />
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </div>
        <div className="space-y-0.5">
          <div className={`w-12 h-0.5 rounded ${isLight ? 'bg-zinc-600/45' : 'bg-zinc-400/55'}`} />
          <div className={`w-9 h-0.5 rounded ${isLight ? 'bg-zinc-500/35' : 'bg-zinc-500/45'}`} />
        </div>
      </div>

      {/* Selected Indicator Checkmark */}
      {isSelected && (
        <div className="absolute top-2 right-2 z-20 w-5 h-5 rounded-full bg-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] flex items-center justify-center shadow-lg ring-2 ring-white/40 animate-in zoom-in-75 duration-150">
          <Check size={11} strokeWidth={2.5} />
        </div>
      )}
    </div>
  );
};

export const BackgroundPicker: React.FC<BackgroundPickerProps> = ({
  isOpen,
  onClose,
  currentBackground,
  onSelectPreset,
  onApplyCustom,
  onUpdateContrast,
  onUpdateCustomColor,
}) => {
  const [activeCategory, setActiveCategory] = useState<BackgroundCategory>('cutting-mat');
  const [isColorWheelOpen, setIsColorWheelOpen] = useState(false);
  const wheelTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [customImage, setCustomImage] = useState<string>(
    currentBackground.custom?.imageData || ''
  );
  const [displayMode, setDisplayMode] = useState<'cover' | 'repeat' | 'contain'>(
    currentBackground.custom?.displayMode || 'cover'
  );
  const [opacity, setOpacity] = useState<number>(
    currentBackground.custom?.opacity ?? 0.35
  );
  const [overlayGrid, setOverlayGrid] = useState<'none' | 'dots' | 'lines' | 'cross'>(
    currentBackground.custom?.overlayGrid || 'dots'
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (currentBackground.type === 'custom') {
      setActiveCategory('custom');
      return;
    }
    const matched = BACKGROUND_PRESETS.find((p) => p.id === currentBackground.presetId);
    setActiveCategory(matched ? matched.category : 'cutting-mat');
  }, [isOpen, currentBackground.type, currentBackground.presetId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const { shouldRender, isExiting } = usePresence(isOpen, 165);
  const { style: glassStyle } = useGlassSurface('overlays', 'modal');
  if (!shouldRender) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      window.dispatchEvent(
        new CustomEvent('show-canvas-toast', {
          detail: { type: 'error', message: 'Please upload a valid image (PNG, JPG, WebP, SVG).' },
        })
      );
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      window.dispatchEvent(
        new CustomEvent('show-canvas-toast', {
          detail: { type: 'error', message: 'Image file is too large (15MB max).' },
        })
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImage(reader.result);
        onApplyCustom({
          imageData: reader.result,
          displayMode,
          opacity,
          overlayGrid,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCustomParamChange = (
    newMode: 'cover' | 'repeat' | 'contain',
    newOpacity: number,
    newGrid: 'none' | 'dots' | 'lines' | 'cross'
  ) => {
    setDisplayMode(newMode);
    setOpacity(newOpacity);
    setOverlayGrid(newGrid);
    if (customImage) {
      onApplyCustom({
        imageData: customImage,
        displayMode: newMode,
        opacity: newOpacity,
        overlayGrid: newGrid,
      });
    }
  };

  const clearCustomImage = () => {
    setCustomImage('');
    onSelectPreset('mat-classic-green');
  };

  const filteredPresets = BACKGROUND_PRESETS.filter(
    (preset) => preset.category === activeCategory
  );

  const currentCategoryInfo = BACKGROUND_CATEGORIES.find((c) => c.id === activeCategory);
  const activeBasePreset =
    BACKGROUND_PRESETS.find((p) => p.id === currentBackground.presetId) || BACKGROUND_PRESETS[0];
  const activeSurfaceColor = currentBackground.customColor || activeBasePreset.bgColor;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Surfaces and Cutting Mats"
      className={`fixed inset-0 z-50 bg-black/35 flex items-end sm:items-stretch justify-center sm:justify-end p-2 sm:p-4 select-none ${
        isExiting ? 'modal-backdrop-exit pointer-events-none' : 'modal-backdrop-animate'
      }`}
      onClick={onClose}
    >
      <div
        style={glassStyle}
        className={`ui-glass-modal ui-glass-radius w-full sm:w-[440px] max-w-full border overflow-hidden flex flex-col max-h-[64dvh] sm:max-h-full ${
          isExiting ? 'drawer-right-exit' : 'drawer-right-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--ui-divider)] flex items-center justify-between bg-[var(--modal-header-bg)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] flex items-center justify-center text-[var(--ui-accent-text)] shrink-0">
              <Grid size={15} />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-mono font-bold tracking-wider uppercase text-[var(--ui-text-primary)] truncate">
                Workspace Surfaces
              </h3>
              <p className="text-[11px] text-[var(--ui-text-muted)] mt-0.5 truncate">
                Click any mat or surface to preview it live
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Workspace Surfaces"
            className="p-1.5 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Categories Bar — clean 4-column grid so every tab stays visible without horizontal clipping */}
        <div className="px-3 sm:px-4 py-2 bg-[var(--modal-subbar-bg)] border-b border-[var(--ui-divider)] grid grid-cols-4 gap-1 text-[10.5px] font-mono shrink-0">
          {BACKGROUND_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-label={cat.label}
              onClick={() => {
                setActiveCategory(cat.id);
                if (cat.id === 'custom') setIsColorWheelOpen(false);
              }}
              className={`px-1.5 py-1.5 rounded-lg whitespace-nowrap transition-all flex items-center justify-center gap-1 min-w-0 ${
                activeCategory === cat.id
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-semibold shadow-sm'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <span className="truncate">{COMPACT_CATEGORY_LABELS[cat.id]}</span>
              <span
                className={`text-[9.5px] px-1 rounded-full font-sans ${
                  activeCategory === cat.id
                    ? 'bg-white/20 text-inherit'
                    : 'bg-[var(--ui-badge-bg)] text-[var(--ui-text-muted)]'
                }`}
              >
                {cat.count}
              </span>
            </button>
          ))}
        </div>

        {/* Category Description Banner + Grid Contrast Calibrator */}
        <div className="px-4 sm:px-5 py-2 bg-[var(--modal-item-bg)] border-b border-[var(--ui-divider)] text-[11px] text-[var(--ui-text-secondary)] font-sans flex items-center justify-between gap-3 flex-wrap shrink-0">
          <span className="flex-1 min-w-[180px] text-[var(--ui-text-muted)]">{currentCategoryInfo?.description}</span>

          {onUpdateContrast && activeCategory !== 'neutral' && activeCategory !== 'custom' && (
            <div className="flex items-center gap-2 text-[var(--ui-text-muted)] font-mono text-[10px] bg-[var(--ui-input-bg)] px-2.5 py-1 rounded border border-[var(--ui-input-border)] flex-shrink-0">
              <Sliders size={11} className="text-[var(--ui-text-muted)]" />
              <span>Contrast:</span>
              <input
                type="range"
                min="0.4"
                max="1.4"
                step="0.1"
                value={currentBackground.gridContrast ?? 1.0}
                onChange={(e) => onUpdateContrast(parseFloat(e.target.value))}
                style={{ accentColor: 'var(--ui-accent)' }}
                className="w-16 cursor-pointer h-1"
              />
              <span className="w-8 text-right text-[var(--ui-text-primary)] font-bold">
                {Math.round((currentBackground.gridContrast ?? 1.0) * 100)}%
              </span>
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
          {activeCategory !== 'custom' && onUpdateCustomColor && (
            <div className="relative mb-4 p-3 rounded-xl border border-[var(--ui-chrome-border)] bg-[var(--modal-subbar-bg)] flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-4 h-4 rounded-md border border-[var(--ui-chrome-border-strong)] flex-shrink-0 shadow-sm"
                    style={{ backgroundColor: activeSurfaceColor }}
                  />
                  <span className="text-[11px] font-mono font-semibold text-[var(--ui-text-primary)] truncate">
                    Custom Surface Color
                  </span>
                  <span className="text-[10px] font-mono text-[var(--ui-text-muted)] uppercase">
                    {activeSurfaceColor}
                  </span>
                </div>

                {currentBackground.customColor && (
                  <button
                    type="button"
                    data-testid="bg-color-reset-btn"
                    onClick={() => onUpdateCustomColor(undefined)}
                    title="Reset to theme default color"
                    className="flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--ui-divider-strong)] text-[10px] font-mono text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors flex-shrink-0"
                  >
                    <RotateCcw size={10} />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {SURFACE_COLOR_SWATCHES.map((sw) => {
                    const isActive =
                      activeSurfaceColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        data-testid={`bg-swatch-${sw.id}`}
                        onClick={() => onUpdateCustomColor(sw.hex)}
                        title={sw.label}
                        aria-label={`Set surface color ${sw.label}`}
                        aria-pressed={isActive}
                        className={`w-5 h-5 rounded-full border transition-transform ${
                          isActive
                            ? 'scale-115 ring-2 ring-[var(--ui-accent)] ring-offset-1 ring-offset-transparent border-white/60'
                            : 'border-black/25 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}
                </div>

                <button
                  ref={wheelTriggerRef}
                  type="button"
                  data-testid="bg-color-wheel-trigger"
                  onClick={() => setIsColorWheelOpen((prev) => !prev)}
                  aria-expanded={isColorWheelOpen}
                  aria-label="Pick any custom background color"
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-mono transition-colors ${
                    isColorWheelOpen || currentBackground.customColor
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] font-medium'
                      : 'border-[var(--ui-divider-strong)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                  }`}
                >
                  <SlidersHorizontal size={11} />
                  <span>Color Wheel</span>
                </button>
              </div>

              <ColorWheelPopover
                isOpen={isOpen && isColorWheelOpen}
                color={activeSurfaceColor}
                onChangeColor={(hex) => onUpdateCustomColor(hex)}
                onClose={() => setIsColorWheelOpen(false)}
                triggerRef={wheelTriggerRef}
                inline={true}
              />
            </div>
          )}

          {activeCategory !== 'custom' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredPresets.map((preset) => {
                const isSelected =
                  currentBackground.type === 'preset' &&
                  currentBackground.presetId === preset.id;
                const displayPreset = isSelected
                  ? derivePresetWithCustomColor(preset, currentBackground.customColor)
                  : preset;

                return (
                  <button
                    key={preset.id}
                    onClick={() => onSelectPreset(preset.id)}
                    className={`group relative rounded-xl border text-left overflow-hidden transition-all duration-150 flex flex-col ${
                      isSelected
                        ? 'border-[var(--ui-accent)] ring-2 ring-[var(--ui-accent-border)] shadow-xl scale-[1.01]'
                        : 'border-[var(--ui-chrome-border)] hover:border-[var(--ui-chrome-border-strong)] bg-[var(--modal-item-bg)]'
                    }`}
                  >
                    {/* Visual Preview Swatch */}
                    <PresetPreviewSwatch preset={displayPreset} isSelected={isSelected} />

                    {/* Metadata Footer */}
                    <div className="p-3 bg-[var(--modal-header-bg)] border-t border-[var(--ui-divider)] flex flex-col justify-between flex-1 gap-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-sans font-semibold text-[var(--ui-text-primary)] truncate">
                          {preset.name}
                        </span>
                        {preset.badge && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[var(--ui-badge-bg)] text-[var(--ui-text-muted)] whitespace-nowrap border border-[var(--ui-badge-border)]">
                            {preset.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-sans text-[var(--ui-text-muted)] line-clamp-2 leading-relaxed">
                        {preset.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            /* Custom Image Upload Tab */
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[var(--ui-chrome-border-strong)] hover:border-[var(--ui-accent)] rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[var(--modal-item-bg)] hover:bg-[var(--modal-item-hover)]"
              >
                <Upload size={24} className="text-[var(--ui-text-muted)] mb-2" />
                <p className="text-xs font-mono font-medium text-[var(--ui-text-primary)] text-center">
                  Click to upload custom texture, blueprint, or workspace image
                </p>
                <p className="text-[10px] font-mono text-[var(--ui-text-muted)] mt-1 text-center">
                  Supports PNG, JPG, WebP, SVG (Recommended: 1920×1080 or seamless repeating pattern)
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />

              {customImage && (
                <div className="p-4 rounded-xl border border-[var(--ui-chrome-border)] bg-[var(--modal-subbar-bg)] space-y-4 font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--ui-text-primary)] font-semibold flex items-center gap-2">
                      <ImageIcon size={14} className="text-[var(--ui-accent-text)]" />
                      Active Custom Surface
                    </span>
                    <button
                      type="button"
                      onClick={clearCustomImage}
                      className="p-1.5 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-danger-text)] hover:bg-[var(--ui-danger-bg)] flex items-center gap-1.5 text-[11px] transition-colors"
                    >
                      <Trash2 size={12} />
                      <span>Remove</span>
                    </button>
                  </div>

                  {/* Thumbnail Preview */}
                  <div className="relative h-36 rounded-lg overflow-hidden border border-[var(--ui-chrome-border-strong)] bg-[var(--ui-surface)] flex items-center justify-center">
                    <div
                      className="w-full h-full absolute inset-0"
                      style={{
                        backgroundImage: `url(${customImage})`,
                        backgroundSize: displayMode === 'repeat' ? 'auto' : displayMode,
                        backgroundRepeat: displayMode === 'repeat' ? 'repeat' : 'no-repeat',
                        backgroundPosition: 'center',
                        opacity,
                      }}
                    />
                    <div className="relative z-10 w-24 h-14 rounded border border-[var(--card-border)] bg-[var(--card-bg)] shadow-xl p-2 flex flex-col justify-between">
                      <div className="w-10 h-1 rounded-full bg-[var(--ui-text-muted)]" />
                      <div className="space-y-1">
                        <div className="w-14 h-1 bg-[var(--ui-text-subtle)] opacity-50 rounded" />
                        <div className="w-10 h-1 bg-[var(--ui-text-subtle)] opacity-40 rounded" />
                      </div>
                    </div>
                  </div>

                  {/* Parameters Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    {/* Display Mode */}
                    <div>
                      <label className="text-[10px] text-[var(--ui-text-muted)] block mb-1">Display Mode</label>
                      <div className="flex rounded-lg border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] p-0.5">
                        {(['cover', 'repeat', 'contain'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => handleCustomParamChange(mode, opacity, overlayGrid)}
                            className={`flex-1 py-1 rounded text-[10px] capitalize transition-colors ${
                              displayMode === mode
                                ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-medium shadow-sm'
                                : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Dimmer / Opacity */}
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-[var(--ui-text-muted)] mb-1">
                        <span className="flex items-center gap-1">
                          <Sliders size={11} />
                          <span>Surface Opacity</span>
                        </span>
                        <span className="font-mono text-[var(--ui-text-primary)]">{Math.round(opacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.05"
                        value={opacity}
                        onChange={(e) =>
                          handleCustomParamChange(
                            displayMode,
                            parseFloat(e.target.value),
                            overlayGrid
                          )
                        }
                        style={{ accentColor: 'var(--ui-accent)' }}
                        className="w-full cursor-pointer"
                      />
                    </div>

                    {/* Overlay Grid */}
                    <div>
                      <label className="text-[10px] text-[var(--ui-text-muted)] block mb-1">Overlay Grid</label>
                      <div className="flex rounded-lg border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] p-0.5">
                        {(['none', 'dots', 'lines', 'cross'] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => handleCustomParamChange(displayMode, opacity, g)}
                            className={`flex-1 py-1 rounded text-[10px] capitalize transition-colors ${
                              overlayGrid === g
                                ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-medium shadow-sm'
                                : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-[var(--modal-header-bg)] border-t border-[var(--ui-divider)] flex items-center justify-between text-[11px] font-mono text-[var(--ui-text-muted)] shrink-0">
          <span>Saved locally · Press Esc to close</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[var(--ui-accent)] hover:bg-[var(--ui-accent-hover)] text-[var(--ui-accent-solid-text)] rounded-lg text-xs font-sans font-medium transition-colors shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
