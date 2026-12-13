import React, { useState } from 'react';
import { Pin, ChevronDown, Plus, X, Split } from 'lucide-react';
import type { CardColor } from '../../types';
import { ARCHIVE_THEMES } from '../../constants/theme';
import { useGlassSurface } from '../../context/LiquidGlassContext';

interface CardHeaderProps {
  title: string;
  onTitleChange: (newTitle: string) => void;
  color: CardColor;
  accentColorOverride?: string;
  tags?: string[];
  onAddTag?: (tag: string) => void;
  onRemoveTag?: (tag: string) => void;
  showTagInput?: boolean;
  onCloseTagInput?: () => void;
  pinned: boolean;
  onTogglePin: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  placeholder?: string;
  icon?: React.ReactNode;
  onSeparateOverlap?: () => void;
  isOverlapping?: boolean;
  textColorOverride?: string;
  isLightSurface?: boolean;
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  title,
  onTitleChange,
  color,
  accentColorOverride,
  tags = [],
  onAddTag,
  onRemoveTag,
  showTagInput = false,
  onCloseTagInput,
  pinned,
  onTogglePin,
  collapsed = false,
  onToggleCollapse,
  placeholder = 'Untitled',
  icon,
  onSeparateOverlap,
  isOverlapping = false,
  textColorOverride,
  isLightSurface,
}) => {
  const [newTagText, setNewTagText] = useState('');
  const themeTokens = ARCHIVE_THEMES[color] || ARCHIVE_THEMES.slate;
  const { forcesDarkInk } = useGlassSurface('cards', 'card');
  const resolvedLight = isLightSurface !== undefined ? isLightSurface : forcesDarkInk;

  const handleTagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTagText.trim() && onAddTag) {
      const cleanTag = newTagText.trim().toLowerCase().replace(/^#/, '');
      if (cleanTag && !tags.includes(cleanTag)) {
        onAddTag(cleanTag);
      }
      setNewTagText('');
      onCloseTagInput?.();
    }
  };

  return (
    <div
      className={`flex flex-col border-b select-none transition-colors duration-200 ${
        resolvedLight ? 'border-black/10 bg-black/[0.028]' : 'border-white/10 bg-black/20'
      }`}
    >
      {/* 2px Archival Accent Stripe */}
      <div
        className={`h-[2px] w-full ${accentColorOverride ? '' : themeTokens.accentBar}`}
        style={accentColorOverride ? { backgroundColor: accentColorOverride } : undefined}
      />

      {/* Main Clean Header Row: Full-width title + subtle status icons only */}
      <div className="px-3.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {icon && (
            <span
              className={`opacity-75 flex-shrink-0 ${
                resolvedLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              {icon}
            </span>
          )}
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className={`w-full bg-transparent font-medium text-xs tracking-tight outline-none truncate rounded px-1 -mx-1 transition-colors ${
              resolvedLight
                ? 'text-zinc-900 placeholder:text-zinc-400 hover:bg-black/5 focus:bg-black/5'
                : 'text-zinc-100 placeholder:text-zinc-500 hover:bg-white/5 focus:bg-white/5'
            }`}
            style={textColorOverride ? { color: textColorOverride } : undefined}
            onMouseDown={(e) => e.stopPropagation()}
          />
        </div>

        {/* Status indicators (only rendered when active) */}
        {(pinned || isOverlapping || collapsed) && (
          <div className="flex items-center gap-1 flex-shrink-0" onMouseDown={(e) => e.stopPropagation()}>
            {isOverlapping && onSeparateOverlap && (
              <button
                type="button"
                onClick={onSeparateOverlap}
                aria-label="Separate overlapping card"
                title="Card is overlapping: Click to separate with 24px clearance"
                className={`btn-tactile p-1 rounded border transition-colors ${
                  resolvedLight
                    ? 'text-amber-700 bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/35'
                    : 'text-amber-400 bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/35'
                }`}
              >
                <Split size={11} />
              </button>
            )}
            {pinned && (
              <button
                type="button"
                onClick={onTogglePin}
                aria-label="Unpin card"
                title="Pinned in place (click to unpin)"
                className={`btn-tactile p-1 rounded transition-colors check-pop ${
                  resolvedLight
                    ? 'text-blue-600 hover:bg-blue-500/10'
                    : 'text-blue-400 hover:bg-blue-500/10'
                }`}
              >
                <Pin size={11} />
              </button>
            )}
            {collapsed && onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand card"
                title="Collapsed (click to expand)"
                className={`btn-tactile p-1 rounded transition-colors ${
                  resolvedLight
                    ? 'text-zinc-600 hover:text-zinc-900 hover:bg-black/8'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/10'
                }`}
              >
                <ChevronDown size={12} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Inline Tag Input (opened from Floating Card Toolbar) */}
      {showTagInput && (
        <form
          onSubmit={handleTagSubmit}
          className="popover-animate-center px-3.5 pb-2 flex items-center gap-1.5"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <span className={`text-[11px] font-mono ${resolvedLight ? 'text-zinc-500' : 'text-zinc-400'}`}>#</span>
          <input
            type="text"
            autoFocus
            value={newTagText}
            onChange={(e) => setNewTagText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                onCloseTagInput?.();
              }
            }}
            placeholder="add-tag..."
            className={`flex-1 rounded px-2 py-0.5 text-[11px] font-mono outline-none border transition-colors ${
              resolvedLight
                ? 'bg-black/5 border-black/15 text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600'
                : 'bg-black/35 border-white/15 text-zinc-100 placeholder:text-zinc-500 focus:border-blue-400'
            }`}
          />
          <button
            type="submit"
            aria-label="Confirm add tag"
            className="p-1 rounded bg-[var(--ui-accent)] hover:bg-[var(--ui-accent-hover)] text-[var(--ui-accent-solid-text)] transition-colors"
          >
            <Plus size={11} />
          </button>
          <button
            type="button"
            aria-label="Cancel add tag"
            onClick={() => onCloseTagInput?.()}
            className={`p-1 rounded transition-colors ${
              resolvedLight ? 'text-zinc-500 hover:text-zinc-900' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <X size={11} />
          </button>
        </form>
      )}

      {/* Tags Row */}
      {tags.length > 0 && (
        <div className="px-3.5 pb-2 flex flex-wrap gap-1" onMouseDown={(e) => e.stopPropagation()}>
          {tags.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono group/tag ${
                resolvedLight
                  ? 'bg-black/[0.05] border-black/12 text-zinc-700'
                  : 'bg-white/[0.07] border-white/12 text-zinc-300'
              }`}
            >
              #{tag}
              {onRemoveTag && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveTag(tag);
                  }}
                  aria-label={`Remove tag ${tag}`}
                  className={`opacity-65 group-hover/tag:opacity-100 transition-opacity ${
                    resolvedLight
                      ? 'text-zinc-500 hover:text-rose-600'
                      : 'text-zinc-400 hover:text-rose-400'
                  }`}
                  title="Remove tag"
                >
                  <X size={9} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
