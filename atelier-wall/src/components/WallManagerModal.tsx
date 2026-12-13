import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { usePresence } from '../hooks/usePresence';
import { useGlassSurface } from '../context/LiquidGlassContext';
import {
  Layers,
  Plus,
  Copy,
  Trash2,
  Check,
  Edit2,
  X,
  ExternalLink,
  Kanban,
  Binary,
  Sparkles,
  FileText,
  Compass,
  Search,
} from 'lucide-react';
import type { WallRecord, WallCategory } from '../types';
import { useAdaptiveTheme } from '../context/AdaptiveThemeContext';

interface WallManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  walls: WallRecord[];
  activeWallId: string;
  onSelectWall: (wallId: string) => void;
  onCreateWall: (
    name: string,
    category: WallCategory,
    template: 'blank' | 'technical' | 'sprint' | 'moodboard'
  ) => void;
  onDuplicateWall: (wallId: string) => void;
  onDeleteWall: (wallId: string) => void;
  onRenameWall: (wallId: string, newName: string) => void;
}

const CATEGORY_META: Record<
  WallCategory,
  { label: string; shortLabel: string; icon: React.ReactNode; badgeDark: string; badgeLight: string }
> = {
  general: {
    label: 'GENERAL IDEATION',
    shortLabel: 'General',
    icon: <Sparkles size={11} />,
    badgeDark: 'bg-zinc-800/80 text-zinc-200 border-zinc-700',
    badgeLight: 'bg-zinc-900/6 text-zinc-800 border-zinc-900/15',
  },
  technical: {
    label: 'SYSTEM ARCHITECTURE',
    shortLabel: 'Architecture',
    icon: <Binary size={11} />,
    badgeDark: 'bg-blue-950/70 text-blue-300 border-blue-800',
    badgeLight: 'bg-blue-600/10 text-blue-700 border-blue-600/25',
  },
  sprint: {
    label: 'SPRINT & ROADMAP',
    shortLabel: 'Sprint',
    icon: <Kanban size={11} />,
    badgeDark: 'bg-emerald-950/70 text-emerald-300 border-emerald-800',
    badgeLight: 'bg-emerald-600/10 text-emerald-700 border-emerald-600/25',
  },
  moodboard: {
    label: 'SPECIMEN MOODBOARD',
    shortLabel: 'Moodboard',
    icon: <Compass size={11} />,
    badgeDark: 'bg-amber-950/70 text-amber-300 border-amber-800',
    badgeLight: 'bg-amber-600/10 text-amber-800 border-amber-600/25',
  },
  research: {
    label: 'RESEARCH & SYNTHESIS',
    shortLabel: 'Research',
    icon: <FileText size={11} />,
    badgeDark: 'bg-purple-950/70 text-purple-300 border-purple-800',
    badgeLight: 'bg-purple-600/10 text-purple-700 border-purple-600/25',
  },
};

