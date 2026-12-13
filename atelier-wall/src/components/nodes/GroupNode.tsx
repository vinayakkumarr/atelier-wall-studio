import React, { useCallback } from 'react';
import { useReactFlow, NodeResizer, type NodeProps } from '@xyflow/react';
import { Layers } from 'lucide-react';
import type { GroupNodeData, CardColor } from '../../types';
import { ARCHIVE_THEMES } from '../../constants/theme';
import { CardFloatingToolbar } from './CardFloatingToolbar';
import { useIsSingleSelected } from '../../context/OverlapContext';
import { useAdaptiveTheme } from '../../context/AdaptiveThemeContext';

export const GroupNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const nodeData = data as unknown as GroupNodeData;
  const { setNodes } = useReactFlow();
  const isSingleSelected = useIsSingleSelected(id);
  const { isLight, accentHex } = useAdaptiveTheme();

  const color: CardColor = nodeData.color || 'slate';
  const themeTokens = ARCHIVE_THEMES[color] || ARCHIVE_THEMES.slate;

  const updateData = useCallback(
    (updates: Partial<GroupNodeData>) => {
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === id) {
            return {
              ...node,
              data: {
                ...node.data,
                ...updates,
              },
            };
          }
          return node;
        })
      );
    },
    [id, setNodes]
  );

  const handleDuplicate = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    const newId = `group-${Date.now()}`;
    setNodes((nds) => {
      const current = nds.find((n) => n.id === id);
      if (!current) return nds;
      return [
        ...nds,
        {
          ...current,
          id: newId,
          position: {
            x: current.position.x + 28,
            y: current.position.y + 28,
          },
          data: {
            ...current.data,
            label: `${nodeData.label || 'ZONE'} (COPY)`,
            createdAt: Date.now(),
          },
          selected: false,
        },
      ];
    });
  }, [id, nodeData.label, setNodes]);

  const handleDelete = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => nds.filter((n) => n.id !== id));
  }, [id, setNodes]);

  return (
    <>
      <CardFloatingToolbar
        isVisible={Boolean(selected && isSingleSelected)}
        color={color}
        onColorChange={(newColor) => updateData({ color: newColor })}
        pinned={false}
        onTogglePin={() => {}}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
      />
      <NodeResizer
        isVisible={selected}
        minWidth={280}
        minHeight={180}
        lineClassName="!border-blue-500/60"
        handleClassName="!w-2.5 !h-2.5 !bg-blue-500 !border !border-white !rounded-sm"
      />
      <div
        onDoubleClick={(e) => e.stopPropagation()}
        style={{
          borderColor: selected ? accentHex : `${themeTokens.accentHex}${isLight ? '99' : '70'}`,
          backgroundColor: `${themeTokens.accentHex}${isLight ? '16' : '10'}`,
        }}
        className="node-entrance-animate w-full h-full rounded-xl border border-dashed transition-all p-3 flex flex-col justify-between"
      >
        <div className="flex items-center justify-between gap-2" onMouseDown={(e) => e.stopPropagation()}>
          <div className="ui-chrome flex items-center gap-1.5 border px-2.5 py-1 rounded-md backdrop-blur-sm">
            <span className={`w-2 h-2 rounded-full ${themeTokens.dotColor}`} />
            <Layers size={11} className="text-[var(--ui-text-muted)]" />
            <input
              type="text"
              value={nodeData.label || 'ZONE'}
              onChange={(e) => updateData({ label: e.target.value })}
              aria-label="Zone name"
              className="bg-transparent font-mono font-semibold text-[11px] tracking-wider uppercase text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] outline-none w-36 rounded px-1 -mx-1 hover:bg-[var(--ui-chrome-hover)] focus:bg-[var(--ui-chrome-hover)]"
              placeholder="ZONE NAME"
            />
          </div>
        </div>

        <div className="text-[10px] text-[var(--ui-text-muted)] font-mono tracking-widest text-right uppercase pointer-events-none select-none">
          Zone
        </div>
      </div>
    </>
  );
};
