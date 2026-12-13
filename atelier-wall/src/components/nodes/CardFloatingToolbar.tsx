import React, { useState, useEffect, useRef } from 'react';
import { NodeToolbar, Position } from '@xyflow/react';
import {
  Tag,
  Maximize2,
  Layers,
  Pin,
  PinOff,
  ChevronDown,
  ChevronUp,
  Copy,
  Trash2,
  Split,
  BringToFront,
  SendToBack,
} from 'lucide-react';
import type { CardColor, CardSizePreset } from '../../types';
import { COLOR_OPTIONS, ARCHIVE_THEMES } from '../../constants/theme';
import { useGlassSurface } from '../../context/LiquidGlassContext';

interface CardFloatingToolbarProps {
  isVisible: boolean;
  color: CardColor;
  onColorChange?: (color: CardColor) => void;
  sizePreset?: CardSizePreset;
  onSizePresetChange?: (preset: CardSizePreset) => void;
  pinned: boolean;
  onTogglePin: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onToggleTagInput?: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  onSeparateOverlap?: () => void;
  isOverlapping?: boolean;
  extraLeadingActions?: React.ReactNode;
}

type OpenMenu = 'color' | 'size' | 'layer' | null;

export const CardFloatingToolbar: React.FC<CardFloatingToolbarProps> = ({
  isVisible,
  color,
  onColorChange,
  sizePreset = 'M',
  onSizePresetChange,
  pinned,
  onTogglePin,
  collapsed = false,
  onToggleCollapse,
  onToggleTagInput,
  onDuplicate,
  onDelete,
  onBringToFront,
  onSendToBack,
  onSeparateOverlap,
  isOverlapping = false,
  extraLeadingActions,
}) => {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { style: glassStyle } = useGlassSurface('floatingToolbar', 'elevated');
  const themeTokens = ARCHIVE_THEMES[color] || ARCHIVE_THEMES.slate;

  useEffect(() => {
    if (!isVisible) {
      setOpenMenu(null);
    }
  }, [isVisible]);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenu]);

  return (
    <NodeToolbar
      position={Position.Top}
      isVisible={isVisible}
      offset={10}
      className="z-50"
    >
      <div
        ref={toolbarRef}
        onMouseDown={(e) => e.stopPropagation()}
        style={glassStyle}
        className="toolbar-float-enter ui-elevated ui-glass-radius flex flex-wrap sm:flex-nowrap items-center justify-center gap-0.5 p-1 border select-none font-mono text-xs max-w-[calc(100vw-24px)]"
      >
        {extraLeadingActions}

        {isOverlapping && onSeparateOverlap && (
          <button
            type="button"
            onClick={onSeparateOverlap}
            aria-label="Separate overlapping cards"
            title="Separate overlapping cards (24px clearance)"
            className="btn-tactile flex items-center gap-1 px-2 h-7 rounded-lg bg-[var(--ui-warning-bg)] text-[var(--ui-warning-text)] hover:brightness-110 border border-[var(--ui-warning-border)] font-sans text-[11px] font-medium"
          >
            <Split size={12} />
            <span>Separate</span>
          </button>
        )}

        {/* Color Picker */}
        {onColorChange && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'color' ? null : 'color'))}
              aria-label={`Card color: ${color}`}
              title={`Card color: ${color}`}
              className={`btn-tactile w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                openMenu === 'color' ? 'bg-[var(--ui-chrome-active)]' : 'hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <span className={`w-3 h-3 rounded-full ${themeTokens.dotColor} ring-1 ring-black/15`} />
            </button>

            {openMenu === 'color' && (
              <div className="popover-animate ui-elevated absolute left-0 top-9 z-50 p-1.5 rounded-xl border flex gap-1.5 backdrop-blur-xl">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onColorChange(c.id);
                      setOpenMenu(null);
                    }}
                    aria-label={c.label}
                    title={c.label}
                    className={`w-4 h-4 rounded-full ${c.dotClass} transition-transform hover:scale-125 ${
                      color === c.id ? 'ring-2 ring-[var(--ui-accent)] ring-offset-1 ring-offset-transparent' : ''
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Size Preset */}
        {onSizePresetChange && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'size' ? null : 'size'))}
              aria-label={`Card width preset: ${sizePreset}`}
              title={`Card Width: ${sizePreset}`}
              className={`btn-tactile px-2 h-7 rounded-lg flex items-center gap-1 text-[11px] transition-colors ${
                openMenu === 'size'
                  ? 'bg-[var(--ui-chrome-active)] text-[var(--ui-text-primary)]'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <Maximize2 size={11} />
              <span className="uppercase">{sizePreset}</span>
            </button>

            {openMenu === 'size' && (
              <div className="popover-animate ui-elevated absolute left-0 top-9 z-50 p-1 rounded-xl border flex flex-col gap-0.5 min-w-[136px] font-mono text-[11px] backdrop-blur-xl">
                <div className="px-2 py-1 text-[var(--ui-text-muted)] text-[10px] uppercase tracking-wider border-b border-[var(--ui-divider)]">
                  Card Width
                </div>
                {[
                  { id: 'S', label: 'S · 260px', desc: 'Compact' },
                  { id: 'M', label: 'M · 320px', desc: 'Standard' },
                  { id: 'L', label: 'L · 440px', desc: 'Wide' },
                  { id: 'XL', label: 'XL · 600px', desc: 'Panorama' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onSizePresetChange(s.id as CardSizePreset);
                      setOpenMenu(null);
                    }}
                    className={`px-2 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                      sizePreset === s.id
                        ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-semibold'
                        : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                    }`}
                  >
                    <span>{s.label}</span>
                    <span className={`text-[10px] ${sizePreset === s.id ? 'opacity-85' : 'text-[var(--ui-text-muted)]'}`}>
                      {s.desc}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tag Input Trigger */}
        {onToggleTagInput && (
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onToggleTagInput();
            }}
            aria-label="Add tag"
            title="Add tag"
            className="btn-tactile w-7 h-7 rounded-lg flex items-center justify-center text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
          >
            <Tag size={12} />
          </button>
        )}

        {/* Layer Order */}
        {(onBringToFront || onSendToBack) && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'layer' ? null : 'layer'))}
              aria-label="Layer order"
              title="Layer Order (Front / Back)"
              className={`btn-tactile w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                openMenu === 'layer'
                  ? 'bg-[var(--ui-chrome-active)] text-[var(--ui-text-primary)]'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <Layers size={12} />
            </button>

            {openMenu === 'layer' && (
              <div className="popover-animate ui-elevated absolute right-0 top-9 z-50 p-1 rounded-xl border flex flex-col gap-0.5 min-w-[148px] font-sans text-xs backdrop-blur-xl">
                <div className="px-2 py-1 text-[var(--ui-text-muted)] text-[10px] font-mono uppercase tracking-wider border-b border-[var(--ui-divider)]">
                  Layering
                </div>
                {onBringToFront && (
                  <button
                    type="button"
                    onClick={() => {
                      onBringToFront();
                      setOpenMenu(null);
                    }}
                    className="px-2 py-1.5 rounded-lg text-left flex items-center justify-between text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
                  >
                    <span className="flex items-center gap-1.5">
                      <BringToFront size={12} />
                      <span>Bring to Front</span>
                    </span>
                    <kbd className="font-mono text-[10px] text-[var(--ui-text-subtle)]">]</kbd>
                  </button>
                )}
                {onSendToBack && (
                  <button
                    type="button"
                    onClick={() => {
                      onSendToBack();
                      setOpenMenu(null);
                    }}
                    className="px-2 py-1.5 rounded-lg text-left flex items-center justify-between text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
                  >
                    <span className="flex items-center gap-1.5">
                      <SendToBack size={12} />
                      <span>Send to Back</span>
                    </span>
                    <kbd className="font-mono text-[10px] text-[var(--ui-text-subtle)]">[</kbd>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="h-4 w-[1px] bg-[var(--ui-divider)] mx-0.5" />

        {/* Pin */}
        <button
          type="button"
          onClick={onTogglePin}
          aria-label={pinned ? 'Unpin card' : 'Pin card in place'}
          title={pinned ? 'Unpin Card' : 'Pin Card in Place'}
          className={`btn-tactile w-7 h-7 rounded-lg flex items-center justify-center transition-colors border ${
            pinned
              ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] border-[var(--ui-accent-border)]'
              : 'border-transparent text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
          }`}
        >
          {pinned ? <Pin size={12} /> : <PinOff size={12} />}
        </button>

        {/* Collapse */}
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand card' : 'Collapse card'}
            title={collapsed ? 'Expand' : 'Collapse'}
            className="btn-tactile w-7 h-7 rounded-lg flex items-center justify-center text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
          >
            {collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          </button>
        )}

        {/* Duplicate */}
        <button
          type="button"
          onClick={onDuplicate}
          aria-label="Duplicate card"
          title="Duplicate (Ctrl + D)"
          className="btn-tactile w-7 h-7 rounded-lg flex items-center justify-center text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
        >
          <Copy size={12} />
        </button>

        {/* Delete */}
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete card"
          title="Delete"
          className="btn-tactile w-7 h-7 rounded-lg flex items-center justify-center text-[var(--ui-text-secondary)] hover:text-[var(--ui-danger-text)] hover:bg-[var(--ui-danger-bg)] transition-colors"
        >
          <Trash2 size={12} />
        </button>
      </div>
    </NodeToolbar>
  );
};
