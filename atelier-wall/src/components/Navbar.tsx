import React, { useRef, useState, useEffect } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  Search,
  HelpCircle,
  Undo2,
  Redo2,
  X,
  SlidersHorizontal,
  FileDown,
  Layers,
  ChevronDown,
  MoreHorizontal,
  Image as ImageIcon,
  Hash,
} from 'lucide-react';
import { IS_MAC, formatShortcut } from '../utils/shortcuts';
import { GlassMark } from './icons/StudioMarks';
import {
  AtelierMark,
  AtelierWallDescriptor,
  AtelierWordmark,
} from './icons/AtelierBrand';
import { useAdaptiveTheme } from '../context/AdaptiveThemeContext';
import { useGlassSurface } from '../context/LiquidGlassContext';

interface NavbarProps {
  boardName: string;
  onBoardNameChange: (newName: string) => void;
  onOpenWallManager: () => void;
  wallsCount: number;
  onOpenSearch: () => void;
  onOpenHelp: () => void;
  onExportBackup: () => void;
  onExportSvg: () => void;
  onExportPng?: () => void;
  onImportBackup: (jsonStr: string) => void;
  onClearBoard: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  totalCards: number;
  totalHandwriting?: number;
  totalZones?: number;
  totalStrokes?: number;
  completedTasks: number;
  totalTasks: number;
  allTags: string[];
  activeTagFilter: string | null;
  onSelectTagFilter: (tag: string | null) => void;
  showRulers?: boolean;
  onOpenAppearance?: () => void;
  isAppearanceOpen?: boolean;
  isMobileTagsOpen?: boolean;
  onToggleMobileTags?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  boardName,
  onBoardNameChange,
  onOpenWallManager,
  wallsCount,
  onOpenSearch,
  onOpenHelp,
  onExportBackup,
  onExportSvg,
  onExportPng,
  onImportBackup,
  onClearBoard,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  totalCards,
  totalHandwriting = 0,
  totalZones = 0,
  totalStrokes = 0,
  completedTasks,
  totalTasks,
  allTags,
  activeTagFilter,
  onSelectTagFilter,
  showRulers = true,
  onOpenAppearance,
  isAppearanceOpen = false,
  isMobileTagsOpen,
  onToggleMobileTags,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const boardMenuRef = useRef<HTMLDivElement>(null);
  const [isBoardMenuOpen, setIsBoardMenuOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [internalMobileTagsOpen, setInternalMobileTagsOpen] = useState(false);
  const mobileTagsExpanded = isMobileTagsOpen ?? internalMobileTagsOpen;
  const handleToggleMobileTags =
    onToggleMobileTags ?? (() => setInternalMobileTagsOpen((prev) => !prev));
  const { style: glassStyle } = useGlassSurface('navbar', 'chrome');
  const { isLight } = useAdaptiveTheme();

  useEffect(() => {
    if (!isBoardMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (boardMenuRef.current && !boardMenuRef.current.contains(e.target as Node)) {
        setIsBoardMenuOpen(false);
        setConfirmClear(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsBoardMenuOpen(false);
        setConfirmClear(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isBoardMenuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        onImportBackup(content);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header
      className={`navbar-safe-top absolute ${
        showRulers
          ? 'top-[24px] left-[22px] right-2 sm:top-[26px] sm:left-[26px] sm:right-[26px]'
          : 'top-2.5 left-2.5 right-2.5 sm:top-3.5 sm:left-3.5 sm:right-3.5'
      } z-30 pointer-events-none flex flex-col gap-1.5 transition-all duration-300 ease-out`}
    >
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-w-0 w-full">
        {/* Left: Studio Identity, Wall Name & Wall Switcher */}
        <div
          style={glassStyle}
          className="pointer-events-auto ui-chrome ui-glass-radius flex items-center gap-1 sm:gap-2 border px-1.5 sm:px-2.5 h-9 min-w-0 flex-shrink transition-all duration-200"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0 text-[var(--ui-text-primary)]">
            <AtelierMark
              size={18}
              isDarkSurface={!isLight}
              className="flex-shrink-0"
            />
            <AtelierWordmark
              height={10}
              className="flex-shrink-0 text-[var(--ui-text-primary)]"
            />
            <span
              aria-hidden="true"
              className="hidden sm:inline-block h-3 w-[1px] bg-[var(--ui-divider)]"
            />
            <AtelierWallDescriptor
              height={6.5}
              className={`hidden sm:block flex-shrink-0 ${
                isLight ? 'text-[#2563EB]' : 'text-[#60A5FA]'
              }`}
            />
          </div>

          <div className="h-3.5 w-[1px] bg-[var(--ui-divider)] flex-shrink-0" />

          {/* Editable Board Title */}
          <input
            type="text"
            value={boardName}
            onChange={(e) => onBoardNameChange(e.target.value)}
            placeholder="Untitled Wall"
            aria-label="Current wall name"
            className="bg-transparent font-medium text-xs text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] outline-none w-12 min-[400px]:w-16 sm:w-28 lg:w-36 transition-colors truncate px-1 py-0.5 rounded hover:bg-[var(--ui-chrome-hover)] focus:bg-[var(--ui-chrome-hover)] min-w-0"
          />

          {/* Wall Switcher Trigger */}
          <button
            type="button"
            onClick={onOpenWallManager}
            aria-label={`Switch or manage workspace walls (${wallsCount})`}
            title="Switch or Manage Workspace Walls (W)"
            className="btn-tactile flex items-center gap-1 px-1.5 sm:px-2 h-6 rounded-lg bg-[var(--ui-badge-bg)] hover:bg-[var(--ui-chrome-hover)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] border border-[var(--ui-badge-border)] font-mono text-[10px] transition-all flex-shrink-0"
          >
            <Layers size={11} className="text-[var(--ui-accent-text)]" />
            <span className="hidden md:inline">Walls ({wallsCount})</span>
            <ChevronDown size={10} className="text-[var(--ui-text-muted)]" />
          </button>

          <div className="h-3.5 w-[1px] bg-[var(--ui-divider)] hidden lg:block flex-shrink-0" />

          {/* Live Metrics (desktop wide) */}
          <div
            className="hidden lg:flex items-center gap-1.5 text-[11px] font-mono text-[var(--ui-text-muted)] flex-shrink-0"
            title={[
              `${totalCards} ${totalCards === 1 ? 'card' : 'cards'}`,
              totalHandwriting > 0
                ? `${totalHandwriting} handwritten ${totalHandwriting === 1 ? 'note' : 'notes'}`
                : null,
              totalZones > 0 ? `${totalZones} ${totalZones === 1 ? 'zone' : 'zones'}` : null,
              totalStrokes > 0
                ? `${totalStrokes} ink ${totalStrokes === 1 ? 'stroke' : 'strokes'}`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          >
            <span>
              {totalCards} {totalCards === 1 ? 'card' : 'cards'}
            </span>
            {totalTasks > 0 && (
              <span>
                · {completedTasks}/{totalTasks} tasks
              </span>
            )}
          </div>
        </div>

        {/* Center: Tag Filter Shelf (Tablet / Desktop inline) */}
        {allTags.length > 0 && (
          <div className="pointer-events-none hidden md:flex flex-1 justify-center min-w-0 px-1">
            <div
              style={glassStyle}
              className="pointer-events-auto ui-chrome ui-glass-radius flex items-center gap-1 border px-2 h-9 max-w-[240px] lg:max-w-md overflow-x-auto scrollbar-none text-[11px] font-mono transition-all duration-200"
            >
              <SlidersHorizontal size={11} className="text-[var(--ui-text-muted)] mr-0.5 flex-shrink-0" />

              <button
                type="button"
                onClick={() => onSelectTagFilter(null)}
                className={`btn-pill-tactile px-2 h-6 flex items-center rounded-md transition-all flex-shrink-0 ${
                  activeTagFilter === null
                    ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-semibold shadow-sm'
                    : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                }`}
              >
                all
              </button>

              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectTagFilter(activeTagFilter === tag ? null : tag)}
                  className={`btn-pill-tactile flex items-center gap-1 px-2 h-6 rounded-md transition-all whitespace-nowrap flex-shrink-0 border ${
                    activeTagFilter === tag
                      ? 'bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-semibold shadow-sm'
                      : 'bg-[var(--ui-badge-bg)] border-[var(--ui-badge-border)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:border-[var(--ui-chrome-border-strong)]'
                  }`}
                >
                  <span>#{tag}</span>
                  {activeTagFilter === tag && <X size={10} />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Right: History, Search, Board Menu, Appearance Studio, Help */}
        <div
          style={glassStyle}
          className="pointer-events-auto ui-chrome ui-glass-radius flex items-center gap-0.5 border px-1 h-9 flex-shrink-0 transition-all duration-200"
        >
          {/* Undo */}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label={`Undo (${formatShortcut('Z')})`}
            className={`btn-tactile w-6 sm:w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
              canUndo
                ? 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                : 'text-[var(--ui-text-disabled)] cursor-not-allowed opacity-55'
            }`}
            title={`Undo (${formatShortcut('Z')})`}
          >
            <Undo2 size={13} />
          </button>

          {/* Redo */}
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label={`Redo (${formatShortcut('Y')})`}
            className={`btn-tactile w-6 sm:w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
              canRedo
                ? 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                : 'text-[var(--ui-text-disabled)] cursor-not-allowed opacity-55'
            }`}
            title={`Redo (${formatShortcut('Y')})`}
          >
            <Redo2 size={13} />
          </button>

          <div className="h-3.5 w-[1px] bg-[var(--ui-divider)] mx-0.5 flex-shrink-0" />

          {/* Mobile Tag Ribbon Toggle (< md) */}
          {allTags.length > 0 && (
            <button
              type="button"
              data-testid="mobile-tags-toggle"
              onClick={handleToggleMobileTags}
              aria-expanded={mobileTagsExpanded}
              aria-label={
                activeTagFilter
                  ? `Tag filter active: #${activeTagFilter}. Toggle tags`
                  : 'Toggle tag filters'
              }
              title={
                activeTagFilter
                  ? `Active filter: #${activeTagFilter} · Toggle tags`
                  : 'Toggle tag filters'
              }
              className={`md:hidden btn-tactile relative w-6 h-7 flex items-center justify-center rounded-lg transition-colors ${
                mobileTagsExpanded || activeTagFilter
                  ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] border border-[var(--ui-accent-border)]'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <Hash size={12} />
              {activeTagFilter && !mobileTagsExpanded && (
                <span
                  className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--ui-accent)' }}
                />
              )}
            </button>
          )}

          {/* Search */}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={`Search Workspace (${formatShortcut('K')})`}
            className="btn-tactile flex items-center gap-1.5 px-1.5 sm:px-2 h-7 rounded-lg text-xs text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
            title={`Quick Search (${formatShortcut('K')})`}
          >
            <Search size={13} />
            <span className="hidden sm:inline font-mono text-[10px] bg-[var(--ui-badge-bg)] text-[var(--ui-text-secondary)] px-1 py-0.2 rounded border border-[var(--ui-badge-border)]">
              {IS_MAC ? '⌘K' : 'Ctrl K'}
            </span>
          </button>

          <div className="h-3.5 w-[1px] bg-[var(--ui-divider)] mx-0.5 flex-shrink-0" />

          {/* Grouped Board Actions Menu (Export SVG, Export JSON, Import JSON, Clear Board) */}
          <div className="relative" ref={boardMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsBoardMenuOpen((prev) => {
                  if (prev) setConfirmClear(false);
                  return !prev;
                });
              }}
              aria-label="Board actions: export, import, or clear"
              aria-expanded={isBoardMenuOpen}
              title="Board Export, Import & Reset"
              className={`btn-tactile flex items-center gap-1 px-1.5 sm:px-2 h-7 rounded-lg text-xs transition-colors ${
                isBoardMenuOpen
                  ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] border border-[var(--ui-accent-border)]'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <MoreHorizontal size={14} className="transition-transform duration-150" />
              <span className="hidden sm:inline font-mono text-[11px]">Board</span>
              <ChevronDown
                size={11}
                className={`hidden sm:inline transition-transform duration-200 ${
                  isBoardMenuOpen ? 'rotate-180 text-[var(--ui-accent-text)]' : 'text-[var(--ui-text-muted)]'
                }`}
              />
            </button>

            {isBoardMenuOpen && (
              <div
                role="menu"
                className="popover-animate ui-elevated absolute right-0 top-10 w-52 border rounded-xl p-1.5 z-50 font-sans text-xs backdrop-blur-xl"
              >
                <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--ui-text-muted)] border-b border-[var(--ui-divider)] mb-1">
                  Wall File & Actions
                </div>

                <button
                  type="button"
                  role="menuitem"
                  data-testid="export-svg-btn"
                  onClick={() => {
                    onExportSvg();
                    setIsBoardMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors text-left"
                >
                  <FileDown size={13} className="text-[var(--ui-accent-text)]" />
                  <span>Export Blueprint (SVG)</span>
                </button>

                {onExportPng && (
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="export-png-btn"
                    onClick={() => {
                      onExportPng();
                      setIsBoardMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors text-left"
                  >
                    <ImageIcon size={13} className="text-[var(--ui-accent-text)]" />
                    <span>Export Image (PNG)</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportBackup();
                    setIsBoardMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors text-left"
                >
                  <Download size={13} className="text-[var(--ui-text-muted)]" />
                  <span>Export Backup (JSON)</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    fileInputRef.current?.click();
                    setIsBoardMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors text-left"
                >
                  <Upload size={13} className="text-[var(--ui-text-muted)]" />
                  <span>Import Backup (JSON)</span>
                </button>

                <div className="h-[1px] bg-[var(--ui-divider)] my-1" />

                {confirmClear ? (
                  <div className="popover-animate p-1.5 rounded-lg bg-[var(--ui-danger-bg)] border border-[var(--ui-danger-border)] space-y-1.5">
                    <div className="text-[11px] font-mono text-[var(--ui-danger-text)] px-1">
                      Clear all cards on this wall?
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmClear(false);
                          setIsBoardMenuOpen(false);
                          onClearBoard();
                        }}
                        className="flex-1 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-medium text-[11px] transition-colors"
                      >
                        Yes, Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="flex-1 py-1 rounded bg-[var(--ui-chrome-hover)] hover:bg-[var(--ui-chrome-active)] text-[var(--ui-text-primary)] text-[11px] transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setConfirmClear(true)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[var(--ui-danger-text)] hover:bg-[var(--ui-danger-bg)] transition-colors text-left"
                  >
                    <RotateCcw size={13} />
                    <span>Clear Current Wall</span>
                  </button>
                )}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Appearance Studio (Liquid Glass Controls) */}
          {onOpenAppearance && (
            <button
              type="button"
              onClick={onOpenAppearance}
              aria-label="Appearance Studio (Liquid Glass)"
              aria-pressed={isAppearanceOpen}
              title="Appearance Studio · Liquid Glass"
              className={`btn-tactile w-6 sm:w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                isAppearanceOpen
                  ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] shadow-sm'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              <GlassMark size={13} />
            </button>
          )}

          {/* Shortcuts */}
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="Keyboard Shortcuts (?)"
            className="btn-tactile w-6 sm:w-7 h-7 flex items-center justify-center rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
            title="Keyboard Shortcuts (?)"
          >
            <HelpCircle size={13} />
          </button>
        </div>
      </div>

      {/* Mobile / Narrow-Screen Collapsible Tag Filter Ribbon */}
      {allTags.length > 0 && mobileTagsExpanded && (
        <div className="pointer-events-none flex md:hidden justify-center w-full modal-card-animate">
          <div
            data-testid="mobile-tag-ribbon"
            style={glassStyle}
            className="pointer-events-auto ui-chrome ui-glass-radius flex items-center gap-1 border px-2 pr-4 h-8 max-w-full overflow-x-auto scrollbar-none text-[11px] font-mono max-md:[mask-image:linear-gradient(to_right,#000_calc(100%-18px),transparent)]"
          >
            <SlidersHorizontal size={10} className="text-[var(--ui-text-muted)] mr-0.5 flex-shrink-0" />
            <button
              type="button"
              onClick={() => onSelectTagFilter(null)}
              className={`btn-pill-tactile px-2 h-5 flex items-center rounded-md transition-all flex-shrink-0 ${
                activeTagFilter === null
                  ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-semibold shadow-sm'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              all
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTagFilter(activeTagFilter === tag ? null : tag)}
                className={`btn-pill-tactile flex items-center gap-1 px-2 h-5 rounded-md transition-all whitespace-nowrap flex-shrink-0 border ${
                  activeTagFilter === tag
                    ? 'bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-semibold shadow-sm'
                    : 'bg-[var(--ui-badge-bg)] border-[var(--ui-badge-border)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)]'
                }`}
              >
                <span>#{tag}</span>
                {activeTagFilter === tag && <X size={10} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
