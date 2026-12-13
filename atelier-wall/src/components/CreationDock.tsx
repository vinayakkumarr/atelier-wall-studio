import React from 'react';
import {
  FileText,
  CheckSquare,
  Image as ImageIcon,
  Globe,
  Layers,
  LayoutGrid,
  Palette,
  PenTool,
  PenLine,
} from 'lucide-react';
import { SpecimenMark } from './icons/StudioMarks';
import { useGlassSurface } from '../context/LiquidGlassContext';

interface CreationDockProps {
  onAddNote: () => void;
  onAddChecklist: () => void;
  onAddImage: () => void;
  onAddLink: () => void;
  onAddGroup: () => void;
  onAddCreative: () => void;
  onAutoArrange: () => void;
  onOpenBackgroundPicker: () => void;
  activeMatName: string;
  isDrawMode?: boolean;
  onToggleDrawMode?: () => void;
  isHandwritingToolActive?: boolean;
  onToggleHandwritingTool?: () => void;
}

interface DockButtonProps {
  onClick: () => void;
  ariaLabel: string;
  tooltipLabel: string;
  shortcut?: string;
  className?: string;
  children: React.ReactNode;
}

const DockButton: React.FC<DockButtonProps> = ({
  onClick,
  ariaLabel,
  tooltipLabel,
  shortcut,
  className = '',
  children,
}) => (
  <div className="relative group/dock flex-shrink-0">
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`btn-tactile flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 min-h-[32px] rounded-lg text-xs font-sans font-medium transition-all ${className}`}
    >
      <span className="flex items-center gap-1.5 transition-transform duration-150 ease-[var(--ease-expo-out)] group-hover/dock:-translate-y-[1px]">
        {children}
      </span>
    </button>

    <div
      role="tooltip"
      className="pointer-events-none hidden [@media(hover:hover)]:flex opacity-0 translate-y-1.5 scale-95 group-hover/dock:opacity-100 group-hover/dock:translate-y-0 group-hover/dock:scale-100 group-focus-visible/dock:opacity-100 group-focus-visible/dock:translate-y-0 group-focus-visible/dock:scale-100 transition-all duration-150 ease-[var(--ease-expo-out)] delay-75 absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 px-2 py-1 rounded-lg ui-elevated border backdrop-blur-md whitespace-nowrap items-center gap-1.5 z-50"
    >
      <span className="text-[11px] font-sans font-medium text-[var(--ui-text-primary)]">{tooltipLabel}</span>
      {shortcut && (
        <kbd className="px-1 py-0.2 rounded bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] text-[10px] font-mono text-[var(--ui-text-secondary)]">
          {shortcut}
        </kbd>
      )}
    </div>
  </div>
);

