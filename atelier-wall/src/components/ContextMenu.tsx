import React, { useEffect, useRef } from 'react';
import {
  FileText,
  CheckSquare,
  Image as ImageIcon,
  Globe,
  Layers,
  LayoutGrid,
  Maximize2,
  BringToFront,
  SendToBack,
  ArrowUp,
  ArrowDown,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  Copy,
  Trash2,
  Split,
  PenLine,
  PenTool,
  Pencil,
  Brush,
  Highlighter,
  Eraser,
  Lasso,
  Undo2,
  Check,
  X,
} from 'lucide-react';
import type { CanvasContextMenuState, CustomNode } from '../types';
import type { DrawingTool } from '../types/drawing';
import { MOD_KEY } from '../utils/shortcuts';
import { SpecimenMark } from './icons/StudioMarks';
import { useGlassSurface } from '../context/LiquidGlassContext';

interface ContextMenuProps {
  menu: CanvasContextMenuState | null;
  onClose: () => void;
  onAddNote: (pos: { x: number; y: number }) => void;
  onAddChecklist: (pos: { x: number; y: number }) => void;
  onAddCreative: (pos: { x: number; y: number }) => void;
  onAddImage: (pos: { x: number; y: number }) => void;
  onAddLink: (pos: { x: number; y: number }) => void;
  onAddGroup: (pos: { x: number; y: number }) => void;
  onAddHandwriting?: (pos: { x: number; y: number }) => void;
  onAutoArrange: () => void;
  onFitView: () => void;
  themeAccent?: string;
  // Node-specific actions
  targetNode?: CustomNode | null;
  onEditHandwritingNode?: (nodeId: string) => void;
  onResolveOverlaps?: (targetIds?: string[]) => void;
  onBringToFront?: (nodeIds: string[]) => void;
  onSendToBack?: (nodeIds: string[]) => void;
  onBringForward?: (nodeIds: string[]) => void;
  onSendBackward?: (nodeIds: string[]) => void;
  onDistributeHorizontal?: () => void;
  onDistributeVertical?: () => void;
  onDuplicateNode?: (nodeId: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  // Draw mode context actions
  activeDrawTool?: DrawingTool;
  onSelectDrawTool?: (tool: DrawingTool) => void;
  selectedStrokeCount?: number;
  onDuplicateSelectedStrokes?: () => void;
  onDeleteSelectedStrokes?: () => void;
  onClearStrokeSelection?: () => void;
  canUndo?: boolean;
  onUndo?: () => void;
  onExitDrawMode?: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  onClose,
  onAddNote,
  onAddChecklist,
  onAddCreative,
  onAddImage,
  onAddLink,
  onAddGroup,
  onAddHandwriting,
  onAutoArrange,
  onFitView,
  targetNode,
  onEditHandwritingNode,
  onResolveOverlaps,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
  onDistributeHorizontal,
  onDistributeVertical,
  onDuplicateNode,
  onDeleteNode,
  activeDrawTool,
  onSelectDrawTool,
  selectedStrokeCount = 0,
  onDuplicateSelectedStrokes,
  onDeleteSelectedStrokes,
  onClearStrokeSelection,
  canUndo = false,
  onUndo,
  onExitDrawMode,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const { style: glassStyle } = useGlassSurface('overlays', 'elevated');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as HTMLElement)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (menu) {
      window.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const handleAction = (action?: () => void) => {
    if (action) action();
    onClose();
  };

  const pos = { x: menu.flowX, y: menu.flowY };
  const isDrawContext = !!menu.isDrawMode;
  const isNodeContext = !isDrawContext && !!menu.nodeId;
  const overlappingCount = menu.overlappingNodeIds?.length || 0;
  const selectedCount = menu.selectedNodeIds?.length || (isNodeContext ? 1 : 0);
  const activeIds = menu.selectedNodeIds && menu.selectedNodeIds.length > 0
    ? menu.selectedNodeIds
    : menu.nodeId
    ? [menu.nodeId]
    : [];

  // Clamp context menu inside window bounds
  const menuWidth = 228;
  const menuHeight = isDrawContext ? 350 : isNodeContext ? 320 : 370;
  const x = Math.min(menu.x, Math.max(12, window.innerWidth - menuWidth - 12));
  const y = Math.min(menu.y, Math.max(12, window.innerHeight - menuHeight - 12));

  return (
    <div
      ref={menuRef}
      data-testid="context-menu"
      style={{ ...glassStyle, top: Math.max(12, y), left: Math.max(12, x) }}
      className="fixed z-50 min-w-[218px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] overflow-y-auto ui-elevated ui-glass-radius border p-1 text-xs font-mono popover-animate-center select-none"
    >
      {/* Draw mode context menu */}
      {isDrawContext ? (
        <>
          <div className="px-2.5 py-1.5 border-b border-[var(--ui-divider)] mb-1 flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wider text-[var(--ui-text-muted)] font-semibold">
              Freehand Draw
            </span>
            {selectedStrokeCount > 0 && (
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] text-[var(--ui-text-primary)] font-mono">
                {selectedStrokeCount} sel
              </span>
            )}
          </div>

          {onSelectDrawTool &&
            (
              [
                { id: 'pen', label: 'Pen', icon: PenTool },
                { id: 'pencil', label: 'Pencil', icon: Pencil },
                { id: 'marker', label: 'Marker', icon: Brush },
                { id: 'highlighter', label: 'Highlighter', icon: Highlighter },
                { id: 'eraser', label: 'Eraser', icon: Eraser },
                { id: 'select', label: 'Lasso & Select', icon: Lasso },
              ] as const
            ).map((tool) => {
              const Icon = tool.icon;
              const isCurrent = activeDrawTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleAction(() => onSelectDrawTool(tool.id))}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                    isCurrent
                      ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] font-medium'
                      : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-sans">
                    <Icon size={13} />
                    <span>{tool.label}</span>
                  </span>
                  {isCurrent && <Check size={12} />}
                </button>
              );
            })}