function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export const WallManagerModal: React.FC<WallManagerModalProps> = ({
  isOpen,
  onClose,
  walls,
  activeWallId,
  onSelectWall,
  onCreateWall,
  onDuplicateWall,
  onDeleteWall,
  onRenameWall,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newWallName, setNewWallName] = useState('');
  const [newCategory, setNewCategory] = useState<WallCategory>('general');
  const [newTemplate, setNewTemplate] = useState<'blank' | 'technical' | 'sprint' | 'moodboard'>('blank');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | WallCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [editingWallId, setEditingWallId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const { isLight } = useAdaptiveTheme();

  const handleClose = useCallback(() => {
    setConfirmDeleteId(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  const filteredWalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return walls.filter((wall) => {
      if (categoryFilter !== 'all' && wall.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        wall.name.toLowerCase().includes(q) ||
        (wall.description || '').toLowerCase().includes(q)
      );
    });
  }, [walls, searchQuery, categoryFilter]);

  const { shouldRender, isExiting } = usePresence(isOpen, 165);
  const { style: glassStyle } = useGlassSurface('overlays', 'modal');
  if (!shouldRender) return null;

  const handleStartRename = (wall: WallRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
    setEditingWallId(wall.id);
    setEditName(wall.name);
  };

  const handleSaveRename = (wallId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim()) {
      onRenameWall(wallId, editName.trim());
    }
    setEditingWallId(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWallName.trim()) return;
    onCreateWall(newWallName.trim(), newCategory, newTemplate);
    setNewWallName('');
    setIsCreating(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Walls"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[var(--modal-backdrop)] backdrop-blur-md p-3 sm:p-4 select-none ${
        isExiting ? 'modal-backdrop-exit pointer-events-none' : 'modal-backdrop-animate'
      }`}
      onClick={handleClose}
    >
      <div
        style={glassStyle}
        className={`ui-glass-modal ui-glass-radius w-full max-w-3xl border overflow-hidden flex flex-col max-h-[88dvh] ${
          isExiting ? 'modal-card-exit' : 'modal-card-animate'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--ui-divider)] flex items-center justify-between gap-3 bg-[var(--modal-header-bg)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded-lg bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] text-[var(--ui-accent-text)] shrink-0">
              <Layers size={16} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-[var(--ui-text-primary)] font-sans truncate">
                  Workspace Walls
                </h2>
                <span className="font-mono text-[10px] text-[var(--ui-text-secondary)] px-1.5 py-0.5 rounded bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] whitespace-nowrap">
                  {walls.length} TOTAL
                </span>
              </div>
              <p className="text-[11px] text-[var(--ui-text-muted)] font-sans mt-0.5 truncate">
                Switch, search, or create dedicated boards for different projects
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isCreating && (
              <button
                type="button"
                onClick={() => setIsCreating(true)}
                className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--ui-accent)] hover:bg-[var(--ui-accent-hover)] text-[var(--ui-accent-solid-text)] font-medium text-xs transition-colors shadow-sm whitespace-nowrap shrink-0"
              >
                <Plus size={13} />
                <span>New Wall</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Workspace Walls"
              className="p-1.5 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Create Wall Smooth Accordion Form */}
        <div
          className="collapse-accordion shrink-0"
          data-collapsed={!isCreating}
          aria-hidden={!isCreating}
        >
          <div className="collapse-accordion-inner">
          <form
            onSubmit={handleCreateSubmit}
            className="p-4 bg-[var(--modal-subbar-bg)] border-b border-[var(--ui-divider)] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ui-text-primary)]">
                New Workspace Wall
              </span>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] text-xs font-mono"
              >
                Cancel
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-[var(--ui-text-muted)] mb-1">Wall Title</label>
              <input
                type="text"
                required
                autoFocus
                value={newWallName}
                onChange={(e) => setNewWallName(e.target.value)}
                placeholder="e.g. Mobile App Redesign, ML Pipeline..."
                className="w-full bg-[var(--ui-input-bg)] border border-[var(--ui-input-border)] rounded-lg px-3 py-1.5 text-xs text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] outline-none focus:border-[var(--ui-accent)] transition-colors"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-[var(--ui-text-muted)] mb-1.5">Category</label>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(CATEGORY_META) as WallCategory[]).map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const active = newCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setNewCategory(cat);
                        if (cat === 'technical') setNewTemplate('technical');
                        else if (cat === 'sprint') setNewTemplate('sprint');
                        else if (cat === 'moodboard') setNewTemplate('moodboard');
                        else setNewTemplate('blank');
                      }}
                      className={`btn-tactile flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-sans transition-all ${
                        active
                          ? 'bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-medium'
                          : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                      }`}
                    >
                      {meta.icon}
                      <span>{meta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Template Selection */}
            <div>
              <label className="block text-[11px] font-mono text-[var(--ui-text-muted)] mb-1.5">Starter Template</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { id: 'blank', label: 'Blank Canvas', desc: 'Clean empty table' },
                  { id: 'technical', label: 'Tech Blueprint', desc: 'Nodes & cyanotype' },
                  { id: 'sprint', label: 'Sprint Board', desc: 'Cutting mat & tasks' },
                  { id: 'moodboard', label: 'Moodboard', desc: 'Ivory paper & frames' },
                ].map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setNewTemplate(tpl.id as any)}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      newTemplate === tpl.id
                        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-text-primary)]'
                        : 'border-[var(--ui-chrome-border)] bg-[var(--modal-item-bg)] text-[var(--ui-text-secondary)] hover:border-[var(--ui-chrome-border-strong)]'
                    }`}
                  >
                    <div className="font-medium text-[11px]">{tpl.label}</div>
                    <div className="text-[10px] text-[var(--ui-text-muted)] font-sans mt-0.5">{tpl.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="submit"
                disabled={!newWallName.trim()}
                className="btn-tactile px-4 py-1.5 rounded-lg bg-[var(--ui-accent)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50 text-[var(--ui-accent-solid-text)] font-medium text-xs transition-colors shadow"
              >
                Create Wall
              </button>
            </div>
          </form>
          </div>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--ui-divider)] bg-[var(--modal-subbar-bg)] flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          <div className="relative flex-1 min-w-0">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ui-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search walls..."
              aria-label="Search walls"
              className="w-full bg-[var(--ui-input-bg)] border border-[var(--ui-input-border)] rounded-lg pl-8 pr-7 py-1.5 text-xs text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] outline-none focus:border-[var(--ui-accent)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-semibold'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              All
            </button>
            {(Object.keys(CATEGORY_META) as WallCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-semibold'
                    : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                }`}
              >
                {CATEGORY_META[cat].shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Walls List Grid */}
        <div className="p-4 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredWalls.length === 0 ? (
            <div className="col-span-full py-10 text-center text-xs text-[var(--ui-text-muted)] font-mono">
              No walls match your filter.
            </div>
          ) : (
            filteredWalls.map((wall) => {
              const isActive = wall.id === activeWallId;
              const categoryMeta = CATEGORY_META[wall.category] || CATEGORY_META.general;
              const wallNodes = wall.nodes || [];
              const cardCount = wallNodes.filter(
                (n) => n.type !== 'group' && n.type !== 'handwriting'
              ).length;
              const handwritingCount = wallNodes.filter((n) => n.type === 'handwriting').length;
              const checklistCount = wallNodes.filter((n) => n.type === 'checklist').length;
              const strokeCount = (wall.strokes || []).length;
              const isConfirmingDelete = confirmDeleteId === wall.id;

              return (
                <div
                  key={wall.id}
                  onClick={() => {
                    if (editingWallId !== wall.id && !isConfirmingDelete) {
                      onSelectWall(wall.id);
                      handleClose();
                    }
                  }}
                  className={`relative group rounded-xl p-3.5 border transition-all duration-150 ease-[var(--ease-expo-out)] cursor-pointer flex flex-col justify-between select-none ${
                    isActive
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] shadow-lg ring-1 ring-[var(--ui-accent-border)]'
                      : 'border-[var(--ui-chrome-border)] bg-[var(--modal-item-bg)] hover:border-[var(--ui-chrome-border-strong)] hover:bg-[var(--modal-item-hover)] hover:-translate-y-[1px]'
                  }`}
                >
                  {/* Top Row: Category + Actions */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div
                      className={`flex items-center gap-1.5 px-2 py-0.5 rounded border text-[10px] font-mono uppercase tracking-wider font-semibold ${
                        isLight ? categoryMeta.badgeLight : categoryMeta.badgeDark
                      }`}
                    >
                      {categoryMeta.icon}
                      <span className="truncate">{categoryMeta.label}</span>
                    </div>

                    <div
                      className="flex items-center gap-1 opacity-85 group-hover:opacity-100 transition-opacity shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isConfirmingDelete ? (
                        <div className="popover-animate flex items-center gap-1 bg-[var(--ui-danger-bg)] border border-[var(--ui-danger-border)] rounded-lg px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteWall(wall.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-[10px] font-mono font-semibold text-[var(--ui-danger-text)] px-1 hover:underline"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[10px] font-mono text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] px-1"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={(e) => handleStartRename(wall, e)}
                            aria-label="Rename Wall"
                            title="Rename Wall"
                            className="p-1 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
                          >
                            <Edit2 size={12} />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDuplicateWall(wall.id)}
                            aria-label="Duplicate Wall"
                            title="Duplicate Wall"
                            className="p-1 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
                          >
                            <Copy size={12} />
                          </button>

                          {walls.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(wall.id)}
                              aria-label="Delete Wall"
                              title="Delete Wall"
                              className="p-1 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-danger-text)] hover:bg-[var(--ui-danger-bg)] transition-colors"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Wall Title & Description */}
                  <div className="flex-1 my-1">
                    {editingWallId === wall.id ? (
                      <form
                        onSubmit={(e) => handleSaveRename(wall.id, e)}
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full bg-[var(--ui-input-bg)] border border-[var(--ui-accent)] rounded px-2 py-0.5 text-xs text-[var(--ui-text-primary)] outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save wall name"
                          className="p-1 bg-[var(--ui-accent)] hover:bg-[var(--ui-accent-hover)] rounded text-[var(--ui-accent-solid-text)]"
                        >
                          <Check size={11} />
                        </button>
                      </form>
                    ) : (
                      <h3 className="text-xs font-semibold text-[var(--ui-text-primary)] tracking-tight flex items-center gap-2">
                        <span className="truncate">{wall.name}</span>
                        {isActive && (
                          <span className="flex items-center gap-1 text-[10px] font-mono text-[var(--ui-accent-text)] uppercase tracking-widest font-medium shrink-0">
                            <span
                              className="w-1.5 h-1.5 rounded-full animate-pulse"
                              style={{ backgroundColor: 'var(--ui-accent)' }}
                            />
                            ACTIVE
                          </span>
                        )}
                      </h3>
                    )}

                    {wall.description && (
                      <p className="text-[11px] text-[var(--ui-text-muted)] line-clamp-1 mt-0.5">
                        {wall.description}
                      </p>
                    )}
                  </div>

                  {/* Bottom Meta & Switch Action */}
                  <div className="pt-2 border-t border-[var(--ui-divider)] mt-2 flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--ui-text-muted)]">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                      <span>
                        {cardCount} {cardCount === 1 ? 'card' : 'cards'}
                      </span>
                      {checklistCount > 0 && (
                        <span>
                          · {checklistCount} {checklistCount === 1 ? 'list' : 'lists'}
                        </span>
                      )}
                      {handwritingCount > 0 && (
                        <span>
                          · {handwritingCount} {handwritingCount === 1 ? 'note' : 'notes'}
                        </span>
                      )}
                      {strokeCount > 0 && (
                        <span>
                          · {strokeCount} {strokeCount === 1 ? 'stroke' : 'strokes'}
                        </span>
                      )}
                      <span>· {formatRelativeTime(wall.updatedAt)}</span>
                    </div>

                    <div className="flex items-center gap-1 text-[var(--ui-text-secondary)] group-hover:text-[var(--ui-text-primary)] shrink-0">
                      <span>{isActive ? 'Current' : 'Open'}</span>
                      <ExternalLink size={10} />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[var(--ui-divider)] bg-[var(--modal-header-bg)] flex items-center justify-between text-[11px] font-mono text-[var(--ui-text-muted)] shrink-0">
          <span>Tip: Press W to open Workspace Walls.</span>
          <span>100% Local-First · IndexedDB</span>
        </div>
      </div>
    </div>
  );
};
