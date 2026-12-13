import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useReactFlow, NodeResizer, type NodeProps } from '@xyflow/react';
import { FileText, Eye, Check, Bold, Italic, List, Code, CheckSquare } from 'lucide-react';
import type { NoteNodeData, CardColor, CardSizePreset } from '../../types';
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

export const NoteNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const nodeData = data as unknown as NoteNodeData;
  const { setNodes, setEdges } = useReactFlow();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showTagInput, setShowTagInput] = useState(false);
  const { style: glassStyle } = useGlassSurface('cards', 'card');

  const color = nodeData.color || 'slate';
  const pinned = !!nodeData.pinned;
  const collapsed = !!nodeData.collapsed;
  const isPreview = !!nodeData.isMarkdownPreview;
  const tags = nodeData.tags || [];
  const sizePreset = nodeData.sizePreset || 'M';
  const isOverlapping = useIsNodeOverlapping(id);
  const isSingleSelected = useIsSingleSelected(id);

  const themeTokens = ARCHIVE_THEMES[color] || ARCHIVE_THEMES.slate;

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
    (updates: Partial<NoteNodeData>) => {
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
    const newId = `note-${Date.now()}`;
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
            title: `${nodeData.title || 'Note'} (Copy)`,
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

  const handleConvertToChecklist = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    const content = nodeData.content || '';
    const lines = content
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const items = lines.map((line, idx) => {
      const cleanText = line.replace(/^[•\-*]\s*/, '').replace(/^\d+\.\s*/, '');
      return {
        id: `item-${Date.now()}-${idx}`,
        text: cleanText || 'New task',
        done: false,
      };
    });

    const fallbackItems =
      items.length > 0 ? items : [{ id: `item-1`, text: 'Initial task', done: false }];

    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === id) {
          return {
            ...node,
            type: 'checklist',
            data: {
              title: nodeData.title || 'Checklist',
              items: fallbackItems,
              color: nodeData.color || 'emerald',
              tags: nodeData.tags || [],
              pinned: nodeData.pinned || false,
              collapsed: false,
              createdAt: nodeData.createdAt || Date.now(),
              updatedAt: Date.now(),
            },
          };
        }
        return node;
      })
    );
  }, [id, nodeData, setNodes]);

  const hasListContent = useMemo(() => {
    const text = nodeData.content || '';
    return text.includes('\n') || /^[•\-*\d]/.test(text.trim());
  }, [nodeData.content]);

  const insertFormatting = (prefix: string, suffix: string = '') => {
    const el = textareaRef.current;
    const current = nodeData.content || '';
    if (!el) {
      updateData({ content: `${current}${current ? '\n' : ''}${prefix}text${suffix}` });
      return;
    }

    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const selectedText = current.slice(start, end);
    const replacement = `${prefix}${selectedText || 'text'}${suffix}`;
    const nextContent = current.slice(0, start) + replacement + current.slice(end);
    updateData({ content: nextContent });

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + (selectedText ? selectedText.length : 4);
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const renderInline = (content: string) => {
    const parts = content.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={i} className="font-semibold text-[var(--ui-text-primary)]">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
  };

  const renderSimpleMarkdown = (text: string) => {
    if (!text.trim()) {
      return <p className="text-[var(--ui-text-muted)] italic text-xs">Empty thought note. Click edit to write.</p>;
    }

    const lines = text.split('\n');
    return (
      <div className="space-y-1.5 text-[13px] text-[var(--ui-text-secondary)] leading-relaxed font-normal">
        {lines.map((line, idx) => {
          if (line.startsWith('### ')) {
            return <h4 key={idx} className="font-semibold text-[var(--ui-text-primary)] mt-2 text-[13px]">{line.replace('### ', '')}</h4>;
          }
          if (line.startsWith('## ')) {
            return <h3 key={idx} className="font-semibold text-[var(--ui-text-primary)] mt-2 text-[14px]">{line.replace('## ', '')}</h3>;
          }
          if (line.startsWith('# ')) {
            return <h2 key={idx} className="font-bold text-[var(--ui-text-primary)] mt-2 text-[15px]">{line.replace('# ', '')}</h2>;
          }
          if (line.startsWith('• ') || line.startsWith('- ') || line.startsWith('* ')) {
            return (
              <div key={idx} className="flex items-start gap-1.5 ml-1">
                <span className="text-[var(--ui-text-muted)] font-bold">•</span>
                <span>{renderInline(line.slice(2))}</span>
              </div>
            );
          }
          if (line.startsWith('`') && line.endsWith('`')) {
            return (
              <pre key={idx} className="p-1.5 rounded bg-[var(--card-code-bg)] border border-[var(--ui-chrome-border)] font-mono text-[11px] text-[var(--ui-text-secondary)] overflow-x-auto">
                {line.replace(/`/g, '')}
              </pre>
            );
          }
          return <p key={idx} className="min-h-[1em]">{renderInline(line)}</p>;
        })}
      </div>
    );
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
        minHeight={130}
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
          placeholder="Note Title"
          icon={<FileText size={13} />}
          onSeparateOverlap={handleSeparateOverlap}
          isOverlapping={isOverlapping}
        />

      <div
        className={`collapse-accordion ${collapsed ? '' : 'flex-1 min-h-0'}`}
        data-collapsed={collapsed}
        aria-hidden={collapsed}
      >
        <div className="collapse-accordion-inner flex-1">
        <div className="p-3.5 flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Subtle formatting bar */}
          {!isPreview && (
            <div
              className="flex items-center gap-1 mb-2 pb-1.5 border-b border-[var(--ui-divider)] flex-shrink-0"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => insertFormatting('**', '**')}
                title="Bold"
                aria-label="Bold"
                className="p-1 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
              >
                <Bold size={11} />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('*', '*')}
                title="Italic"
                aria-label="Italic"
                className="p-1 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
              >
                <Italic size={11} />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('• ')}
                title="List"
                aria-label="Bullet list"
                className="p-1 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
              >
                <List size={11} />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('`', '`')}
                title="Code"
                aria-label="Code"
                className="p-1 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
              >
                <Code size={11} />
              </button>

              <div className="ml-auto">
                <button
                  type="button"
                  onClick={() => updateData({ isMarkdownPreview: true })}
                  className="flex items-center gap-1 text-[10px] text-[var(--ui-text-primary)] px-2 py-0.5 rounded bg-[var(--ui-badge-bg)] hover:bg-[var(--ui-chrome-hover)] border border-[var(--ui-badge-border)] font-mono transition-colors"
                  title="Done editing (show formatted note)"
                >
                  <Check size={10} className="text-[var(--ui-accent-text)]" />
                  <span>Done</span>
                </button>
              </div>
            </div>
          )}

          {/* Body */}
          {isPreview ? (
            <div
              className="nodrag select-text cursor-text flex-1 min-h-[70px] overflow-y-auto pr-1 rounded hover:bg-[var(--ui-chrome-hover)] transition-colors"
              onClick={(e) => {
                if (window.getSelection()?.toString()) return;
                e.stopPropagation();
                updateData({ isMarkdownPreview: false });
              }}
              title="Click to edit note (or drag across text to copy)"
            >
              {renderSimpleMarkdown(nodeData.content || '')}
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={nodeData.content || ''}
              onChange={(e) => updateData({ content: e.target.value })}
              placeholder="Write your note..."
              className="w-full flex-1 bg-transparent resize-none text-[13px] leading-relaxed outline-none border-none min-h-[70px] font-normal text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] overflow-y-auto"
              onMouseDown={(e) => e.stopPropagation()}
            />
          )}

          {/* Footer Metadata */}
          <div className="pt-2 mt-auto flex items-center justify-between text-[10px] font-mono text-[var(--ui-text-muted)] border-t border-[var(--ui-divider)] flex-shrink-0">
            <span>
              {nodeData.content ? nodeData.content.trim().split(/\s+/).filter(Boolean).length : 0}w
            </span>

            <div className="flex items-center gap-2">
              {hasListContent && (
                <button
                  type="button"
                  onClick={handleConvertToChecklist}
                  title="Convert bullet lines into a Tasks card"
                  className="flex items-center gap-1 text-[var(--ui-text-muted)] hover:text-[var(--ui-accent-text)] transition-colors"
                >
                  <CheckSquare size={10} />
                  <span>To Tasks</span>
                </button>
              )}

              {isPreview && (
                <button
                  type="button"
                  onClick={() => updateData({ isMarkdownPreview: false })}
                  className="flex items-center gap-1 text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] transition-colors"
                >
                  <Eye size={10} />
                  <span>Edit</span>
                </button>
              )}
            </div>

            <span>
              {nodeData.updatedAt
                ? new Date(nodeData.updatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Draft'}
            </span>
          </div>
        </div>
        </div>
      </div>
      </div>
    </div>
    </>
  );
};