          {selectedStrokeCount > 0 && (
            <>
              <div className="h-[1px] bg-[var(--ui-divider)] my-1" />
              {onDuplicateSelectedStrokes && (
                <button
                  type="button"
                  onClick={() => handleAction(onDuplicateSelectedStrokes)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
                >
                  <span className="flex items-center gap-2 font-sans">
                    <Copy size={13} className="text-[var(--ui-text-muted)]" />
                    <span>Duplicate Strokes</span>
                  </span>
                  <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">{MOD_KEY}+D</kbd>
                </button>
              )}
              {onDeleteSelectedStrokes && (
                <button
                  type="button"
                  onClick={() => handleAction(onDeleteSelectedStrokes)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-danger-bg)] text-[var(--ui-danger-text)] transition-colors"
                >
                  <span className="flex items-center gap-2 font-sans">
                    <Trash2 size={13} />
                    <span>Delete Strokes</span>
                  </span>
                  <kbd className="text-[10px] font-mono opacity-80">Del</kbd>
                </button>
              )}
              {onClearStrokeSelection && (
                <button
                  type="button"
                  onClick={() => handleAction(onClearStrokeSelection)}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] transition-colors font-sans"
                >
                  <X size={13} />
                  <span>Clear Stroke Selection</span>
                </button>
              )}
            </>
          )}

          <div className="h-[1px] bg-[var(--ui-divider)] my-1" />

          {onUndo && canUndo && (
            <button
              type="button"
              onClick={() => handleAction(onUndo)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
            >
              <span className="flex items-center gap-2 font-sans">
                <Undo2 size={13} className="text-[var(--ui-text-muted)]" />
                <span>Undo Stroke</span>
              </span>
              <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">{MOD_KEY}+Z</kbd>
            </button>
          )}

          {onExitDrawMode && (
            <button
              type="button"
              onClick={() => handleAction(onExitDrawMode)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)] transition-colors"
            >
              <span className="flex items-center gap-2 font-sans font-medium">
                <Check size={13} className="text-[var(--ui-accent-text)]" />
                <span>Done Drawing</span>
              </span>
              <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">Esc</kbd>
            </button>
          )}
        </>
      ) : isNodeContext ? (
        <>
          {/* Header with Title / Type */}
          <div className="px-2.5 py-1.5 border-b border-[var(--ui-divider)] mb-1 flex items-center justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--ui-accent)' }}
              />
              <span className="font-semibold text-[var(--ui-text-primary)] truncate font-sans text-[11px]">
                {targetNode?.type === 'handwriting'
                  ? 'Handwritten Text'
                  : (targetNode?.data as any)?.title || targetNode?.type?.toUpperCase() || 'Card'}
              </span>
            </div>
            {selectedCount > 1 && (
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] text-[var(--ui-text-muted)] font-mono shrink-0">
                {selectedCount} selected
              </span>
            )}
          </div>

          {targetNode?.type === 'handwriting' && onEditHandwritingNode && (
            <button
              onClick={() => handleAction(() => onEditHandwritingNode(targetNode.id))}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-primary)] transition-colors mb-0.5"
            >
              <span className="flex items-center gap-2 font-sans font-medium">
                <PenLine size={13} className="text-[var(--ui-accent-text)]" />
                <span>Edit Handwritten Text</span>
              </span>
              <span className="text-[9px] text-[var(--ui-text-subtle)] font-mono">Dbl-Click</span>
            </button>
          )}

          {/* Overlap Detection & Instant Separation Button */}
          {overlappingCount > 0 && onResolveOverlaps && (
            <button
              onClick={() => handleAction(() => onResolveOverlaps(activeIds))}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--ui-warning-bg)] border border-[var(--ui-warning-border)] text-[var(--ui-warning-text)] hover:brightness-110 transition-all font-sans mb-1 font-medium group"
              title="Push overlapping cards apart with 24px clearance"
            >
              <span className="flex items-center gap-2">
                <Split size={13} className="group-hover:scale-110 transition-transform" />
                <span>Separate Overlaps</span>
              </span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-[var(--ui-warning-bg)] font-mono">
                {overlappingCount} colliding
              </span>
            </button>
          )}

          {/* Layering Controls (Full Z-Index Control) */}
          <div className="px-2 py-0.5 text-[9px] uppercase tracking-wider text-[var(--ui-text-subtle)] font-semibold">
            Layer Hierarchy
          </div>

          <button
            onClick={() => handleAction(() => onBringToFront?.(activeIds))}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <BringToFront size={13} className="text-[var(--ui-text-muted)]" />
              <span>Bring to Front</span>
            </span>
            <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">]</kbd>
          </button>

          <button
            onClick={() => handleAction(() => onSendToBack?.(activeIds))}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <SendToBack size={13} className="text-[var(--ui-text-muted)]" />
              <span>Send to Back</span>
            </span>
            <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">[</kbd>
          </button>

          <button
            onClick={() => handleAction(() => onBringForward?.(activeIds))}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <ArrowUp size={13} className="text-[var(--ui-text-muted)]" />
              <span>Bring Forward</span>
            </span>
            <kbd className="text-[9px] text-[var(--ui-text-subtle)] font-mono">Alt+]</kbd>
          </button>

          <button
            onClick={() => handleAction(() => onSendBackward?.(activeIds))}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <ArrowDown size={13} className="text-[var(--ui-text-muted)]" />
              <span>Send Backward</span>
            </span>
            <kbd className="text-[9px] text-[var(--ui-text-subtle)] font-mono">Alt+[</kbd>
          </button>

          {/* Multi-Card Alignment & Distribution */}
          {selectedCount > 1 && (
            <>
              <div className="h-[1px] bg-[var(--ui-divider)] my-1" />
              <div className="px-2 py-0.5 text-[9px] uppercase tracking-wider text-[var(--ui-text-subtle)] font-semibold">
                Distribution & Spacing
              </div>

              <button
                onClick={() => handleAction(onDistributeHorizontal)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
              >
                <span className="flex items-center gap-2 font-sans">
                  <AlignHorizontalDistributeCenter size={13} className="text-[var(--ui-text-muted)]" />
                  <span>Space Horizontally</span>
                </span>
                <span className="text-[9px] text-[var(--ui-text-subtle)]">24px</span>
              </button>

              <button
                onClick={() => handleAction(onDistributeVertical)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
              >
                <span className="flex items-center gap-2 font-sans">
                  <AlignVerticalDistributeCenter size={13} className="text-[var(--ui-text-muted)]" />
                  <span>Space Vertically</span>
                </span>
                <span className="text-[9px] text-[var(--ui-text-subtle)]">24px</span>
              </button>
            </>
          )}

          <div className="h-[1px] bg-[var(--ui-divider)] my-1" />

          {/* Quick Actions: Duplicate & Delete */}
          {menu.nodeId && (
            <>
              <button
                onClick={() => handleAction(() => onDuplicateNode?.(menu.nodeId!))}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
              >
                <span className="flex items-center gap-2 font-sans">
                  <Copy size={13} className="text-[var(--ui-text-muted)]" />
                  <span>Duplicate</span>
                </span>
                <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">{MOD_KEY}+D</kbd>
              </button>

              <button
                onClick={() => handleAction(() => onDeleteNode?.(menu.nodeId!))}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--ui-danger-bg)] text-[var(--ui-danger-text)] transition-colors"
              >
                <span className="flex items-center gap-2 font-sans">
                  <Trash2 size={13} />
                  <span>Delete</span>
                </span>
                <kbd className="text-[10px] font-mono opacity-80">Del</kbd>
              </button>
            </>
          )}
        </>
      ) : (
        /* Empty canvas context menu */
        <>
          <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-[var(--ui-text-muted)] font-semibold border-b border-[var(--ui-divider)] mb-0.5">
            Create Card
          </div>

          <button
            onClick={() => handleAction(() => onAddNote(pos))}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <FileText size={13} className="text-[var(--ui-text-muted)]" />
              <span>Note</span>
            </span>
            <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">N</kbd>
          </button>

          <button
            onClick={() => handleAction(() => onAddChecklist(pos))}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <CheckSquare size={13} className="text-[var(--ui-text-muted)]" />
              <span>Tasks</span>
            </span>
            <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">C</kbd>
          </button>

          <button
            onClick={() => handleAction(() => onAddCreative(pos))}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans font-medium">
              <SpecimenMark size={13} />
              <span>Specimen</span>
            </span>
            <kbd className="text-[10px] px-1 py-0.2 rounded border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] font-semibold font-mono">
              X
            </kbd>
          </button>

          <button
            onClick={() => handleAction(() => onAddImage(pos))}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <ImageIcon size={13} className="text-[var(--ui-text-muted)]" />
              <span>Image</span>
            </span>
            <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">I</kbd>
          </button>

          <button
            onClick={() => handleAction(() => onAddLink(pos))}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <Globe size={13} className="text-[var(--ui-text-muted)]" />
              <span>Link</span>
            </span>
            <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">B</kbd>
          </button>

          <button
            onClick={() => handleAction(() => onAddGroup(pos))}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <span className="flex items-center gap-2 font-sans">
              <Layers size={13} className="text-[var(--ui-text-muted)]" />
              <span>Zone</span>
            </span>
            <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">S</kbd>
          </button>

          {onAddHandwriting && (
            <button
              onClick={() => handleAction(() => onAddHandwriting(pos))}
              className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
            >
              <span className="flex items-center gap-2 font-sans">
                <PenLine size={13} className="text-[var(--ui-text-muted)]" />
                <span>Handwritten Text</span>
              </span>
              <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">T</kbd>
            </button>
          )}

          <div className="h-[1px] bg-[var(--ui-divider)] my-1" />

          {/* Canvas Arrangement Tools */}
          {onResolveOverlaps && (
            <button
              onClick={() => handleAction(() => onResolveOverlaps())}
              className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors font-sans"
              title="Scan entire canvas and resolve all overlapping cards"
            >
              <span className="flex items-center gap-2">
                <Split size={13} className="text-[var(--ui-warning-text)]" />
                <span>Resolve All Overlaps</span>
              </span>
              <kbd className="text-[9px] text-[var(--ui-text-subtle)] font-mono">Shift+O</kbd>
            </button>
          )}

          <button
            onClick={() => handleAction(onAutoArrange)}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] transition-colors font-sans"
          >
            <LayoutGrid size={13} />
            <span>Auto-Arrange Grid</span>
          </button>

          <button
            onClick={() => handleAction(onFitView)}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] transition-colors font-sans"
          >
            <span className="flex items-center gap-2">
              <Maximize2 size={13} />
              <span>Auto-Fit (Frame All)</span>
            </span>
            <kbd className="text-[10px] text-[var(--ui-text-subtle)] font-mono">F</kbd>
          </button>
        </>
      )}
    </div>
  );
};
