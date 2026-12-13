import React, { useState, useCallback } from 'react';
import { useReactFlow, NodeResizer, type NodeProps } from '@xyflow/react';
import { ExternalLink, Globe, Copy, Check } from 'lucide-react';
import type { LinkNodeData, CardColor, CardSizePreset } from '../../types';
import { ARCHIVE_THEMES } from '../../constants/theme';
import { CardHeader } from './CardHeader';
import { CardFloatingToolbar } from './CardFloatingToolbar';
import { NodeHandles } from './NodeHandles';
import { CardRegistrationCorners } from './CardRegistrationCorners';
import { bringToFront, sendToBack, resolveCardOverlaps } from '../../utils/cardArrangement';
import { useIsNodeOverlapping, useIsSingleSelected } from '../../context/OverlapContext';
import { useGlassSurface } from '../../context/LiquidGlassContext';

const PRESET_WIDTHS: Record<CardSizePreset, number> = {
  S: 260,
  M: 320,
  L: 440,
  XL: 600,
  auto: 320,
};

export const LinkNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const nodeData = data as unknown as LinkNodeData;
  const { setNodes, setEdges } = useReactFlow();
  const [copied, setCopied] = useState(false);
  const [showTagInput, setShowTagInput] = useState(false);
  const { style: glassStyle } = useGlassSurface('cards', 'card');

  const color = nodeData.color || 'blue';
  const pinned = !!nodeData.pinned;
  const collapsed = !!nodeData.collapsed;
  const tags = nodeData.tags || [];
  const sizePreset = nodeData.sizePreset || 'M';
  const isOverlapping = useIsNodeOverlapping(id);
  const isSingleSelected = useIsSingleSelected(id);

  const themeTokens = ARCHIVE_THEMES[color] || ARCHIVE_THEMES.blue;

  const handleSizePresetChange = useCallback(
    (preset: CardSizePreset) => {
      window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
      const targetWidth = PRESET_WIDTHS[preset] || 320;
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === id) {
            return {
              ...n,
              style: {
                ...n.style,
                width: targetWidth,
                height: undefined,
              },
              data: {
                ...n.data,
                sizePreset: preset,
                customWidth: targetWidth,
                customHeight: undefined,
                updatedAt: Date.now(),
              },
            };
          }
          return n;
        })
      );
    },
    [id, setNodes]
  );

  const updateData = useCallback(
    (updates: Partial<LinkNodeData>) => {
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === id) {
            return {
              ...node,
              draggable: updates.pinned !== undefined ? !updates.pinned : node.draggable,
              data: {
                ...node.data,
                ...updates,
                updatedAt: Date.now(),
              },
            };
          }
          return node;
        })
      );
    },
    [id, setNodes]
  );

  const handleDelete = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  }, [id, setNodes, setEdges]);

  const handleDuplicate = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    const newId = `link-${Date.now()}`;
    setNodes((nds) => {
      const current = nds.find((n) => n.id === id);
      if (!current) return nds;
      return [
        ...nds,
        {
          ...current,
          id: newId,
          position: {
            x: current.position.x + 24,
            y: current.position.y + 24,
          },
          data: {
            ...current.data,
            title: `${nodeData.title || 'Bookmark'} (Copy)`,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          selected: false,
        },
      ];
    });
  }, [id, nodeData.title, setNodes]);

  const handleBringToFront = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => bringToFront(nds, new Set([id])));
  }, [id, setNodes]);

  const handleSendToBack = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => sendToBack(nds, new Set([id])));
  }, [id, setNodes]);

  const handleSeparateOverlap = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => resolveCardOverlaps(nds, new Set([id])));
  }, [id, setNodes]);

  const getCleanDomain = (urlStr?: string): string | null => {
    if (!urlStr || typeof urlStr !== 'string' || urlStr.trim().length < 3) return null;
    try {
      let target = urlStr.trim();
      if (!target.startsWith('http://') && !target.startsWith('https://')) {
        target = 'https://' + target;
      }
      const host = new URL(target).hostname.replace(/^www\./, '');
      return host && host.includes('.') ? host : null;
    } catch {
      return null;
    }
  };

  const getSafeUrl = (urlStr?: string): string => {
    if (!urlStr) return '';
    const trimmed = urlStr.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    if (/^[a-z0-9+.-]+:/i.test(trimmed)) {
      return ''; // Disallow dangerous schemes like javascript: or data:
    }
    return `https://${trimmed}`;
  };

  const domain = getCleanDomain(nodeData.url);
  const safeUrl = getSafeUrl(nodeData.url);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(domain)}`
    : null;

  const markCopied = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fallbackCopyText = (text: string): boolean => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyLink = () => {
    if (!safeUrl) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(safeUrl)
        .then(markCopied)
        .catch(() => {
          if (fallbackCopyText(safeUrl)) markCopied();
        });
      return;
    }
    if (fallbackCopyText(safeUrl)) {
      markCopied();
    }
  };

  return (
    <>
      <CardFloatingToolbar
        isVisible={Boolean(selected && isSingleSelected)}
        color={color}
        onColorChange={(newColor: CardColor) => updateData({ color: newColor })}
        sizePreset={sizePreset}
        onSizePresetChange={handleSizePresetChange}
        pinned={pinned}
        onTogglePin={() => updateData({ pinned: !pinned })}
        collapsed={collapsed}
        onToggleCollapse={() => updateData({ collapsed: !collapsed })}
        onToggleTagInput={() => setShowTagInput((prev) => !prev)}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onBringToFront={handleBringToFront}
        onSendToBack={handleSendToBack}
        onSeparateOverlap={handleSeparateOverlap}
        isOverlapping={isOverlapping}
      />
      <NodeResizer
        isVisible={selected && !pinned}
        minWidth={240}
        minHeight={120}
        maxWidth={1000}
        maxHeight={1400}
        lineClassName="!border-blue-500/60 !border-dashed"
        handleClassName="!w-2.5 !h-2.5 !bg-blue-500 !border !border-white !rounded-sm hover:!scale-125 !shadow-md"
        onResizeEnd={(_evt, params) => {
          updateData({
            customWidth: Math.round(params.width),
            customHeight: Math.round(params.height),
          });
        }}
      />
      <div
        onDoubleClick={(e) => e.stopPropagation()}
        style={{
          width: nodeData.customWidth ? `${nodeData.customWidth}px` : undefined,
          height: !collapsed && nodeData.customHeight ? `${nodeData.customHeight}px` : undefined,
        }}
        className="node-entrance-animate group relative w-full h-full min-w-[240px] flex flex-col"
      >
        <CardRegistrationCorners selected={selected} />
        <NodeHandles colorHex={themeTokens.accentHex} />

        <div
          style={glassStyle}
          className={`ui-card-shell ui-glass-radius border transition-all duration-150 w-full h-full flex flex-col flex-1 overflow-hidden ${
            selected ? 'ui-card-shell-selected ring-1 ring-[var(--ui-accent-border)]' : ''
          }`}
        >

        <CardHeader
          title={nodeData.title || ''}
          onTitleChange={(title) => updateData({ title })}
          color={color}
          tags={tags}
          onAddTag={(tag) => updateData({ tags: [...tags, tag] })}
          onRemoveTag={(tag) => updateData({ tags: tags.filter((t) => t !== tag) })}
          showTagInput={showTagInput}
          onCloseTagInput={() => setShowTagInput(false)}
          pinned={pinned}
          onTogglePin={() => updateData({ pinned: !pinned })}
          collapsed={collapsed}
          onToggleCollapse={() => updateData({ collapsed: !collapsed })}
          placeholder="Link Title"
          onSeparateOverlap={handleSeparateOverlap}
          isOverlapping={isOverlapping}
          icon={
            faviconUrl ? (
              <img
                src={faviconUrl}
                alt=""
                className="w-3.5 h-3.5 rounded-sm object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <Globe size={13} />
            )
          }
        />

      <div
        className={`collapse-accordion ${collapsed ? '' : 'flex-1 min-h-0'}`}
        data-collapsed={collapsed}
        aria-hidden={collapsed}
      >
        <div className="collapse-accordion-inner flex-1">
        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col overflow-hidden">
          {/* URL Input */}
          <div
            className="flex items-center gap-1.5 bg-[var(--ui-input-bg)] border border-[var(--ui-input-border)] rounded px-2.5 py-1.5 shrink-0"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              value={nodeData.url || ''}
              onChange={(e) => updateData({ url: e.target.value })}
              placeholder="https://source.url"
              className="nodrag select-text flex-1 bg-transparent text-[11px] font-mono text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] outline-none truncate"
            />
            {nodeData.url && (
              <div className="flex items-center gap-1">
                {safeUrl && (
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    title="Copy URL"
                    className="text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] p-0.5 rounded transition-colors"
                  >
                    {copied ? <Check size={11} className="text-[var(--ui-success-text)]" /> : <Copy size={11} />}
                  </button>
                )}
                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--ui-text-muted)] hover:text-[var(--ui-accent-text)] p-0.5 rounded transition-colors"
                    title="Open source"
                  >
                    <ExternalLink size={11} />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Description */}
          <textarea
            value={nodeData.description || ''}
            onChange={(e) => updateData({ description: e.target.value })}
            placeholder="Key takeaway or reference notes..."
            rows={3}
            className="nodrag select-text w-full bg-transparent resize-none text-xs text-[var(--ui-text-secondary)] placeholder:text-[var(--ui-text-placeholder)] outline-none border-none min-h-[50px] flex-1 leading-relaxed overflow-y-auto"
            onMouseDown={(e) => e.stopPropagation()}
          />

          {/* Footer with Domain badge */}
          <div className="pt-2 flex items-center justify-between text-[10px] font-mono border-t border-[var(--ui-divider)] shrink-0">
            <span className="nodrag select-text text-[var(--ui-text-muted)] truncate max-w-[180px]">{domain}</span>
            <span className="text-[var(--ui-text-subtle)] uppercase tracking-wider">Link</span>
          </div>
        </div>
        </div>
      </div>
      </div>
    </div>
    </>
  );
};
