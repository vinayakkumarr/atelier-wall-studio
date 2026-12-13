import React, { useMemo } from 'react';
import { ViewportPortal, useViewport } from '@xyflow/react';
import type { DrawingStroke, StrokeBounds } from '../../types/drawing';
import {
  getCombinedStrokesBounds,
  getStrokeBounds,
  getStrokeSvgAppearance,
} from '../../utils/drawingEngine';

interface FreehandStrokeLayerProps {
  strokes: DrawingStroke[];
  selectedStrokeIds: Set<string>;
  isDrawMode: boolean;
  isLightSurface: boolean;
  strokesBehindCards?: boolean;
  liveStrokeSvgRef?: React.RefObject<SVGPathElement | null>;
  liveStrokeMeta?: {
    mode: 'fill' | 'stroke';
    color: string;
    width: number;
    opacity: number;
    isPencil: boolean;
    isHighlighter: boolean;
  } | null;
  lassoPoints: { x: number; y: number }[];
}

const StrokePathItem: React.FC<{
  stroke: DrawingStroke;
  isSelected: boolean;
  isLightSurface: boolean;
}> = React.memo(({ stroke, isSelected, isLightSurface }) => {
  const app = useMemo(() => getStrokeSvgAppearance(stroke), [stroke]);
  if (!app.d) return null;

  const highlighterBlend = isLightSurface ? 'multiply' : 'screen';

  return (
    <g
      style={
        app.isHighlighter
          ? { mixBlendMode: highlighterBlend as React.CSSProperties['mixBlendMode'] }
          : undefined
      }
    >
      {isSelected && (
        <path
          d={app.d}
          fill={app.mode === 'fill' ? 'rgba(59, 130, 246, 0.22)' : 'none'}
          stroke="#3b82f6"
          strokeOpacity={0.55}
          strokeWidth={app.mode === 'stroke' ? (app.strokeWidth || 4) + 6 : 4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {app.mode === 'stroke' ? (
        <path
          d={app.d}
          fill="none"
          stroke={stroke.color}
          strokeWidth={app.strokeWidth}
          strokeLinecap={app.lineCap || 'round'}
          strokeLinejoin="round"
          opacity={app.opacity}
        />
      ) : (
        <path
          d={app.d}
          fill={stroke.color}
          opacity={app.opacity}
          filter={app.isPencil ? 'url(#lg-pencil-grain)' : undefined}
        />
      )}
    </g>
  );
});

StrokePathItem.displayName = 'StrokePathItem';

export const FreehandStrokeLayer: React.FC<FreehandStrokeLayerProps> = ({
  strokes,
  selectedStrokeIds,
  isDrawMode,
  isLightSurface,
  strokesBehindCards = false,
  liveStrokeSvgRef,
  liveStrokeMeta,
  lassoPoints,
}) => {
  const { x, y, zoom } = useViewport();
  const safeZoom = Math.max(0.15, zoom);
  const invZoom = 1 / safeZoom;

  const visibleStrokes = useMemo(() => {
    // Only engage viewport culling once board grows beyond small sketch size
    if (strokes.length < 40) return strokes;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const pad = 480;
    const minX = (-x - pad) / safeZoom;
    const maxX = (-x + vw + pad) / safeZoom;
    const minY = (-y - pad) / safeZoom;
    const maxY = (-y + vh + pad) / safeZoom;

    return strokes.filter((s) => {
      if (selectedStrokeIds.has(s.id)) return true;
      const b = getStrokeBounds(s);
      return b.maxX >= minX && b.minX <= maxX && b.maxY >= minY && b.minY <= maxY;
    });
  }, [strokes, selectedStrokeIds, x, y, safeZoom]);

  const selectedBounds: StrokeBounds | null = useMemo(() => {
    if (!isDrawMode || selectedStrokeIds.size === 0) return null;
    const selected = strokes.filter((s) => selectedStrokeIds.has(s.id));
    return getCombinedStrokesBounds(selected);
  }, [strokes, selectedStrokeIds, isDrawMode]);

  const lassoD = useMemo(() => {
    if (lassoPoints.length < 2) return '';
    return (
      lassoPoints
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ') + ' Z'
    );
  }, [lassoPoints]);

  const handleSize = 10 * invZoom;
  const strokeUnit = 1.5 * invZoom;

  return (
    <ViewportPortal>
      <svg
        aria-label="Freehand Drawings Layer"
        className="overflow-visible"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1,
          height: 1,
          zIndex: strokesBehindCards ? -1 : isDrawMode ? 2500 : 1500,
          pointerEvents: 'none',
        }}
      >
        <defs>
          {/* Subtle organic graphite paper grain for Pencil tool */}
          <filter id="lg-pencil-grain" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.95"
              numOctaves="2"
              seed="3"
              result="grain"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="grain"
              scale="1.4"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>

        {/* Render Highlighter strokes cleanly behind Ink/Marker strokes */}
        <g data-layer="highlighters">
          {visibleStrokes
            .filter((s) => s.tool === 'highlighter')
            .map((stroke) => (
              <StrokePathItem
                key={stroke.id}
                stroke={stroke}
                isSelected={isDrawMode && selectedStrokeIds.has(stroke.id)}
                isLightSurface={isLightSurface}
              />
            ))}
        </g>

        {/* Render Pen, Pencil, Marker strokes */}
        <g data-layer="inks">
          {visibleStrokes
            .filter((s) => s.tool !== 'highlighter')
            .map((stroke) => (
              <StrokePathItem
                key={stroke.id}
                stroke={stroke}
                isSelected={isDrawMode && selectedStrokeIds.has(stroke.id)}
                isLightSurface={isLightSurface}
              />
            ))}
        </g>

        {/* Live Active In-Progress Stroke (updated via DOM ref in RAF for zero-lag 120Hz writing) */}
        <path
          ref={liveStrokeSvgRef}
          d=""
          fill={liveStrokeMeta?.mode === 'fill' ? liveStrokeMeta.color : 'none'}
          stroke={liveStrokeMeta?.mode === 'stroke' ? liveStrokeMeta.color : 'none'}
          strokeWidth={liveStrokeMeta?.mode === 'stroke' ? liveStrokeMeta.width : undefined}
          strokeLinecap={liveStrokeMeta?.isHighlighter ? 'square' : 'round'}
          strokeLinejoin="round"
          opacity={liveStrokeMeta?.opacity ?? 1}
          filter={liveStrokeMeta?.isPencil ? 'url(#lg-pencil-grain)' : undefined}
          style={
            liveStrokeMeta?.isHighlighter
              ? {
                  mixBlendMode: (isLightSurface
                    ? 'multiply'
                    : 'screen') as React.CSSProperties['mixBlendMode'],
                }
              : undefined
          }
        />

        {/* Freeform Selection Lasso */}
        {lassoD && (
          <path
            d={lassoD}
            fill="rgba(59, 130, 246, 0.08)"
            stroke="#3b82f6"
            strokeWidth={strokeUnit}
            strokeDasharray={`${5 * invZoom} ${4 * invZoom}`}
          />
        )}

        {/* Selected Strokes Bounding Box + Move / Corner Resize Handles (hit-tested cleanly by DrawingOverlay) */}
        {selectedBounds && isDrawMode && (
          <g className="pointer-events-none">
            <rect
              x={selectedBounds.minX}
              y={selectedBounds.minY}
              width={selectedBounds.width}
              height={selectedBounds.height}
              fill="rgba(59, 130, 246, 0.03)"
              stroke="#3b82f6"
              strokeWidth={strokeUnit}
              strokeDasharray={`${5 * invZoom} ${3 * invZoom}`}
            />

            {(
              [
                { id: 'nw', x: selectedBounds.minX, y: selectedBounds.minY },
                { id: 'ne', x: selectedBounds.maxX, y: selectedBounds.minY },
                { id: 'sw', x: selectedBounds.minX, y: selectedBounds.maxY },
                { id: 'se', x: selectedBounds.maxX, y: selectedBounds.maxY },
              ] as const
            ).map((handle) => (
              <rect
                key={handle.id}
                x={handle.x - handleSize / 2}
                y={handle.y - handleSize / 2}
                width={handleSize}
                height={handleSize}
                rx={2 * invZoom}
                fill="#ffffff"
                stroke="#3b82f6"
                strokeWidth={strokeUnit}
              />
            ))}
          </g>
        )}
      </svg>
    </ViewportPortal>
  );
};