export const CreationDock: React.FC<CreationDockProps> = ({
  onAddNote,
  onAddChecklist,
  onAddImage,
  onAddLink,
  onAddGroup,
  onAddCreative,
  onAutoArrange,
  onOpenBackgroundPicker,
  activeMatName,
  isDrawMode = false,
  onToggleDrawMode,
  isHandwritingToolActive = false,
  onToggleHandwritingTool,
}) => {
  const { style: glassStyle } = useGlassSurface('dock', 'chrome');

  return (
    <div
      aria-label="Creation Dock"
      style={glassStyle}
      className="dock-safe-bottom fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 pointer-events-auto ui-chrome ui-glass-radius flex items-center gap-1 p-1 border select-none font-mono max-w-[calc(100vw-1rem)] overflow-x-auto sm:overflow-visible scrollbar-none toast-animate transition-all duration-200"
    >
      {/* Primary Card Creation Tools */}
      <div className="flex items-center gap-0.5 flex-shrink-0">
        <DockButton
          onClick={onAddNote}
          ariaLabel="Add Note (Hotkey: N)"
          tooltipLabel="Add Note"
          shortcut="N"
          className="text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]"
        >
          <FileText size={14} className="text-[var(--ui-text-muted)]" />
          <span className="hidden md:inline">Note</span>
        </DockButton>

        <DockButton
          onClick={onAddChecklist}
          ariaLabel="Add Tasks (Hotkey: C)"
          tooltipLabel="Add Tasks"
          shortcut="C"
          className="text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]"
        >
          <CheckSquare size={14} className="text-[var(--ui-text-muted)]" />
          <span className="hidden md:inline">Tasks</span>
        </DockButton>

        <DockButton
          onClick={onAddCreative}
          ariaLabel="Add Specimen Card (Hotkey: X)"
          tooltipLabel="Add Specimen"
          shortcut="X"
          className="border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] hover:bg-[var(--ui-accent-soft-hover)] text-[var(--ui-text-primary)]"
        >
          <SpecimenMark size={14} className="text-[var(--ui-accent-text)]" />
          <span className="hidden md:inline">Specimen</span>
        </DockButton>

        <DockButton
          onClick={onAddImage}
          ariaLabel="Add Image (Hotkey: I)"
          tooltipLabel="Add Image"
          shortcut="I"
          className="text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]"
        >
          <ImageIcon size={14} className="text-[var(--ui-text-muted)]" />
          <span className="hidden md:inline">Image</span>
        </DockButton>

        <DockButton
          onClick={onAddLink}
          ariaLabel="Add Link (Hotkey: B)"
          tooltipLabel="Add Link"
          shortcut="B"
          className="text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]"
        >
          <Globe size={14} className="text-[var(--ui-text-muted)]" />
          <span className="hidden md:inline">Link</span>
        </DockButton>

        <DockButton
          onClick={onAddGroup}
          ariaLabel="Add Zone (Hotkey: S)"
          tooltipLabel="Add Zone"
          shortcut="S"
          className="text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]"
        >
          <Layers size={14} className="text-[var(--ui-text-muted)]" />
          <span className="hidden md:inline">Zone</span>
        </DockButton>

        {onToggleHandwritingTool && (
          <DockButton
            onClick={onToggleHandwritingTool}
            ariaLabel="Handwritten Text Tool (Hotkey: T)"
            tooltipLabel={isHandwritingToolActive ? 'Cancel Text Placement' : 'Handwritten Text'}
            shortcut="T"
            className={
              isHandwritingToolActive
                ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] shadow-sm'
                : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
            }
          >
            <PenLine
              size={14}
              className={
                isHandwritingToolActive ? 'text-[var(--ui-pill-active-text)]' : 'text-[var(--ui-text-muted)]'
              }
            />
            <span className="hidden md:inline">Write</span>
          </DockButton>
        )}

        {onToggleDrawMode && (
          <DockButton
            onClick={onToggleDrawMode}
            ariaLabel="Toggle Freehand Drawing Mode (Hotkey: D)"
            tooltipLabel={isDrawMode ? 'Exit Draw Mode' : 'Draw & Handwrite'}
            shortcut="D"
            className={
              isDrawMode
                ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] shadow-sm'
                : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
            }
          >
            <PenTool
              size={14}
              className={isDrawMode ? 'text-[var(--ui-pill-active-text)]' : 'text-[var(--ui-text-muted)]'}
            />
            <span className="hidden md:inline">Draw</span>
          </DockButton>
        )}
      </div>

      <div className="h-4 w-[1px] bg-[var(--ui-divider)] mx-0.5 flex-shrink-0" />

      {/* Surface Picker & Auto-Arrange */}
      <div className="flex items-center gap-0.5 flex-shrink-0">
        <DockButton
          onClick={onOpenBackgroundPicker}
          ariaLabel={`Change Workspace Surface (${activeMatName})`}
          tooltipLabel="Workspace Surface"
          shortcut="M"
          className="text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] hover:border-[var(--ui-chrome-border-strong)]"
        >
          <Palette size={13} className="text-[var(--ui-accent-text)] flex-shrink-0" />
          <span className="hidden sm:inline truncate max-w-[116px]">
            {activeMatName}
          </span>
        </DockButton>

        <DockButton
          onClick={onAutoArrange}
          ariaLabel="Auto-Arrange Cards"
          tooltipLabel="Arrange Grid"
          className="text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]"
        >
          <LayoutGrid size={13} className="text-[var(--ui-text-muted)]" />
          <span className="hidden md:inline">Arrange</span>
        </DockButton>
      </div>
    </div>
  );
};
