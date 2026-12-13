import React, { useState, useCallback, useRef } from 'react';
import { useReactFlow, NodeResizer, type NodeProps } from '@xyflow/react';
import { CheckSquare, Plus, X, CheckCheck, Trash } from 'lucide-react';
import type { ChecklistNodeData, ChecklistItem, CardColor, CardSizePreset } from '../../types';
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

export const ChecklistNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const nodeData = data as unknown as ChecklistNodeData;
  const { setNodes, setEdges } = useReactFlow();

  const [newItemText, setNewItemText] = useState('');
  const { style: glassStyle } = useGlassSurface('cards', 'card');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [showTagInput, setShowTagInput] = useState(false);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const color = nodeData.color || 'emerald';
  const pinned = !!nodeData.pinned;
  const collapsed = !!nodeData.collapsed;
  const tags = nodeData.tags || [];
  const sizePreset = nodeData.sizePreset || 'M';
  const isOverlapping = useIsNodeOverlapping(id);
  const isSingleSelected = useIsSingleSelected(id);

  const themeTokens = ARCHIVE_THEMES[color] || ARCHIVE_THEMES.emerald;
  const items = nodeData.items || [];

  const completedCount = items.filter((item) => item.done).length;
  const totalCount = items.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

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
    (updates: Partial<ChecklistNodeData>) => {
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

  const toggleItem = (itemId: string) => {
    const nextItems = items.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    updateData({ items: nextItems });
  };

  const addItem = () => {
    if (!newItemText.trim()) return;
    const newItem: ChecklistItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      text: newItemText.trim(),
      done: false,
    };
    updateData({ items: [...items, newItem] });
    setNewItemText('');
  };

  const removeItem = (itemId: string) => {
    updateData({ items: items.filter((item) => item.id !== itemId) });
  };

  const saveEdit = (itemId: string) => {
    if (!editText.trim()) {
      removeItem(itemId);
    } else {
      updateData({
        items: items.map((item) =>
          item.id === itemId ? { ...item, text: editText.trim() } : item
        ),
      });
    }
    setEditingItemId(null);
  };

  const checkAll = () => {
    const allDone = completedCount === totalCount;
    updateData({ items: items.map((i) => ({ ...i, done: !allDone })) });
  };

  const clearCompleted = () => {
    updateData({ items: items.filter((i) => !i.done) });
  };

  const handleDelete = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  }, [id, setNodes, setEdges]);

  const handleDuplicate = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    const newId = `checklist-${Date.now()}`;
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
            title: `${nodeData.title || 'Checklist'} (Copy)`,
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

  const displayedItems = items.filter((item) => {
    if (filter === 'active') return !item.done;
    if (filter === 'completed') return item.done;
    return true;
  });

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
        minHeight={140}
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
          placeholder="Tasks Title"
          icon={<CheckSquare size={13} />}
          onSeparateOverlap={handleSeparateOverlap}
          isOverlapping={isOverlapping}
        />

      {/* Progress Line */}
      <div className="px-3.5 pt-2 pb-1.5 flex items-center justify-between text-[11px] font-mono text-[var(--ui-text-muted)]">
        <span>
          {completedCount}/{totalCount} Done ({progressPercent}%)
        </span>
        <div className="flex items-center gap-1.5" onMouseDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={checkAll}
            title={completedCount === totalCount ? 'Uncheck All' : 'Check All'}
            className="btn-tactile p-0.5 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <CheckCheck size={12} />
          </button>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={clearCompleted}
              title="Clear Completed"
              className="btn-tactile p-0.5 rounded text-[var(--ui-text-muted)] hover:text-[var(--ui-danger-text)] transition-colors"
            >
              <Trash size={11} />
            </button>
          )}
        </div>
      </div>

      {/* Thin precision meter */}
      <div className="w-full bg-[var(--ui-badge-bg)] h-[2px] overflow-hidden">
        <div
          className="h-full transition-all duration-300 ease-[var(--ease-expo-out)]"
          style={{
            width: `${progressPercent}%`,
            backgroundColor: themeTokens.accentHex,
          }}
        />
      </div>

      <div
        className={`collapse-accordion ${collapsed ? '' : 'flex-1 min-h-0'}`}
        data-collapsed={collapsed}
        aria-hidden={collapsed}
      >
        <div className="collapse-accordion-inner flex-1">
          {/* Filter Tabs */}
          <div
            className="px-3.5 pt-2 pb-1 flex items-center gap-1 text-[10px] font-mono"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {(['all', 'active', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`btn-pill-tactile px-2 py-0.5 rounded uppercase tracking-wider transition-all ${
                  filter === tab
                    ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-semibold shadow-sm'
                    : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Item List */}
          <div className="px-3.5 pb-2.5 flex-1 min-h-[90px] overflow-y-auto space-y-1">
            {displayedItems.length > 0 ? (
              displayedItems.map((item) => (
                <div
                  key={item.id}
                  onDoubleClick={(e) => e.stopPropagation()}
                  className="flex items-center justify-between gap-2 group/item p-1.5 rounded hover:bg-[var(--ui-chrome-hover)] transition-colors"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {editingItemId === item.id ? (
                    <input
                      type="text"
                      autoFocus
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onBlur={() => saveEdit(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(item.id);
                        if (e.key === 'Escape') setEditingItemId(null);
                      }}
                      className="flex-1 bg-[var(--ui-input-bg)] px-1.5 py-0.5 rounded text-[13px] text-[var(--ui-text-primary)] outline-none border border-[var(--ui-input-border)]"
                    />
                  ) : (
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleItem(item.id)}
                        style={{ accentColor: themeTokens.accentHex }}
                        className={`w-4 h-4 rounded cursor-pointer transition-transform active:scale-90 ${
                          item.done ? 'check-pop' : ''
                        }`}
                      />
                      <span
                        onClick={() => {
                          if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
                          clickTimerRef.current = setTimeout(() => {
                            toggleItem(item.id);
                          }, 200);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          if (clickTimerRef.current) {
                            clearTimeout(clickTimerRef.current);
                            clickTimerRef.current = null;
                          }
                          setEditingItemId(item.id);
                          setEditText(item.text);
                        }}
                        title="Double click to edit"
                        className={`text-[13px] leading-snug truncate transition-all duration-200 select-none cursor-pointer flex-1 ${
                          item.done
                            ? 'line-through text-[var(--ui-text-muted)]'
                            : 'text-[var(--ui-text-primary)]'
                        }`}
                      >
                        {item.text}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove task"
                    className="opacity-70 sm:opacity-0 group-hover/item:opacity-100 p-0.5 text-[var(--ui-text-muted)] hover:text-[var(--ui-danger-text)] transition-all btn-tactile"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-[10px] font-mono text-[var(--ui-text-muted)] py-2.5 text-center uppercase tracking-wider">
                No {filter !== 'all' ? filter : ''} tasks
              </p>
            )}
          </div>

          {/* Add New Item Input */}
          <div
            className="p-3 border-t border-[var(--ui-divider)] mt-auto flex items-center gap-1.5"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addItem();
                }
              }}
              placeholder="Add task item..."
              className="flex-1 bg-[var(--ui-input-bg)] border border-[var(--ui-input-border)] rounded px-2.5 py-1 text-[13px] text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] outline-none focus:border-[var(--ui-accent)] transition-colors"
            />
            <button
              type="button"
              onClick={addItem}
              className="btn-tactile p-1.5 rounded bg-[var(--ui-badge-bg)] hover:bg-[var(--ui-chrome-hover)] border border-[var(--ui-badge-border)] text-[var(--ui-text-primary)] transition-colors"
              title="Add task"
            >
              <Plus size={13} />
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
    </>
  );
};
