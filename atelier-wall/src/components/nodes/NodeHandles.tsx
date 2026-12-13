import React from 'react';
import { Handle, Position } from '@xyflow/react';

interface NodeHandlesProps {
  colorHex?: string;
}

export const NodeHandles: React.FC<NodeHandlesProps> = ({ colorHex = '#71717a' }) => {
  const handleStyle: React.CSSProperties = {
    width: 9,
    height: 9,
    backgroundColor: 'var(--card-bg, #18181b)',
    borderColor: colorHex,
    borderWidth: 1.5,
    borderRadius: 2,
    transition: 'transform 0.15s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.15s ease, border-color 0.15s ease',
    zIndex: 30,
  };

  return (
    <>
      {/* Top Handle */}
      <Handle
        type="source"
        position={Position.Top}
        id="top"
        isConnectable={true}
        style={handleStyle}
        className="nodrag !top-[-4.5px] opacity-0 group-hover:opacity-90 hover:!scale-150 hover:!bg-[var(--ui-accent)] hover:!border-[var(--ui-text-primary)] hover:!ring-4 hover:!ring-[var(--ui-accent-soft)] shadow-sm cursor-crosshair"
      />

      {/* Right Handle */}
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        isConnectable={true}
        style={handleStyle}
        className="nodrag !right-[-4.5px] opacity-0 group-hover:opacity-90 hover:!scale-150 hover:!bg-[var(--ui-accent)] hover:!border-[var(--ui-text-primary)] hover:!ring-4 hover:!ring-[var(--ui-accent-soft)] shadow-sm cursor-crosshair"
      />

      {/* Bottom Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        isConnectable={true}
        style={handleStyle}
        className="nodrag !bottom-[-4.5px] opacity-0 group-hover:opacity-90 hover:!scale-150 hover:!bg-[var(--ui-accent)] hover:!border-[var(--ui-text-primary)] hover:!ring-4 hover:!ring-[var(--ui-accent-soft)] shadow-sm cursor-crosshair"
      />

      {/* Left Handle */}
      <Handle
        type="source"
        position={Position.Left}
        id="left"
        isConnectable={true}
        style={handleStyle}
        className="nodrag !left-[-4.5px] opacity-0 group-hover:opacity-90 hover:!scale-150 hover:!bg-[var(--ui-accent)] hover:!border-[var(--ui-text-primary)] hover:!ring-4 hover:!ring-[var(--ui-accent-soft)] shadow-sm cursor-crosshair"
      />
    </>
  );
};
