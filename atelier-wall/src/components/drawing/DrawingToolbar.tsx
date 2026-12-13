import React, { useRef, useState } from 'react';
import {
  PenTool,
  Pencil,
  Brush,
  Highlighter,
  Eraser,
  Lasso,
  Undo2,
  Redo2,
  Plus,
  X,
  Trash2,
  Copy,
  Hand,
  Check,
  SlidersHorizontal,
  Layers,
} from 'lucide-react';
import type {
  DrawingInkTool,
  DrawingTool,
  EraserMode,
  FavoritePenPreset,
} from '../../types/drawing';
import { DRAW_COLOR_PALETTE, DRAW_TOOL_DEFAULTS } from '../../utils/drawingEngine';
import { useGlassSurface } from '../../context/LiquidGlassContext';
import { usePresence } from '../../hooks/usePresence';
import { ColorWheelPopover } from './ColorWheelPopover';

interface DrawingToolbarProps {
  isOpen: boolean;
  activeTool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
  color: string;
  onChangeColor: (hex: string) => void;
  strokeWidth: number;
  onChangeWidth: (width: number) => void;
  opacity: number;
  onChangeOpacity: (opacity: number) => void;
  eraserMode: EraserMode;
  onChangeEraserMode: (mode: EraserMode) => void;
  eraserSize: number;
  onChangeEraserSize: (size: number) => void;
  palmRejection: boolean;
  onTogglePalmRejection: () => void;
  strokesBehindCards: boolean;
  onToggleStrokesLayer: () => void;
  favoritePens: FavoritePenPreset[];
  onApplyFavorite: (preset: FavoritePenPreset) => void;
  onSaveFavorite: () => void;
  onDeleteFavorite: (id: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  selectedStrokeCount: number;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onClearSelection: () => void;
  onClose: () => void;
  topClassName?: string;
}

const TOOL_ITEMS: {
  id: DrawingTool;
  label: string;
  icon: React.FC<{ size?: number; className?: string }>;
}[] = [
  { id: 'pen', label: 'Pen', icon: PenTool },
  { id: 'pencil', label: 'Pencil', icon: Pencil },
  { id: 'marker', label: 'Marker', icon: Brush },
  { id: 'highlighter', label: 'Highlighter', icon: Highlighter },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
  { id: 'select', label: 'Lasso', icon: Lasso },
];

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  isOpen,
  activeTool,
  onSelectTool,
  color,
  onChangeColor,
  strokeWidth,
  onChangeWidth,
  opacity,
  onChangeOpacity,
  eraserMode,
  onChangeEraserMode,
  eraserSize,
  onChangeEraserSize,
  palmRejection,
  onTogglePalmRejection,
  strokesBehindCards,
  onToggleStrokesLayer,
  favoritePens,
  onApplyFavorite,
  onSaveFavorite,
  onDeleteFavorite,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  selectedStrokeCount,
  onDuplicateSelected,
  onDeleteSelected,
  onClearSelection,
  onClose,
  topClassName = 'top-[68px] md:top-[76px]',
}) => {
  const { style: glassStyle } = useGlassSurface('floatingToolbar', 'elevated');
  const { shouldRender, isExiting } = usePresence(isOpen, 165);
  const [isWheelOpen, setIsWheelOpen] = useState(false);
  const [showMobileOptions, setShowMobileOptions] = useState(true);
  const wheelTriggerRef = useRef<HTMLButtonElement | null>(null);

  if (!shouldRender) return null;

  const isInkTool =
    activeTool === 'pen' ||
    activeTool === 'pencil' ||
    activeTool === 'marker' ||
    activeTool === 'highlighter';

  const toolConfig = isInkTool
    ? DRAW_TOOL_DEFAULTS[activeTool as DrawingInkTool]
    : null;

  const isCustomColor = !DRAW_COLOR_PALETTE.some(
    (s) => s.hex.toLowerCase() === color.toLowerCase()
  );

  return (
    <div
      data-testid="drawing-toolbar"
      role="region"
      aria-label="Freehand Drawing Controls"
      className={`fixed ${topClassName} left-1/2 -translate-x-1/2 z-40 w-max max-w-[calc(100vw-16px)] select-none transition-[top] duration-200 ease-out ${
        isExiting ? 'modal-card-exit pointer-events-none' : 'modal-card-animate'
      }`}
    >
      <div
        style={glassStyle}
        className="ui-elevated ui-glass-radius border px-2 sm:px-3 py-2 flex flex-col gap-2"
      >
        {/* Row 1: Scrollable Tools & Favorites + Pinned History & Done */}
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto scrollbar-none">
            {/* Primary Tool Selector */}
            <div
              role="radiogroup"
              aria-label="Drawing Tools"
              className="flex items-center gap-0.5 rounded-xl bg-[var(--ui-surface)] p-0.5 border border-[var(--ui-divider)] flex-shrink-0"
            >
              {TOOL_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    aria-label={item.id === 'select' ? 'Lasso & Select' : item.label}
                    title={item.id === 'select' ? 'Lasso & Select' : item.label}
                    data-testid={`draw-tool-${item.id}`}
                    onClick={() => onSelectTool(item.id)}
                    className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-[10px] text-[11px] font-medium whitespace-nowrap flex-shrink-0 transition-all duration-150 ${
                      isActive
                        ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] shadow-sm'
                        : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                    }`}
                  >
                    <Icon size={14} className="flex-shrink-0" />
                    <span className="hidden lg:inline">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:block h-5 w-[1px] bg-[var(--ui-divider)] mx-0.5 flex-shrink-0" />

            {/* Favorite Pen Presets (inline on sm+; accessible inside Row 2 tray on mobile) */}
            <div className="hidden sm:flex items-center gap-1 flex-shrink-0" aria-label="Favorite Pens">
              {favoritePens.map((fav) => {
                const matches =
                  activeTool === fav.tool &&
                  color.toLowerCase() === fav.color.toLowerCase() &&
                  Math.abs(strokeWidth - fav.width) < 0.25 &&
                  Math.abs(opacity - fav.opacity) < 0.03;

                return (
                  <div key={fav.id} className="group relative flex items-center flex-shrink-0">
                    <button
                      type="button"
                      data-testid={`favorite-pen-${fav.id}`}
                      onClick={() => onApplyFavorite(fav)}
                      title={`${fav.name} (${DRAW_TOOL_DEFAULTS[fav.tool].label}, ${fav.width}px)`}
                      className={`flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-lg border text-[10.5px] font-medium whitespace-nowrap transition-all ${
                        matches
                          ? 'border-[var(--ui-text-primary)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                          : 'border-[var(--ui-divider)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20 flex-shrink-0"
                        style={{ backgroundColor: fav.color, opacity: Math.max(0.45, fav.opacity) }}
                      />
                      <span className="hidden md:inline max-w-[78px] truncate">{fav.name}</span>
                    </button>
                    {favoritePens.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${fav.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFavorite(fav.id);
                        }}
                        className="hidden group-hover:flex absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] items-center justify-center shadow-sm"
                      >
                        <X size={9} />
                      </button>
                    )}
                  </div>
                );
              })}

              {isInkTool && favoritePens.length < 5 && (
                <button
                  type="button"
                  data-testid="save-favorite-pen-btn"
                  onClick={onSaveFavorite}
                  title="Save current pen to favorites"
                  aria-label="Save current pen to favorites"
                  className="flex items-center gap-1 px-2 py-1 rounded-lg border border-dashed border-[var(--ui-divider)] text-[10.5px] whitespace-nowrap flex-shrink-0 text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:border-[var(--ui-text-secondary)] transition-colors"
                >
                  <Plus size={12} />
                  <span className="hidden sm:inline">Save</span>
                </button>
              )}
            </div>
          </div>

          {/* Pinned Right Cluster: Undo/Redo, Palm Rejection & Done (never clipped) */}
          <div className="flex items-center gap-1 pl-1.5 border-l border-[var(--ui-divider)] flex-shrink-0">
            <button
              type="button"
              data-testid="draw-undo-btn"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo stroke"
              aria-label="Undo stroke"
              className="p-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              data-testid="draw-redo-btn"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo stroke"
              aria-label="Redo stroke"
              className="p-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <Redo2 size={14} />
            </button>

            <button
              type="button"
              data-testid="draw-layer-order-btn"
              aria-pressed={strokesBehindCards}
              onClick={onToggleStrokesLayer}
              title={
                strokesBehindCards
                  ? 'Strokes layer behind cards (click to layer above cards)'
                  : 'Strokes layer above cards (click to layer behind cards)'
              }
              className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
                strokesBehindCards
                  ? 'border-[var(--ui-chrome-border-strong)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                  : 'border-transparent text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <Layers size={12} />
              <span className="hidden xl:inline">
                {strokesBehindCards ? 'Behind Cards' : 'Above Cards'}
              </span>
            </button>

            <button
              type="button"
              data-testid="palm-rejection-toggle"
              aria-pressed={palmRejection}
              onClick={onTogglePalmRejection}
              title={
                palmRejection
                  ? 'Palm rejection active (ignores touch while stylus draws)'
                  : 'Palm rejection off'
              }
              className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
                palmRejection
                  ? 'border-[var(--ui-chrome-border-strong)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                  : 'border-transparent text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <Hand size={12} />
              <span className="hidden xl:inline">Palm Reject</span>
            </button>

            <button
              type="button"
              data-testid="draw-mobile-options-toggle"
              aria-expanded={showMobileOptions}
              aria-label={showMobileOptions ? 'Collapse ink options' : 'Expand ink options'}
              title={showMobileOptions ? 'Collapse options' : 'Expand options'}
              onClick={() => setShowMobileOptions((prev) => !prev)}
              className={`sm:hidden flex items-center gap-1 p-1.5 rounded-lg border transition-colors ${
                showMobileOptions
                  ? 'border-[var(--ui-chrome-border-strong)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                  : 'border-[var(--ui-divider)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/25 flex-shrink-0"
                style={{ backgroundColor: color }}
              />
              <SlidersHorizontal size={12} />
            </button>

            <button
              type="button"
              data-testid="draw-done-btn"
              onClick={onClose}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] text-[11px] font-medium whitespace-nowrap hover:opacity-90 active:scale-[0.98] transition-all flex-shrink-0"
            >
              <Check size={13} />
              <span className="hidden sm:inline">Done</span>
            </button>
          </div>
        </div>

        {/* Row 2: Contextual Controls (Ink Options / Eraser Options / Selection Actions; collapsible on mobile) */}
        <div
          className={`${
            showMobileOptions ? 'flex' : 'hidden sm:flex'
          } pt-1.5 border-t border-[var(--ui-divider)] flex-wrap items-center justify-between gap-2.5 text-[11px]`}
        >
          {isInkTool && toolConfig && (
            <>
              {/* Color Palette Swatches */}
              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5" role="group" aria-label="Ink colors">
                {DRAW_COLOR_PALETTE.map((swatch) => {
                  const active = color.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      data-testid={`draw-color-${swatch.id}`}
                      onClick={() => onChangeColor(swatch.hex)}
                      title={swatch.label}
                      aria-label={swatch.label}
                      aria-pressed={active}
                      className="w-7 h-7 sm:w-5.5 sm:h-5.5 rounded-full flex items-center justify-center transition-transform hover:scale-105"
                    >
                      <span
                        className={`w-5 h-5 sm:w-4.5 sm:h-4.5 rounded-full border transition-transform ${
                          active
                            ? 'scale-110 ring-2 ring-[var(--ui-text-primary)] ring-offset-1 ring-offset-transparent border-white/60'
                            : 'border-black/25'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </button>
                  );
                })}
                <button
                  ref={wheelTriggerRef}
                  type="button"
                  data-testid="draw-color-wheel-trigger"
                  onClick={() => setIsWheelOpen((prev) => !prev)}
                  aria-label="Open color wheel"
                  aria-expanded={isWheelOpen}
                  title="Infinite Color Wheel"
                  className={`ml-0.5 flex items-center gap-1 px-2 sm:px-1.5 h-7 sm:h-5 rounded-full border transition-all ${
                    isCustomColor || isWheelOpen
                      ? 'border-[var(--ui-text-primary)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                      : 'border-[var(--ui-chrome-border-strong)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                  }`}
                >
                  <span
                    className="w-3 h-3 sm:w-2.5 sm:h-2.5 rounded-full border border-black/25 flex-shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <SlidersHorizontal size={11} className="opacity-75" />
                </button>
              </div>

              {/* Thickness & Opacity Sliders */}
              <div className="grid grid-cols-2 sm:flex items-center gap-x-3 gap-y-2 sm:gap-4 w-full sm:w-auto">
                <label className="flex items-center gap-2 text-[var(--ui-text-secondary)] min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ui-text-muted)] shrink-0">
                    Size
                  </span>
                  <input
                    type="range"
                    data-testid="draw-width-slider"
                    min={toolConfig.minWidth}
                    max={toolConfig.maxWidth}
                    step={0.5}
                    value={strokeWidth}
                    onChange={(e) => onChangeWidth(parseFloat(e.target.value))}
                    className="w-full min-w-0 sm:w-24 accent-[var(--ui-text-primary)] cursor-pointer"
                  />
                  <span className="min-w-[34px] pl-1 text-right font-mono tabular-nums text-[10.5px] text-[var(--ui-text-primary)] shrink-0">
                    {strokeWidth}px
                  </span>
                </label>

                <label className="flex items-center gap-2 text-[var(--ui-text-secondary)] min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ui-text-muted)] shrink-0">
                    Opacity
                  </span>
                  <input
                    type="range"
                    data-testid="draw-opacity-slider"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={opacity}
                    onChange={(e) => onChangeOpacity(parseFloat(e.target.value))}
                    className="w-full min-w-0 sm:w-20 accent-[var(--ui-text-primary)] cursor-pointer"
                  />
                  <span className="min-w-[34px] pl-1 text-right font-mono tabular-nums text-[10.5px] text-[var(--ui-text-primary)] shrink-0">
                    {Math.round(opacity * 100)}%
                  </span>
                </label>
              </div>
            </>
          )}

          {activeTool === 'eraser' && (
            <div className="w-full flex flex-wrap items-center justify-between gap-3">
              <div
                role="radiogroup"
                aria-label="Eraser mode"
                className="flex items-center gap-1 rounded-lg bg-[var(--ui-surface)] p-0.5 border border-[var(--ui-divider)]"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={eraserMode === 'precision'}
                  data-testid="eraser-mode-precision"
                  onClick={() => onChangeEraserMode('precision')}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-medium transition-colors ${
                    eraserMode === 'precision'
                      ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)]'
                      : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)]'
                  }`}
                >
                  Precision Cut
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={eraserMode === 'stroke'}
                  data-testid="eraser-mode-stroke"
                  onClick={() => onChangeEraserMode('stroke')}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-medium transition-colors ${
                    eraserMode === 'stroke'
                      ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)]'
                      : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)]'
                  }`}
                >
                  Whole Stroke
                </button>
              </div>

              <label className="flex items-center gap-2 text-[var(--ui-text-secondary)]">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ui-text-muted)]">
                  Eraser Size
                </span>
                <input
                  type="range"
                  data-testid="eraser-size-slider"
                  min={10}
                  max={64}
                  step={2}
                  value={eraserSize}
                  onChange={(e) => onChangeEraserSize(parseInt(e.target.value, 10))}
                  className="w-24 sm:w-28 accent-[var(--ui-text-primary)] cursor-pointer"
                />
                <span className="w-9 text-right font-mono text-[10.5px] text-[var(--ui-text-primary)]">
                  {eraserSize}px
                </span>
              </label>
            </div>
          )}

          {activeTool === 'select' && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              {selectedStrokeCount > 0 ? (
                <>
                  <span className="text-[var(--ui-text-primary)] font-medium font-mono text-[10.5px]">
                    {selectedStrokeCount} {selectedStrokeCount === 1 ? 'stroke' : 'strokes'} selected
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="duplicate-selected-strokes-btn"
                      onClick={onDuplicateSelected}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--ui-divider)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
                    >
                      <Copy size={12} />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      data-testid="delete-selected-strokes-btn"
                      onClick={onDeleteSelected}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 size={12} />
                      <span>Delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClearSelection}
                      className="px-2 py-1 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                </>
              ) : (
                <span className="text-[var(--ui-text-muted)] text-[10.5px]">
                  Click a stroke or drag a lasso loop to select · Hold{' '}
                  <kbd className="px-1 py-0.5 rounded border border-[var(--ui-divider)] font-mono text-[9.5px] text-[var(--ui-text-secondary)]">
                    Space
                  </kbd>{' '}
                  to pan canvas
                </span>
              )}
            </div>
          )}

          {/* Mobile & Compact Sub-Row: Unclipped Favorite Pens (< sm) + Layer / Palm Rejection (< md) */}
          <div className="flex md:hidden w-full items-center justify-between gap-2 pt-1.5 border-t border-[var(--ui-divider)]">
            <div
              className="flex sm:hidden items-center gap-1 overflow-x-auto scrollbar-none flex-1 min-w-0 pr-3 [mask-image:linear-gradient(to_right,#000_calc(100%-16px),transparent)]"
              aria-label="Mobile Favorite Pens"
            >
              {favoritePens.map((fav) => {
                const matches =
                  activeTool === fav.tool &&
                  color.toLowerCase() === fav.color.toLowerCase() &&
                  Math.abs(strokeWidth - fav.width) < 0.25 &&
                  Math.abs(opacity - fav.opacity) < 0.03;
                return (
                  <div key={fav.id} className="flex items-center flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => onApplyFavorite(fav)}
                      title={`${fav.name} (${DRAW_TOOL_DEFAULTS[fav.tool].label}, ${fav.width}px)`}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10.5px] font-medium whitespace-nowrap flex-shrink-0 transition-all ${
                        matches
                          ? 'border-[var(--ui-text-primary)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                          : 'border-[var(--ui-divider)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20 flex-shrink-0"
                        style={{ backgroundColor: fav.color, opacity: Math.max(0.45, fav.opacity) }}
                      />
                      <span>{fav.name}</span>
                    </button>
                    {favoritePens.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${fav.name}`}
                        onClick={() => onDeleteFavorite(fav.id)}
                        className="ml-0.5 p-1 rounded-md text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]"
                      >
                        <X size={10} />
                      </button>
                    )}
                  </div>
                );
              })}

              {isInkTool && favoritePens.length < 5 && (
                <button
                  type="button"
                  onClick={onSaveFavorite}
                  title="Save current pen to favorites"
                  aria-label="Save current pen to favorites"
                  className="flex items-center gap-1 px-2 py-1 rounded-lg border border-dashed border-[var(--ui-divider)] text-[10.5px] whitespace-nowrap flex-shrink-0 text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]"
                >
                  <Plus size={11} />
                  <span>Save</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 flex-shrink-0 ml-auto">
              <button
                type="button"
                aria-pressed={strokesBehindCards}
                onClick={onToggleStrokesLayer}
                title={
                  strokesBehindCards
                    ? 'Strokes behind cards (tap for above cards)'
                    : 'Strokes above cards (tap for behind cards)'
                }
                className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                  strokesBehindCards
                    ? 'border-[var(--ui-chrome-border-strong)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                    : 'border-[var(--ui-divider)] text-[var(--ui-text-secondary)]'
                }`}
              >
                <Layers size={11} />
                <span>{strokesBehindCards ? 'Behind' : 'Above'}</span>
              </button>
              <button
                type="button"
                aria-pressed={palmRejection}
                onClick={onTogglePalmRejection}
                title={palmRejection ? 'Palm rejection active' : 'Palm rejection off'}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                  palmRejection
                    ? 'border-[var(--ui-chrome-border-strong)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                    : 'border-[var(--ui-divider)] text-[var(--ui-text-secondary)]'
                }`}
              >
                <Hand size={11} />
                <span>Palm</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Infinite Color Wheel Popover */}
      <ColorWheelPopover
        isOpen={isOpen && isInkTool && isWheelOpen}
        color={color}
        onChangeColor={onChangeColor}
        onClose={() => setIsWheelOpen(false)}
        triggerRef={wheelTriggerRef}
      />
    </div>
  );
};
