import React, { useEffect } from 'react';
import { X, Command } from 'lucide-react';
import { formatShortcut, formatShiftShortcut } from '../utils/shortcuts';
import { usePresence } from '../hooks/usePresence';
import { useGlassSurface } from '../context/LiquidGlassContext';

interface ShortcutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutGroup {
  title: string;
  items: { key: string; desc: string }[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Create Cards',
    items: [
      { key: 'N', desc: 'Add Note' },
      { key: 'C', desc: 'Add Tasks checklist' },
      { key: 'X', desc: 'Add Specimen card' },
      { key: 'I', desc: 'Add Image' },
      { key: 'B', desc: 'Add Link' },
      { key: 'S', desc: 'Add Zone frame' },
      { key: 'Double Click', desc: 'Place a new Note at cursor' },
      { key: formatShortcut('V'), desc: 'Paste image, link, or text onto canvas' },
    ],
  },
  {
    title: 'Navigate & Zoom',
    items: [
      { key: 'Space + Drag', desc: 'Pan across the workspace' },
      { key: 'Scroll Wheel', desc: 'Zoom in / out smoothly' },
      { key: 'F', desc: 'Fit all cards in view' },
      { key: formatShortcut('0'), desc: 'Reset zoom to 100% (1:1)' },
      { key: 'R', desc: 'Toggle precision rulers' },
    ],
  },
  {
    title: 'Arrange & Layer',
    items: [
      { key: 'Shift + Drag', desc: 'Box multi-select cards' },
      { key: 'Arrow Keys', desc: 'Nudge cards 1px (Shift for 16px)' },
      { key: ']', desc: 'Bring selected card(s) to front' },
      { key: '[', desc: 'Send selected card(s) to back' },
      { key: 'Alt + ] / [', desc: 'Move layer forward / backward' },
      { key: 'Shift + O', desc: 'Separate overlapping cards' },
      { key: 'Corner Drag / S–XL', desc: 'Resize card or snap width preset' },
      { key: 'Right Click', desc: 'Open card or canvas menu' },
      { key: 'Delete / Backspace', desc: 'Delete selected card or connector' },
    ],
  },
  {
    title: 'Draw & Handwriting',
    items: [
      { key: 'T', desc: 'Activate Handwritten Text tool (click canvas)' },
      { key: 'D', desc: 'Toggle Freehand Draw & Handwriting mode' },
      { key: 'Dbl Click (Text)', desc: 'Edit existing handwritten text inline' },
      { key: 'Shift + Drag (Knob)', desc: 'Rotate handwritten text in 15° steps' },
      { key: 'Space + Drag (Draw)', desc: 'Pan canvas while Draw mode is active' },
      { key: `${formatShortcut('D')} / Del (Draw)`, desc: 'Duplicate or delete lasso-selected strokes' },
    ],
  },
  {
    title: 'Workspace & Search',
    items: [
      { key: 'W', desc: 'Open Workspace Walls manager' },
      { key: 'M', desc: 'Open Surface & Cutting Mat picker' },
      { key: formatShortcut('K'), desc: 'Open Quick Search & tag jump' },
      { key: formatShortcut('A'), desc: 'Select all cards' },
      { key: formatShortcut('D'), desc: 'Duplicate selected cards' },
      { key: formatShortcut('Z'), desc: 'Undo last action' },
      { key: `${formatShiftShortcut('Z')} / Y`, desc: 'Redo last undone action' },
      { key: '?', desc: 'Toggle Keyboard Shortcuts' },
    ],
  },
];

export const ShortcutModal: React.FC<ShortcutModalProps> = ({ isOpen, onClose }) => {
  const { style: glassStyle } = useGlassSurface('overlays', 'modal');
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
  if (!shouldRender) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      className={`fixed inset-0 z-50 bg-[var(--modal-backdrop)] backdrop-blur-md flex items-center justify-center p-3 sm:p-5 select-none ${
        isExiting ? 'modal-backdrop-exit pointer-events-none' : 'modal-backdrop-animate'
      }`}
      onClick={onClose}
    >
      <div
        style={glassStyle}
        className={`ui-glass-modal ui-glass-radius w-full max-w-2xl max-h-[86dvh] border flex flex-col overflow-hidden ${
          isExiting ? 'modal-card-exit' : 'modal-card-animate'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--ui-divider)] flex items-center justify-between shrink-0 bg-[var(--modal-header-bg)]">
          <div className="flex items-center gap-2 text-[var(--ui-text-primary)] font-medium text-xs font-mono tracking-wider uppercase">
            <Command size={14} className="text-[var(--ui-accent-text)]" />
            <span>Keyboard Shortcuts</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Keyboard Shortcuts"
            className="p-1.5 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable 2-Column Grouped Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <h3 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--ui-text-muted)] pb-1 border-b border-[var(--ui-divider)]">
                {group.title}
              </h3>
              <div className="space-y-1">
                {group.items.map((s) => (
                  <div
                    key={s.key}
                    className="flex items-center justify-between gap-2 py-1 px-1.5 rounded-md hover:bg-[var(--modal-item-hover)] transition-colors"
                  >
                    <span className="text-[var(--ui-text-secondary)] font-sans text-xs leading-snug">{s.desc}</span>
                    <kbd className="px-1.5 py-0.5 bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] rounded text-[11px] text-[var(--ui-text-primary)] shadow-sm font-mono whitespace-nowrap shrink-0">
                      {s.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Pinned Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[var(--ui-divider)] bg-[var(--modal-header-bg)] flex items-center justify-between text-[11px] font-mono text-[var(--ui-text-muted)] shrink-0">
          <span>Press Esc to close · Saved locally</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-[var(--ui-accent)] hover:bg-[var(--ui-accent-hover)] text-[var(--ui-accent-solid-text)] font-sans font-medium rounded-lg text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
