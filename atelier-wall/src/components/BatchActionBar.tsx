import React, { useRef, useState } from 'react';
import {
  Palette,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  Copy,
  Trash2,
  X,
  Layers,
  Split,
  BringToFront,
  SendToBack,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  SlidersHorizontal,
} from 'lucide-react';
import type { CustomNode, CardColor } from '../types';
import { COLOR_OPTIONS } from '../constants/theme';
import { DRAW_COLOR_PALETTE } from '../utils/drawingEngine';
import { formatShortcut } from '../utils/shortcuts';
import { useGlassSurface } from '../context/LiquidGlassContext';
import { ColorWheelPopover } from './drawing/ColorWheelPopover';

interface BatchActionBarProps {
  selectedNodes: CustomNode[];
  onBatchColor: (color: CardColor) => void;
  onBatchInkColor?: (hex: string, takeHistory?: boolean) => void;
  onBatchAlignHorizontal?: () => void;
  onBatchAlignVertical?: () => void;
  onBatchDuplicate: () => void;
  onBatchDelete: () => void;
  onDeselectAll: () => void;
  onBatchGroup?: () => void;
  showRulers?: boolean;
  // Enhanced overlap and positioning props
  hasOverlaps?: boolean;
  onResolveOverlaps?: () => void;
  onDistributeHorizontal?: () => void;
  onDistributeVertical?: () => void;
  onAlign?: (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  topClassName?: string;
}

export const BatchActionBar: React.FC<BatchActionBarProps> = ({
  selectedNodes,
  onBatchColor,
  onBatchInkColor,
  onBatchDuplicate,
  onBatchDelete,
  onDeselectAll,
  onBatchGroup,
  showRulers = true,
  hasOverlaps = false,
  onResolveOverlaps,
  onDistributeHorizontal,
  onDistributeVertical,
  onAlign,
  onBringToFront,
  onSendToBack,
  topClassName,
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showAlignMenu, setShowAlignMenu] = useState(false);
  const [isWheelOpen, setIsWheelOpen] = useState(false);
  const wheelTriggerRef = useRef<HTMLButtonElement | null>(null);
  const wheelSnapshotTakenRef = useRef(false);
  const { style: glassStyle } = useGlassSurface('batchBar', 'chrome');

  if (selectedNodes.length < 2) return null;

  const allHandwriting = selectedNodes.every((n) => n.type === 'handwriting');
  const firstHandwritingColor =
    typeof selectedNodes[0]?.data?.color === 'string' && selectedNodes[0].data.color.startsWith('#')
      ? selectedNodes[0].data.color
      : '#f4f4f5';
  const sharedInkHex = allHandwriting
    ? selectedNodes.every(
        (n) =>
          typeof n.data?.color === 'string' &&
          n.data.color.toLowerCase() === firstHandwritingColor.toLowerCase()
      )
      ? firstHandwritingColor
      : null
    : null;
  const activeWheelHex = sharedInkHex || firstHandwritingColor;
  const isCustomInkColor =
    Boolean(sharedInkHex) &&
    !DRAW_COLOR_PALETTE.some((s) => s.hex.toLowerCase() === sharedInkHex!.toLowerCase());

  const resolvedTopClass =
    topClassName || (showRulers ? 'top-[68px] md:top-[76px]' : 'top-[54px] md:top-16');

  return (
    <div
      data-testid="batch-action-bar"
      className={`fixed ${resolvedTopClass} left-1/2 -translate-x-1/2 z-40 pointer-events-auto w-max max-w-[calc(100vw-16px)] select-none font-mono toast-animate transition-[top] duration-200 ease-out`}
    >
      <div
        style={glassStyle}
        className="w-full ui-chrome ui-glass-radius flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 p-1 border text-xs transition-all"
      >
        {/* Selection Count Badge */}
        <div className="px-2.5 py-1 text-[11px] font-mono text-[var(--ui-text-primary)] font-semibold bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] rounded-lg shrink-0">
          {selectedNodes.length} selected
        </div>

        {/* 1-Click Smart De-Overlap Button (if cards collide) */}
        {hasOverlaps && onResolveOverlaps && (
          <button
            onClick={onResolveOverlaps}
            className="btn-tactile flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--ui-warning-bg)] border border-[var(--ui-warning-border)] text-[var(--ui-warning-text)] hover:brightness-110 transition-all font-sans font-medium shrink-0"
            title="Automatically push overlapping cards apart with 24px clearance"
          >
            <Split size={13} />
            <span className="text-[11px]">De-Overlap</span>
          </button>
        )}

        <div className="h-3.5 w-[1px] bg-[var(--ui-divider)] mx-0.5 shrink-0" />

        {/* Batch Color Button */}
        <button
          onClick={() => {
            setShowColorPicker((prev) => {
              if (prev) {
                setIsWheelOpen(false);
                wheelSnapshotTakenRef.current = false;
              }
              return !prev;
            });
            setShowAlignMenu(false);
          }}
          className={`btn-tactile flex items-center gap-1.5 px-2 py-1 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0 ${
            showColorPicker ? 'bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]' : ''
          }`}
          title={allHandwriting ? 'Batch Change Ink Color' : 'Batch Change Color'}
        >
          <Palette size={13} className="text-[var(--ui-text-muted)]" />
          <span className="text-[11px] font-sans">{allHandwriting ? 'Ink' : 'Color'}</span>
        </button>

        {/* Distribute Evenly (Horizontal & Vertical) */}
        {onDistributeHorizontal && (
          <button
            onClick={onDistributeHorizontal}
            className="btn-tactile flex items-center gap-1 px-2 py-1 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
            title="Space selected cards horizontally with equal 24px gaps (no overlap)"
          >
            <AlignHorizontalDistributeCenter size={13} />
            <span className="hidden sm:inline text-[11px] font-sans">Space H</span>
          </button>
        )}

        {onDistributeVertical && (
          <button
            onClick={onDistributeVertical}
            className="btn-tactile flex items-center gap-1 px-2 py-1 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
            title="Space selected cards vertically with equal 24px gaps (no overlap)"
          >
            <AlignVerticalDistributeCenter size={13} />
            <span className="hidden sm:inline text-[11px] font-sans">Space V</span>
          </button>
        )}

        {/* Align Edge Dropdown */}
        {onAlign && (
          <button
            onClick={() => {
              setShowAlignMenu(!showAlignMenu);
              setShowColorPicker(false);
              setIsWheelOpen(false);
              wheelSnapshotTakenRef.current = false;
            }}
            className={`btn-tactile flex items-center gap-1 px-2 py-1 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0 ${
              showAlignMenu ? 'bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]' : ''
            }`}
            title="Align Selected Cards along Edges"
          >
            <AlignLeft size={13} />
            <span className="hidden sm:inline text-[11px] font-sans">Align</span>
          </button>
        )}

        {/* Bring to Front / Send to Back */}
        {onBringToFront && (
          <button
            onClick={onBringToFront}
            className="btn-tactile p-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
            title="Bring Selection to Front (Hotkey: ])"
          >
            <BringToFront size={13} />
          </button>
        )}

        {onSendToBack && (
          <button
            onClick={onSendToBack}
            className="btn-tactile p-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
            title="Send Selection to Back (Hotkey: [)"
          >
            <SendToBack size={13} />
          </button>
        )}

        {/* Group into Zone / Cluster */}
        {onBatchGroup && (
          <button
            onClick={onBatchGroup}
            className="btn-tactile flex items-center gap-1.5 px-2 py-1 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
            title="Enclose Selected Cards in a Zone Cluster"
          >
            <Layers size={13} />
            <span className="hidden sm:inline text-[11px] font-sans">Group Zone</span>
          </button>
        )}

        {/* Duplicate Selection */}
        <button
          onClick={onBatchDuplicate}
          className="btn-tactile p-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
          title={`Duplicate Selection (${formatShortcut('D')})`}
        >
          <Copy size={13} />
        </button>

        {/* Delete Selection */}
        <button
          onClick={onBatchDelete}
          className="btn-tactile p-1.5 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-danger-text)] hover:bg-[var(--ui-danger-bg)] transition-colors shrink-0"
          title="Delete Selection (Delete / Backspace)"
        >
          <Trash2 size={13} />
        </button>

        <div className="h-3.5 w-[1px] bg-[var(--ui-divider)] mx-0.5 shrink-0" />

        {/* Deselect All */}
        <button
          onClick={onDeselectAll}
          className="btn-tactile p-1 rounded-md text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
          title="Deselect All (Esc)"
        >
          <X size={13} />
        </button>
      </div>

      {/* Color / Ink Swatch Popover anchored cleanly below entire BatchActionBar */}
      {showColorPicker && (
        <div
          style={glassStyle}
          className="popover-animate ui-elevated absolute top-full left-1/2 -translate-x-1/2 mt-1.5 p-1.5 border rounded-lg flex items-center gap-1.5 z-50 backdrop-blur-xl"
        >
          {allHandwriting && onBatchInkColor ? (
            <>
              {DRAW_COLOR_PALETTE.slice(0, 6).map((swatch) => {
                const active = sharedInkHex?.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => {
                      onBatchInkColor(swatch.hex, true);
                      setIsWheelOpen(false);
                      setShowColorPicker(false);
                      wheelSnapshotTakenRef.current = false;
                    }}
                    aria-label={swatch.label}
                    title={swatch.label}
                    className="w-5 h-5 rounded-full flex items-center justify-center hover:scale-120 transition-transform"
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full shadow-sm border ${
                        active
                          ? 'ring-2 ring-[var(--ui-text-primary)] border-white/60 scale-110'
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
                onClick={() => {
                  setIsWheelOpen((prev) => {
                    if (prev) wheelSnapshotTakenRef.current = false;
                    return !prev;
                  });
                }}
                aria-label="Open batch ink color wheel"
                aria-expanded={isWheelOpen}
                title="Infinite Color Wheel"
                className={`ml-0.5 flex items-center gap-1 px-1.5 h-5 rounded-full border transition-all ${
                  isCustomInkColor || isWheelOpen
                    ? 'border-[var(--ui-text-primary)] bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)]'
                    : 'border-[var(--ui-chrome-border-strong)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/25 flex-shrink-0"
                  style={{ backgroundColor: activeWheelHex }}
                />
                <SlidersHorizontal size={10} className="opacity-75" />
              </button>

              <ColorWheelPopover
                isOpen={isWheelOpen}
                color={activeWheelHex}
                onChangeColor={(hex) => {
                  const takeHistory = !wheelSnapshotTakenRef.current;
                  wheelSnapshotTakenRef.current = true;
                  onBatchInkColor(hex, takeHistory);
                }}
                onClose={() => {
                  setIsWheelOpen(false);
                  wheelSnapshotTakenRef.current = false;
                }}
                triggerRef={wheelTriggerRef}
                align="left"
              />
            </>
          ) : (
            COLOR_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  onBatchColor(opt.id);
                  setShowColorPicker(false);
                }}
                className="w-5 h-5 rounded-full flex items-center justify-center hover:scale-125 transition-transform"
                title={opt.label}
              >
                <span className={`w-3.5 h-3.5 rounded-full ${opt.dotClass} shadow-sm ring-1 ring-black/15`} />
              </button>
            ))
          )}
        </div>
      )}

      {/* Align Edge Popover anchored cleanly below entire BatchActionBar */}
      {showAlignMenu && onAlign && (
        <div
          style={glassStyle}
          className="popover-animate ui-elevated absolute top-full left-1/2 -translate-x-1/2 mt-1.5 p-1 border rounded-lg flex flex-col gap-0.5 z-50 min-w-[136px] font-mono text-[10px] backdrop-blur-xl"
        >
          <button
            onClick={() => {
              onAlign('left');
              setShowAlignMenu(false);
            }}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] text-left font-sans"
          >
            <AlignLeft size={12} />
            <span>Align Left</span>
          </button>
          <button
            onClick={() => {
              onAlign('center');
              setShowAlignMenu(false);
            }}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] text-left font-sans"
          >
            <AlignCenter size={12} />
            <span>Align Center X</span>
          </button>
          <button
            onClick={() => {
              onAlign('right');
              setShowAlignMenu(false);
            }}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] text-left font-sans"
          >
            <AlignRight size={12} />
            <span>Align Right</span>
          </button>
          <div className="h-[1px] bg-[var(--ui-divider)] my-0.5" />
          <button
            onClick={() => {
              onAlign('top');
              setShowAlignMenu(false);
            }}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] text-left font-sans"
          >
            <AlignStartVertical size={12} />
            <span>Align Top</span>
          </button>
          <button
            onClick={() => {
              onAlign('middle');
              setShowAlignMenu(false);
            }}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] text-left font-sans"
          >
            <AlignCenterVertical size={12} />
            <span>Align Center Y</span>
          </button>
          <button
            onClick={() => {
              onAlign('bottom');
              setShowAlignMenu(false);
            }}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] text-left font-sans"
          >
            <AlignEndVertical size={12} />
            <span>Align Bottom</span>
          </button>
        </div>
      )}
    </div>
  );
};
