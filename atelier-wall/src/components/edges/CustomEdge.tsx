import React, { useState } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  useReactFlow,
  type EdgeProps,
} from '@xyflow/react';
import { Trash2, SlidersHorizontal, Check, CornerDownRight, Activity, Spline, Tag } from 'lucide-react';
import { useGlassSurface } from '../../context/LiquidGlassContext';
import { useAdaptiveTheme } from '../../context/AdaptiveThemeContext';

const ARCHIVAL_EDGE_COLORS = [
  { id: 'slate', hex: '#71717a', label: 'Slate' },
  { id: 'blue', hex: '#3b82f6', label: 'Cobalt' },
  { id: 'emerald', hex: '#10b981', label: 'Emerald' },
  { id: 'amber', hex: '#f59e0b', label: 'Amber' },
  { id: 'orange', hex: '#f97316', label: 'Orange' },
  { id: 'red', hex: '#ef4444', label: 'Red' },
  { id: 'pink', hex: '#ec4899', label: 'Pink' },
  { id: 'rose', hex: '#f43f5e', label: 'Rose' },
  { id: 'purple', hex: '#a855f7', label: 'Purple' },
];

export const CustomEdge: React.FC<EdgeProps> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
  label,
  data,
}) => {
  const { setEdges } = useReactFlow();
  const { style: glassStyle } = useGlassSurface('floatingToolbar', 'elevated');
  const [isHovered, setIsHovered] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const { isLight, accentHex } = useAdaptiveTheme();

  const edgeLabel =
    ((data?.label as string) ?? (typeof label === 'string' ? label : '') ?? '').trim();
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [draftLabel, setDraftLabel] = useState(edgeLabel);

  const routing = (data?.routing as 'bezier' | 'smoothstep' | 'straight') || 'bezier';
  const patternType = (data?.patternType as 'solid' | 'dashed' | 'dotted') || (style.strokeDasharray === '4 4' ? 'dashed' : 'solid');
  const activeColorHex = (style.stroke as string) || (data?.colorHex as string) || '#71717a';

  if (
    !Number.isFinite(sourceX) ||
    !Number.isFinite(sourceY) ||
    !Number.isFinite(targetX) ||
    !Number.isFinite(targetY)
  ) {
    return null;
  }

  // Compute Path based on routing preference
  let edgePath = '';
  let labelX = 0;
  let labelY = 0;

  if (routing === 'smoothstep') {
    [edgePath, labelX, labelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 12,
    });
  } else if (routing === 'straight') {
    [edgePath, labelX, labelY] = getStraightPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
    });
  } else {
    [edgePath, labelX, labelY] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    });
  }

  const handleDelete = (evt: React.MouseEvent) => {
    evt.stopPropagation();
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setEdges((eds) => eds.filter((edge) => edge.id !== id));
  };

  const updateEdgeStyle = (updates: {
    color?: string;
    dash?: string;
    routing?: 'bezier' | 'smoothstep' | 'straight';
    pattern?: 'solid' | 'dashed' | 'dotted';
  }) => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setEdges((eds) =>
      eds.map((e) => {
        if (e.id === id) {
          const nextStroke = updates.color || e.style?.stroke || activeColorHex;
          const nextDash = updates.dash !== undefined ? updates.dash : e.style?.strokeDasharray;
          const nextRouting = updates.routing || (e.data?.routing as any) || routing;
          const nextPattern = updates.pattern || (e.data?.patternType as any) || patternType;

          return {
            ...e,
            data: {
              ...(e.data || {}),
              routing: nextRouting,
              patternType: nextPattern,
              colorHex: nextStroke,
            },
            style: {
              ...(e.style || {}),
              stroke: nextStroke,
              strokeDasharray: nextDash,
            },
            markerEnd:
              typeof e.markerEnd === 'object'
                ? { ...e.markerEnd, color: nextStroke }
                : e.markerEnd,
          };
        }
        return e;
      })
    );
  };

  const startEditingLabel = (evt?: React.MouseEvent) => {
    evt?.stopPropagation();
    setDraftLabel(edgeLabel);
    setShowOptions(false);
    setIsEditingLabel(true);
  };

  const commitEdgeLabel = (rawValue: string) => {
    const trimmed = rawValue.trim();
    setIsEditingLabel(false);
    if (trimmed === edgeLabel) return;
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setEdges((eds) =>
      eds.map((e) =>
        e.id === id
          ? {
              ...e,
              label: trimmed || undefined,
              data: {
                ...(e.data || {}),
                label: trimmed,
              },
            }
          : e
      )
    );
  };

  const isVisibleWidget = isHovered || selected || showOptions || isEditingLabel;

  return (
    <>
      {/* Invisible thick path for comfortable hover and click hit target */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={26}
        className="cursor-pointer pointer-events-auto"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onDoubleClick={startEditingLabel}
        onClick={(evt) => {
          evt.stopPropagation();
          setEdges((eds) =>
            eds.map((e) => ({
              ...e,
              selected: e.id === id,
            }))
          );
        }}
      />

      {/* Visible Vector Line */}
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          strokeWidth: selected ? 2.5 : isHovered ? 2 : 1.5,
          stroke: selected ? (isLight ? accentHex : '#ffffff') : activeColorHex,
          strokeDasharray:
            patternType === 'dashed'
              ? '6 4'
              : patternType === 'dotted'
              ? '2 3'
              : undefined,
          transition: 'stroke 0.15s, stroke-width 0.15s',
          filter: selected ? 'drop-shadow(0 0 4px var(--edge-selected-glow))' : undefined,
        }}
        interactionWidth={26}
      />

      {/* Floating Edge Controls & Editable Label */}
      <EdgeLabelRenderer>
        <div
          style={{
            ...glassStyle,
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${Math.round(labelX)}px, ${Math.round(labelY)}px)`,
            pointerEvents: isVisibleWidget || Boolean(edgeLabel) ? 'all' : 'none',
            zIndex: isEditingLabel || showOptions ? 50 : 40,
          }}
          className="nodrag nopan select-none flex flex-col items-center gap-1.5"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Inline Label Editor */}
          {isEditingLabel ? (
            <div
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              className="ui-elevated flex items-center gap-1 px-2 py-1 rounded-full border border-[var(--ui-accent)] ring-2 ring-[var(--ui-accent-soft)] backdrop-blur-xl"
            >
              <input
                type="text"
                autoFocus
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') {
                    commitEdgeLabel(draftLabel);
                  } else if (e.key === 'Escape') {
                    setDraftLabel(edgeLabel);
                    setIsEditingLabel(false);
                  }
                }}
                onBlur={() => commitEdgeLabel(draftLabel)}
                placeholder="blocks, next..."
                maxLength={32}
                className="w-28 bg-transparent text-[11px] font-mono text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-placeholder)] outline-none text-center"
              />
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  commitEdgeLabel(draftLabel);
                }}
                className="w-5 h-5 rounded-full bg-[var(--ui-accent)] hover:bg-[var(--ui-accent-hover)] text-[var(--ui-accent-solid-text)] flex items-center justify-center transition-colors shrink-0"
                title="Save Label"
                aria-label="Save Connector Label"
              >
                <Check size={10} strokeWidth={2.5} />
              </button>
            </div>
          ) : (
            edgeLabel && (
              <button
                type="button"
                onClick={startEditingLabel}
                title="Click to edit connector label"
                className={`ui-chrome px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border transition-all backdrop-blur-md hover:border-[var(--ui-accent)] ${
                  selected ? 'border-[var(--ui-accent)] text-[var(--ui-text-primary)]' : 'text-[var(--ui-text-secondary)]'
                }`}
              >
                {edgeLabel}
              </button>
            )
          )}

          {/* Main Action Pill — High-Contrast Adaptive Controls */}
          {!isEditingLabel && (
            <div
              className={`ui-elevated flex items-center gap-1 p-1 rounded-full border backdrop-blur-xl transition-opacity duration-150 ${
                selected
                  ? 'border-[var(--ui-accent)] ring-2 ring-[var(--ui-accent-soft)] opacity-100'
                  : isVisibleWidget
                  ? 'border-[var(--ui-chrome-border-strong)] opacity-100'
                  : 'opacity-0 pointer-events-none'
              }`}
            >
              {/* Edit Label Button */}
              <button
                type="button"
                onClick={startEditingLabel}
                className={`btn-tactile w-7 h-7 rounded-full flex items-center justify-center border transition-colors ${
                  edgeLabel
                    ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] border-[var(--ui-accent-border)] hover:bg-[var(--ui-accent-soft-hover)]'
                    : 'bg-[var(--ui-badge-bg)] text-[var(--ui-text-secondary)] border-[var(--ui-badge-border)] hover:bg-[var(--ui-chrome-hover)] hover:text-[var(--ui-text-primary)]'
                }`}
                title={edgeLabel ? 'Edit Connection Label' : 'Add Connection Label'}
                aria-label="Edit Connection Label"
              >
                <Tag size={12} strokeWidth={2} />
              </button>

              {/* Quick Delete Button */}
              <button
                type="button"
                onClick={handleDelete}
                className="btn-tactile w-7 h-7 rounded-full flex items-center justify-center bg-[var(--ui-badge-bg)] text-[var(--ui-text-secondary)] border border-[var(--ui-badge-border)] hover:text-white hover:bg-rose-600 hover:border-rose-500 transition-colors"
                title="Delete Connection (Delete / Backspace)"
                aria-label="Delete Connection"
              >
                <Trash2 size={13} strokeWidth={2} />
              </button>

              <div className="w-[1px] h-3.5 bg-[var(--ui-divider)]" />

              {/* Options Toggle Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowOptions(!showOptions);
                }}
                className={`btn-tactile w-7 h-7 rounded-full flex items-center justify-center border transition-colors ${
                  showOptions
                    ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] border-[var(--ui-accent-border)] ring-1 ring-[var(--ui-accent-border)]'
                    : 'bg-[var(--ui-badge-bg)] text-[var(--ui-text-secondary)] border-[var(--ui-badge-border)] hover:bg-[var(--ui-chrome-hover)] hover:text-[var(--ui-text-primary)]'
                }`}
                title="Connection Options (Color, Style, Path)"
                aria-label="Connection Options"
              >
                <SlidersHorizontal size={13} strokeWidth={2} />
              </button>
            </div>
          )}

          {/* Options Popover */}
          {showOptions && (
            <div
              className="popover-animate-center ui-elevated absolute top-10 left-1/2 -translate-x-1/2 z-50 p-3 rounded-xl border backdrop-blur-xl flex flex-col gap-2.5 min-w-[252px] max-w-[calc(100vw-24px)] font-mono text-[10px]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between text-[var(--ui-text-primary)] pb-1.5 border-b border-[var(--ui-divider)]">
                <span className="font-semibold uppercase tracking-wider text-[10px]">
                  Connection Options
                </span>
                <button
                  type="button"
                  onClick={() => setShowOptions(false)}
                  aria-label="Close connection options"
                  className="w-5 h-5 rounded flex items-center justify-center text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Color Swatches */}
              <div>
                <span className="text-[10px] text-[var(--ui-text-muted)] block mb-1.5">Color</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ARCHIVAL_EDGE_COLORS.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => updateEdgeStyle({ color: col.hex })}
                      title={col.label}
                      className={`w-4.5 h-4.5 rounded-full flex items-center justify-center transition-transform hover:scale-125 ${
                        activeColorHex === col.hex
                          ? 'ring-2 ring-[var(--ui-text-primary)] ring-offset-1 ring-offset-transparent'
                          : 'ring-1 ring-black/15'
                      }`}
                      style={{ backgroundColor: col.hex }}
                    >
                      {activeColorHex === col.hex && <Check size={9} className="text-white" strokeWidth={2.5} />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Pattern (Solid / Dashed / Dotted) */}
              <div>
                <span className="text-[10px] text-[var(--ui-text-muted)] block mb-1">Pattern</span>
                <div className="grid grid-cols-3 gap-1 bg-[var(--ui-input-bg)] p-0.5 rounded-lg border border-[var(--ui-input-border)]">
                  {[
                    { id: 'solid', label: 'Solid', dash: undefined },
                    { id: 'dashed', label: 'Dashed', dash: '6 4' },
                    { id: 'dotted', label: 'Dotted', dash: '2 3' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        updateEdgeStyle({
                          pattern: p.id as any,
                          dash: p.dash,
                        })
                      }
                      className={`py-1 px-1.5 rounded-md text-center transition-colors ${
                        patternType === p.id
                          ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-semibold shadow-sm'
                          : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Routing Path Type (Curved / Orthogonal / Straight) */}
              <div>
                <span className="text-[10px] text-[var(--ui-text-muted)] block mb-1">Routing Geometry</span>
                <div className="grid grid-cols-3 gap-1 bg-[var(--ui-input-bg)] p-0.5 rounded-lg border border-[var(--ui-input-border)]">
                  {[
                    { id: 'bezier', label: 'Curved', icon: <Spline size={11} /> },
                    { id: 'smoothstep', label: 'Right-Angle', icon: <CornerDownRight size={11} /> },
                    { id: 'straight', label: 'Straight', icon: <Activity size={11} /> },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => updateEdgeStyle({ routing: r.id as any })}
                      className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-md whitespace-nowrap transition-colors ${
                        routing === r.id
                          ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-semibold shadow-sm'
                          : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
                      }`}
                      title={r.label}
                    >
                      {r.icon}
                      <span className="text-[9px]">{r.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Danger: Disconnect Button */}
              <button
                type="button"
                onClick={handleDelete}
                className="w-full mt-0.5 py-1.5 rounded-lg bg-[var(--ui-danger-bg)] hover:bg-rose-600 border border-[var(--ui-danger-border)] text-[var(--ui-danger-text)] hover:text-white flex items-center justify-center gap-1.5 transition-colors font-medium"
              >
                <Trash2 size={11} />
                <span>Delete Connection</span>
              </button>
            </div>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};
