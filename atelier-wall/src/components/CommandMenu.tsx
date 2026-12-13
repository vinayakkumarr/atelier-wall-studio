import React, { useState, useEffect, useRef, useMemo } from 'react';
import { usePresence } from '../hooks/usePresence';
import {
  Search,
  FileText,
  CheckSquare,
  Image as ImageIcon,
  Globe,
  Layers,
  PenLine,
  X,
} from 'lucide-react';
import type { CustomNode } from '../types';
import { SpecimenMark } from './icons/StudioMarks';
import { useGlassSurface } from '../context/LiquidGlassContext';

interface CommandMenuProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: CustomNode[];
  onSelectNode: (nodeId: string, position: { x: number; y: number }) => void;
}

function stripMarkdownPreview(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[•\-*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const CommandMenu: React.FC<CommandMenuProps> = ({
  isOpen,
  onClose,
  nodes,
  onSelectNode,
}) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setTypeFilter('all');
      setActiveIndex(0);
    }
  }, [isOpen]);

  const filteredNodes = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();
    return nodes.filter((node) => {
      if (typeFilter !== 'all' && node.type !== typeFilter) return false;
      if (!normalizedQuery) return true;

      const data = node.data as any;
      const titleMatch = (data?.title || data?.label || '').toLowerCase().includes(normalizedQuery);
      const contentMatch = (data?.content || data?.text || '').toLowerCase().includes(normalizedQuery);
      const checklistMatch = (data?.items || []).some(
        (item: any) => item?.text && String(item.text).toLowerCase().includes(normalizedQuery)
      );
      const urlMatch = (data?.url || '').toLowerCase().includes(normalizedQuery);
      const tagMatch = (data?.tags || []).some((tag: string) =>
        tag.toLowerCase().includes(normalizedQuery.replace(/^#/, ''))
      );
      return titleMatch || contentMatch || checklistMatch || urlMatch || tagMatch;
    });
  }, [nodes, query, typeFilter]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, typeFilter, isOpen]);

  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const { shouldRender, isExiting } = usePresence(isOpen, 165);
  const { style: glassStyle } = useGlassSurface('overlays', 'modal');
  if (!shouldRender) return null;

  const getNodeIcon = (type?: string) => {
    switch (type) {
      case 'note':
        return <FileText size={13} className="text-[var(--ui-text-secondary)]" />;
      case 'checklist':
        return <CheckSquare size={13} className="text-[var(--ui-text-secondary)]" />;
      case 'creative':
        return <SpecimenMark size={13} className="text-[var(--ui-accent-text)]" />;
      case 'image':
        return <ImageIcon size={13} className="text-[var(--ui-text-secondary)]" />;
      case 'link':
        return <Globe size={13} className="text-[var(--ui-text-secondary)]" />;
      case 'group':
        return <Layers size={13} className="text-[var(--ui-text-secondary)]" />;
      case 'handwriting':
        return <PenLine size={13} className="text-[var(--ui-accent-text)]" />;
      default:
        return <FileText size={13} className="text-[var(--ui-text-secondary)]" />;
    }
  };

  const getNodePreview = (node: CustomNode) => {
    const data = node.data as any;
    if (typeof data?.text === 'string' && node.type === 'handwriting') {
      return data.text.trim() || 'Handwritten Note';
    }
    if (data?.content) return stripMarkdownPreview(String(data.content));
    if (data?.items) {
      return `${data.items.length} items (${data.items.filter((i: any) => i.done).length} completed)`;
    }
    if (data?.url) return data.url;
    if (data?.caption) return data.caption;
    if (data?.label) return `Zone: ${data.label}`;
    return 'Empty card';
  };

  const getTypeLabel = (type?: string) => {
    switch (type) {
      case 'note':
        return 'Note';
      case 'checklist':
        return 'Tasks';
      case 'creative':
        return 'Specimen';
      case 'image':
        return 'Image';
      case 'link':
        return 'Link';
      case 'group':
        return 'Zone';
      case 'handwriting':
        return 'Handwriting';
      default:
        return type || 'Card';
    }
  };

  const handleSelectActive = () => {
    const target = filteredNodes[activeIndex];
    if (target) {
      onSelectNode(target.id, target.position);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Search"
      className={`fixed inset-0 z-50 bg-[var(--modal-backdrop)] backdrop-blur-md flex items-start justify-center pt-14 sm:pt-20 p-3 sm:p-4 select-none ${
        isExiting ? 'modal-backdrop-exit pointer-events-none' : 'modal-backdrop-animate'
      }`}
      onClick={onClose}
    >
      <div
        style={glassStyle}
        className={`ui-glass-modal ui-glass-radius w-full max-w-lg max-h-[calc(100dvh-5rem)] border overflow-hidden flex flex-col ${
          isExiting ? 'modal-card-exit' : 'modal-card-animate'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search header */}
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[var(--ui-divider)] bg-[var(--modal-header-bg)]">
          <Search size={15} className="text-[var(--ui-text-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, tasks, specimens, links, or #tags..."
            className="flex-1 bg-transparent text-xs text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] outline-none font-mono"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  filteredNodes.length > 0 ? (prev + 1) % filteredNodes.length : 0
                );
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  filteredNodes.length > 0
                    ? (prev - 1 + filteredNodes.length) % filteredNodes.length
                    : 0
                );
              } else if (e.key === 'Enter') {
                e.preventDefault();
                handleSelectActive();
              }
            }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Search"
            className="p-1 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="px-3 py-1.5 bg-[var(--modal-subbar-bg)] border-b border-[var(--ui-divider)] flex items-center gap-1 overflow-x-auto scrollbar-none text-[11px] font-mono">
          {[
            { id: 'all', label: 'All' },
            { id: 'note', label: 'Notes' },
            { id: 'checklist', label: 'Tasks' },
            { id: 'creative', label: 'Specimens' },
            { id: 'image', label: 'Images' },
            { id: 'link', label: 'Links' },
            { id: 'group', label: 'Zones' },
            { id: 'handwriting', label: 'Handwritten' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypeFilter(item.id)}
              className={`px-2 py-0.5 rounded-md transition-colors whitespace-nowrap ${
                typeFilter === item.id
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-solid-text)] font-semibold shadow-sm'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Search results */}
        <div className="max-h-80 overflow-y-auto p-1.5 space-y-0.5 font-mono">
          {filteredNodes.length > 0 ? (
            filteredNodes.map((node, index) => {
              const data = node.data as any;
              const tags = (data?.tags as string[]) || [];
              const isHighlighted = index === activeIndex;

              return (
                <div
                  key={node.id}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => {
                    onSelectNode(node.id, node.position);
                    onClose();
                  }}
                  className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors border ${
                    isHighlighted
                      ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent-border)]'
                      : 'border-transparent hover:bg-[var(--modal-item-hover)]'
                  }`}
                >
                  <div className="mt-0.5 p-1.5 rounded-md bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)]">
                    {getNodeIcon(node.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-sans font-medium text-[var(--ui-text-primary)] truncate">
                        {data?.title || data?.label || 'Untitled'}
                      </h4>
                      <span className="text-[10px] text-[var(--ui-text-muted)] uppercase shrink-0">
                        {getTypeLabel(node.type)}
                      </span>
                    </div>

                    <p className="text-[11px] font-sans text-[var(--ui-text-muted)] truncate mt-0.5">
                      {getNodePreview(node)}
                    </p>

                    {tags.length > 0 && (
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {tags.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] px-1.5 rounded bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] text-[var(--ui-text-secondary)]"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-8 text-center text-xs text-[var(--ui-text-muted)] font-mono">
              No matching records for "{query}"
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3.5 py-2 bg-[var(--modal-header-bg)] border-t border-[var(--ui-divider)] flex items-center justify-between text-[11px] text-[var(--ui-text-muted)] font-mono">
          <span>↑↓ Navigate · Enter to jump</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
};
