import React, { useRef, useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Copy,
  Trash2,
  SlidersHorizontal,
  RotateCcw,
  PencilLine,
} from 'lucide-react';
import type { HandwritingFontStyle, HandwritingNodeData } from '../types';
import { HANDWRITING_FONT_LIST } from '../constants/handwriting';
import { DRAW_COLOR_PALETTE } from '../utils/drawingEngine';
import { useGlassSurface } from '../context/LiquidGlassContext';
import { usePresence } from '../hooks/usePresence';
import { ColorWheelPopover } from './drawing/ColorWheelPopover';

interface HandwritingToolbarProps {
  nodeId: string | null;
  data: HandwritingNodeData | null;
  isVisible: boolean;
  onUpdate: (updates: Partial<HandwritingNodeData>, takeHistory?: boolean) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onEditText: () => void;
  topClassName?: string;
}

export const HandwritingToolbar: React.FC<HandwritingToolbarProps> = ({
  nodeId,
  data,
  isVisible,
  onUpdate,
  onDuplicate,
  onDelete,
  onEditText,
  topClassName = 'top-[68px] md:top-[76px]',
}) => {
  const { style: glassStyle } = useGlassSurface('floatingToolbar', 'elevated');
  const { shouldRender, isExiting } = usePresence(isVisible && Boolean(data), 165);
  const [isWheelOpen, setIsWheelOpen] = useState(false);
  const [showMobileOptions, setShowMobileOptions] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const wheelTriggerRef = useRef<HTMLButtonElement | null>(null);
  const sliderHistoryTakenRef = useRef(false);

  if (!shouldRender || !data || !nodeId) return null;

  const fontStyle: HandwritingFontStyle = data.fontStyle || 'casual';
  const fontSize = data.fontSize || 28;
  const color = data.color || '#f4f4f5';
  const letterSpacing = typeof data.letterSpacing === 'number' ? data.letterSpacing : 0;
  const lineHeight = data.lineHeight || 1.35;
  const textAlign = data.textAlign || 'left';
  const opacity = typeof data.opacity === 'number' ? data.opacity : 0.96;
  const rotation = typeof data.rotation === 'number' ? data.rotation : 0;

  const isCustomColor = !DRAW_COLOR_PALETTE.some(
    (s) => s.hex.toLowerCase() === color.toLowerCase()
  );

  const handleSliderStart = () => {
    if (!sliderHistoryTakenRef.current) {
      sliderHistoryTakenRef.current = true;
      window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    }
  };

  const handleSliderEnd = () => {
    sliderHistoryTakenRef.current = false;
  };

  return (
    <div
      data-testid="handwriting-toolbar"
      role="region"
      aria-label="Handwritten Text Controls"
      className={`fixed ${topClassName} left-1/2 -translate-x-1/2 z-40 w-max max-w-[calc(100vw-16px)] select-none transition-[top] duration-200 ease-out ${
        isExiting ? 'modal-card-exit pointer-events-none' : 'modal-card-animate'
      }`}
    >
      <div
        style={glassStyle}
        className="ui-elevated ui-glass-radius border px-2.5 sm:px-3 py-2 flex flex-col gap-2"
      >
        {/* Row 1: Font Styles + Actions */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div
            role="radiogroup"
            aria-label="Handwriting font style"
            className="flex items-center gap-0.5 rounded-xl bg-[var(--ui-surface)] p-0.5 pr-3 sm:pr-0.5 border border-[var(--ui-divider)] overflow-x-auto scrollbar-none flex-1 min-w-0 max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%-18px),transparent)]"
          >
            {HANDWRITING_FONT_LIST.map((font) => {
              const active = fontStyle === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-testid={`hw-font-${font.id}`}
                  title={font.subtitle}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onUpdate({ fontStyle: font.id }, true)}
                  style={{ fontFamily: font.fontFamily }}
                  className={`px-2.5 py-1 rounded-[9px] text-[15px] leading-none whitespace-nowrap flex-shrink-0 transition-all duration-150 ${
                    active
                      ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] shadow-sm'
                      : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                  }`}
                >
                  {font.label}
                </button>
              );
            })}
          </div>

          {/* Right Pinned Node Actions */}
          <div className="flex items-center gap-1 pl-1.5 border-l border-[var(--ui-divider)] flex-shrink-0">
            <button
              type="button"
              data-testid="hw-edit-btn"
              onClick={onEditText}
              title="Edit text (Double-click)"
              aria-label="Edit text"
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
            >
              <PencilLine size={13} />
              <span className="hidden sm:inline">Edit</span>
            </button>

            {rotation !== 0 && (
              <button
                type="button"
                data-testid="hw-reset-rotation-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onUpdate({ rotation: 0 }, true)}
                title="Reset rotation to 0°"
                aria-label="Reset rotation"
                className="flex items-center gap-1 px-1.5 py-1 rounded-lg border border-[var(--ui-divider)] font-mono text-[10px] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
              >
                <RotateCcw size={11} />
                <span>{rotation}°</span>
              </button>
            )}

            <button
              type="button"
              data-testid="hw-duplicate-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onDuplicate}
              title="Duplicate handwritten text"
              aria-label="Duplicate handwritten text"
              className="p-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
            >
              <Copy size={13} />
            </button>

            <button
              type="button"
              data-testid="hw-mobile-options-toggle"
              aria-expanded={showMobileOptions}
              aria-label={showMobileOptions ? 'Collapse style options' : 'Expand style options'}
              title={showMobileOptions ? 'Collapse style options' : 'Expand style options'}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setShowMobileOptions((prev) => {
                  if (prev) setIsWheelOpen(false);
                  return !prev;
                });
              }}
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
              data-testid="hw-delete-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onDelete}
              title="Delete handwritten text"
              aria-label="Delete handwritten text"
              className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {/* Row 2: Color, Alignment, Size, Letter Spacing, Line Height, Opacity (collapsible on mobile) */}
        <div
          className={`${
            showMobileOptions ? 'flex' : 'hidden sm:flex'
          } pt-1.5 border-t border-[var(--ui-divider)] flex-wrap items-center gap-3 text-[11px]`}
        >
          {/* Ink Colors + Color Wheel */}
          <div className="flex items-center gap-1 sm:gap-1.5" role="group" aria-label="Text colors">
            {DRAW_COLOR_PALETTE.slice(0, 6).map((swatch) => {
              const active = color.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  data-testid={`hw-color-${swatch.id}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onUpdate({ color: swatch.hex }, true)}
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
              data-testid="hw-color-wheel-trigger"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setIsWheelOpen((prev) => !prev)}
              aria-label="Open text color wheel"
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

          <div className="h-4 w-[1px] bg-[var(--ui-divider)] hidden sm:block" />

          {/* Text Alignment */}
          <div
            role="radiogroup"
            aria-label="Text alignment"
            className="flex items-center gap-0.5 rounded-lg bg-[var(--ui-surface)] p-0.5 border border-[var(--ui-divider)]"
          >
            {(
              [
                { id: 'left', label: 'Align left', icon: AlignLeft },
                { id: 'center', label: 'Align center', icon: AlignCenter },
                { id: 'right', label: 'Align right', icon: AlignRight },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = textAlign === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={item.label}
                  data-testid={`hw-align-${item.id}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onUpdate({ textAlign: item.id }, true)}
                  className={`p-1 rounded-md transition-colors ${
                    active
                      ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)]'
                      : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)]'
                  }`}
                >
                  <Icon size={12} />
                </button>
              );
            })}
          </div>

          {/* Sliders: Size, Letter Spacing, Line Height, Opacity */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-3.5 gap-y-2 w-full sm:w-auto">
            <label className="flex items-center gap-2 text-[var(--ui-text-secondary)] min-w-0">
              <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--ui-text-muted)] w-8 sm:w-auto shrink-0">
                Size
              </span>
              <input
                type="range"
                data-testid="hw-size-slider"
                min={14}
                max={72}
                step={1}
                value={fontSize}
                onPointerDown={handleSliderStart}
                onPointerUp={handleSliderEnd}
                onChange={(e) => onUpdate({ fontSize: parseInt(e.target.value, 10) })}
                className="w-full min-w-0 sm:w-20 accent-[var(--ui-text-primary)] cursor-pointer"
              />
              <span className="min-w-[26px] pl-1 text-right font-mono tabular-nums text-[10px] text-[var(--ui-text-primary)] shrink-0">
                {fontSize}
              </span>
            </label>

            <label className="flex items-center gap-2 text-[var(--ui-text-secondary)] min-w-0">
              <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--ui-text-muted)] w-8 sm:w-auto shrink-0">
                Track
              </span>
              <input
                type="range"
                data-testid="hw-spacing-slider"
                min={-1}
                max={8}
                step={0.5}
                value={letterSpacing}
                onPointerDown={handleSliderStart}
                onPointerUp={handleSliderEnd}
                onChange={(e) => onUpdate({ letterSpacing: parseFloat(e.target.value) })}
                className="w-full min-w-0 sm:w-16 accent-[var(--ui-text-primary)] cursor-pointer"
              />
              <span className="min-w-[26px] pl-1 text-right font-mono tabular-nums text-[10px] text-[var(--ui-text-primary)] shrink-0">
                {letterSpacing}
              </span>
            </label>

            <label className="flex items-center gap-2 text-[var(--ui-text-secondary)] min-w-0">
              <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--ui-text-muted)] w-8 sm:w-auto shrink-0">
                Line
              </span>
              <input
                type="range"
                data-testid="hw-lineheight-slider"
                min={1.0}
                max={2.2}
                step={0.05}
                value={lineHeight}
                onPointerDown={handleSliderStart}
                onPointerUp={handleSliderEnd}
                onChange={(e) => onUpdate({ lineHeight: parseFloat(e.target.value) })}
                className="w-full min-w-0 sm:w-16 accent-[var(--ui-text-primary)] cursor-pointer"
              />
              <span className="min-w-[30px] pl-1 text-right font-mono tabular-nums text-[10px] text-[var(--ui-text-primary)] shrink-0">
                {lineHeight.toFixed(2)}
              </span>
            </label>

            <label className="flex items-center gap-2 text-[var(--ui-text-secondary)] min-w-0">
              <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--ui-text-muted)] w-8 sm:w-auto shrink-0">
                Ink
              </span>
              <input
                type="range"
                data-testid="hw-opacity-slider"
                min={0.2}
                max={1}
                step={0.05}
                value={opacity}
                onPointerDown={handleSliderStart}
                onPointerUp={handleSliderEnd}
                onChange={(e) => onUpdate({ opacity: parseFloat(e.target.value) })}
                className="w-full min-w-0 sm:w-16 accent-[var(--ui-text-primary)] cursor-pointer"
              />
              <span className="min-w-[32px] pl-1 text-right font-mono tabular-nums text-[10px] text-[var(--ui-text-primary)] shrink-0">
                {Math.round(opacity * 100)}%
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Infinite Text Color Wheel Popover */}
      <ColorWheelPopover
        isOpen={isVisible && isWheelOpen}
        color={color}
        onChangeColor={(hex) => onUpdate({ color: hex })}
        onClose={() => setIsWheelOpen(false)}
        triggerRef={wheelTriggerRef}
      />
    </div>
  );
};
