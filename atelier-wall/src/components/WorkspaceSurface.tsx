import React from 'react';
import { useViewport } from '@xyflow/react';
import type { BackgroundPreset, CustomBackgroundConfig } from '../types';
import { PrecisionRulers } from './PrecisionRulers';

interface WorkspaceSurfaceProps {
  preset: BackgroundPreset | null;
  custom?: CustomBackgroundConfig | null;
  contrast?: number;
  showRulers?: boolean;
  customIsDark?: boolean;
}

export const WorkspaceSurface: React.FC<WorkspaceSurfaceProps> = ({
  preset,
  custom,
  contrast = 1.0,
  showRulers = true,
  customIsDark = true,
}) => {
  const { x, y, zoom } = useViewport();

  // If custom background image is active
  if (custom && custom.imageData) {
    const gridStroke = customIsDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.20)';
    const gridDotFill = customIsDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.25)';

    return (
      <div
        className="absolute inset-0 pointer-events-none select-none overflow-hidden"
        style={{ zIndex: 0 }}
      >
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{
            backgroundImage: `url(${custom.imageData})`,
            backgroundSize: custom.displayMode === 'repeat' ? 'auto' : custom.displayMode,
            backgroundRepeat: custom.displayMode === 'repeat' ? 'repeat' : 'no-repeat',
            backgroundPosition: 'center',
            opacity: custom.opacity,
          }}
        />
        {/* Optional custom overlay grid */}
        {custom.overlayGrid !== 'none' && (
          <svg className="absolute inset-0 w-full h-full">
            <defs>
              {custom.overlayGrid === 'dots' && (
                <pattern
                  id="custom-overlay-dots"
                  width={28}
                  height={28}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`translate(${x}, ${y}) scale(${zoom})`}
                >
                  <circle cx={14} cy={14} r={1.2} fill={gridDotFill} />
                </pattern>
              )}
              {custom.overlayGrid === 'lines' && (
                <pattern
                  id="custom-overlay-lines"
                  width={32}
                  height={32}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`translate(${x}, ${y}) scale(${zoom})`}
                >
                  <path d="M 32 0 L 0 0 0 32" fill="none" stroke={gridStroke} strokeWidth={0.8} />
                </pattern>
              )}
              {custom.overlayGrid === 'cross' && (
                <pattern
                  id="custom-overlay-cross"
                  width={36}
                  height={36}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`translate(${x}, ${y}) scale(${zoom})`}
                >
                  <path d="M 18 14 L 18 22 M 14 18 L 22 18" fill="none" stroke={gridStroke} strokeWidth={0.8} />
                </pattern>
              )}
            </defs>
            <rect
              width="100%"
              height="100%"
              fill={`url(#custom-overlay-${custom.overlayGrid})`}
            />
          </svg>
        )}
        <PrecisionRulers
          preset={preset}
          show={showRulers}
          isDark={customIsDark}
        />
      </div>
    );
  }

  // If plain surface preset: Render clean canvas with preset's exact background color + Precision Rulers
  if (!preset || preset.styleType === 'plain') {
    return (
      <div
        className="absolute inset-0 pointer-events-none select-none transition-colors duration-300"
        style={{
          zIndex: 0,
          backgroundColor: preset?.bgColor || '#09090b',
        }}
      >
        <PrecisionRulers
          preset={preset}
          show={showRulers}
          isDark={preset ? preset.isDark : true}
          numberColor={preset?.numberColor}
          tickColor={preset?.tickColor}
        />
      </div>
    );
  }

  const minorGap = preset.gridGap || 24;
  const majorGap = preset.majorGap || 120;
  const minorStroke = preset.gridColor || 'rgba(255,255,255,0.08)';
  const majorStroke = preset.majorGridColor || 'rgba(255,255,255,0.18)';
  const minorWidth = preset.lineWidth || 0.8;
  const majorWidth = preset.majorLineWidth || 1.25;

  return (
    <>
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-hidden transition-opacity duration-200"
        style={{ zIndex: 0, opacity: contrast }}
      >
      <defs>
        {/* 1. DUAL-FREQUENCY CUTTING MAT & DRAFTING GRID PATTERN */}
        <pattern
          id={`grid-dual-${preset.id}`}
          width={majorGap}
          height={majorGap}
          patternUnits="userSpaceOnUse"
          patternTransform={`translate(${x}, ${y}) scale(${zoom})`}
        >
          {/* Minor subdivision grid lines */}
          {Array.from({ length: Math.round(majorGap / minorGap) - 1 }).map((_, i) => {
            const pos = (i + 1) * minorGap;
            return (
              <g key={`sub-${i}`}>
                <line
                  x1={pos}
                  y1={0}
                  x2={pos}
                  y2={majorGap}
                  stroke={minorStroke}
                  strokeWidth={minorWidth}
                />
                <line
                  x1={0}
                  y1={pos}
                  x2={majorGap}
                  y2={pos}
                  stroke={minorStroke}
                  strokeWidth={minorWidth}
                />
              </g>
            );
          })}
          {/* Major primary border lines */}
          <line x1={0} y1={0} x2={majorGap} y2={0} stroke={majorStroke} strokeWidth={majorWidth} />
          <line x1={0} y1={0} x2={0} y2={majorGap} stroke={majorStroke} strokeWidth={majorWidth} />
        </pattern>

        {/* 2. TECHNICAL MATRIX / CROSSHAIR PATTERN */}
        {preset.styleType === 'technical-matrix' && (
          <pattern
            id={`grid-cross-${preset.id}`}
            width={minorGap}
            height={minorGap}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${x}, ${y}) scale(${zoom})`}
          >
            <path
              d={`M ${minorGap / 2} ${minorGap / 2 - 3} L ${minorGap / 2} ${minorGap / 2 + 3} M ${minorGap / 2 - 3} ${minorGap / 2} L ${minorGap / 2 + 3} ${minorGap / 2}`}
              stroke={minorStroke}
              strokeWidth={0.9}
            />
          </pattern>
        )}

        {/* 3. OPTICAL DOT MATRIX PATTERN */}
        {preset.styleType === 'dot-matrix' && (
          <pattern
            id={`grid-dots-${preset.id}`}
            width={minorGap}
            height={minorGap}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${x}, ${y}) scale(${zoom})`}
          >
            <circle
              cx={minorGap / 2}
              cy={minorGap / 2}
              r={preset.dotSize || 1.4}
              fill={minorStroke}
            />
          </pattern>
        )}
      </defs>

      {/* Base substrate color fill */}
      <rect width="100%" height="100%" fill={preset.bgColor} />

      {/* RENDER THE REPEATING PATTERN FILL ACROSS INFINITE CANVAS */}
      {preset.styleType === 'technical-matrix' ? (
        <rect width="100%" height="100%" fill={`url(#grid-cross-${preset.id})`} />
      ) : preset.styleType === 'dot-matrix' ? (
        <rect width="100%" height="100%" fill={`url(#grid-dots-${preset.id})`} />
      ) : (
        <rect width="100%" height="100%" fill={`url(#grid-dual-${preset.id})`} />
      )}
    </svg>
    <PrecisionRulers
      preset={preset}
      show={showRulers}
      isDark={preset ? preset.isDark : true}
      numberColor={preset?.numberColor}
      tickColor={preset?.tickColor || preset?.majorGridColor}
    />
    </>
  );
};
