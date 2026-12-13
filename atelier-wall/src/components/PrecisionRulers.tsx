import React, { useMemo, useState, useEffect } from 'react';
import { useViewport } from '@xyflow/react';
import type { BackgroundPreset } from '../types';
import { hexToRgba } from '../utils/adaptiveTheme';

interface PrecisionRulersProps {
  preset?: BackgroundPreset | null;
  show?: boolean;
  isDark?: boolean;
  numberColor?: string;
  tickColor?: string;
}

const CANDIDATE_STEPS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
const RULER_THICKNESS = 18;

export const PrecisionRulers: React.FC<PrecisionRulersProps> = ({
  preset,
  show = true,
  isDark = true,
  numberColor,
  tickColor,
}) => {
  const { x, y, zoom } = useViewport();
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!show) return;

    let frameId: number;
    const handleMouseMove = (e: MouseEvent) => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        setMousePos({ x: e.clientX, y: e.clientY });
      });
    };

    const handleMouseLeave = () => {
      setMousePos(null);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [show]);

  // Keep major ruler labels spaced at least 85px apart on screen
  const { majorStep, subdivisions } = useMemo(() => {
    let chosenMajor = 100;
    for (const step of CANDIDATE_STEPS) {
      if (step * zoom >= 85) {
        chosenMajor = step;
        break;
      }
    }

    const screenMajor = chosenMajor * zoom;
    // Subdivisions: only show 5 ticks if there is luxurious space (>140px); otherwise only 1 midpoint tick
    let subs = 2; // Midpoint only
    if (screenMajor >= 150) {
      subs = 5;
    } else if (screenMajor < 75) {
      subs = 1; // Major only (zero minor ticks to prevent clutter)
    }

    return { majorStep: chosenMajor, subdivisions: subs };
  }, [zoom]);

  const isDarkTheme = preset ? preset.isDark : isDark;

  const rulerBg = useMemo(() => {
    if (preset?.bgColor) {
      return hexToRgba(preset.bgColor, isDarkTheme ? 0.8 : 0.9);
    }
    return isDarkTheme ? 'rgba(16, 16, 20, 0.82)' : 'rgba(255, 255, 255, 0.92)';
  }, [preset, isDarkTheme]);

  const rulerBorder = useMemo(() => {
    if (preset?.borderColor) {
      return hexToRgba(preset.borderColor, isDarkTheme ? 0.28 : 0.4);
    }
    if (preset?.majorGridColor) {
      return hexToRgba(preset.majorGridColor, isDarkTheme ? 0.25 : 0.35);
    }
    return isDarkTheme ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.16)';
  }, [preset, isDarkTheme]);

  const numColor = useMemo(() => {
    if (numberColor) return numberColor;
    if (preset?.numberColor) return preset.numberColor;
    return isDarkTheme ? 'rgba(161, 161, 170, 0.56)' : 'rgba(24, 24, 27, 0.88)';
  }, [numberColor, preset, isDarkTheme]);

  const majorTickColor = useMemo(() => {
    if (tickColor) return tickColor;
    if (preset?.tickColor) return preset.tickColor;
    if (preset?.majorGridColor) return preset.majorGridColor;
    return isDarkTheme ? 'rgba(255, 255, 255, 0.24)' : 'rgba(0, 0, 0, 0.48)';
  }, [tickColor, preset, isDarkTheme]);

  const minorTickColor = useMemo(() => {
    if (preset?.gridColor) return hexToRgba(preset.gridColor, isDarkTheme ? 0.35 : 0.55);
    return isDarkTheme ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.22)';
  }, [preset, isDarkTheme]);

  if (!show) return null;

  const screenW = typeof window !== 'undefined' ? window.innerWidth : 1920;
  const screenH = typeof window !== 'undefined' ? window.innerHeight : 1080;

  // Step interval for generation
  const stepInterval = majorStep / subdivisions;

  const minFlowX = Math.floor((-x) / (zoom * stepInterval)) * stepInterval;
  const maxFlowX = Math.ceil((screenW - x) / (zoom * stepInterval)) * stepInterval;

  const minFlowY = Math.floor((-y) / (zoom * stepInterval)) * stepInterval;
  const maxFlowY = Math.ceil((screenH - y) / (zoom * stepInterval)) * stepInterval;

  // Generate horizontal ticks with elegant hierarchy
  const horizontalTicks: {
    flowX: number;
    screenX: number;
    type: 'major' | 'mid' | 'minor';
    label?: string;
  }[] = [];

  for (let fx = minFlowX; fx <= maxFlowX; fx += stepInterval) {
    const sx = x + fx * zoom;
    if (sx >= RULER_THICKNESS && sx <= screenW) {
      const isMajor = Math.abs(fx % majorStep) < 0.001 || Math.abs(fx % majorStep - majorStep) < 0.001;
      const isMid = !isMajor && subdivisions > 1 && Math.abs((fx % majorStep) - majorStep / 2) < 0.001;

      let tickType: 'major' | 'mid' | 'minor' = 'minor';
      if (isMajor) tickType = 'major';
      else if (isMid) tickType = 'mid';

      const rounded = Math.round(fx);
      let label: string | undefined = undefined;
      if (isMajor) {
        // Clean numeric formatting: e.g. 0, 100, 500, 1k, -2k
        if (Math.abs(rounded) >= 10000) {
          label = `${rounded / 1000}k`;
        } else {
          label = String(rounded);
        }
      }

      horizontalTicks.push({
        flowX: rounded,
        screenX: sx,
        type: tickType,
        label,
      });
    }
  }

  // Generate vertical ticks with elegant hierarchy
  const verticalTicks: {
    flowY: number;
    screenY: number;
    type: 'major' | 'mid' | 'minor';
    label?: string;
  }[] = [];

  for (let fy = minFlowY; fy <= maxFlowY; fy += stepInterval) {
    const sy = y + fy * zoom;
    if (sy >= RULER_THICKNESS && sy <= screenH) {
      const isMajor = Math.abs(fy % majorStep) < 0.001 || Math.abs(fy % majorStep - majorStep) < 0.001;
      const isMid = !isMajor && subdivisions > 1 && Math.abs((fy % majorStep) - majorStep / 2) < 0.001;

      let tickType: 'major' | 'mid' | 'minor' = 'minor';
      if (isMajor) tickType = 'major';
      else if (isMid) tickType = 'mid';

      const rounded = Math.round(fy);
      let label: string | undefined = undefined;
      if (isMajor) {
        if (Math.abs(rounded) >= 10000) {
          label = `${rounded / 1000}k`;
        } else {
          label = String(rounded);
        }
      }

      verticalTicks.push({
        flowY: rounded,
        screenY: sy,
        type: tickType,
        label,
      });
    }
  }

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-20 overflow-hidden font-mono text-[9px]">
      {/* 1. TOP HORIZONTAL RULER BAR */}
      <div
        className="absolute top-0 left-0 right-0 h-[18px] backdrop-blur-md border-b transition-colors duration-200"
        style={{
          backgroundColor: rulerBg,
          borderColor: rulerBorder,
        }}
      >
        <svg className="w-full h-full overflow-visible">
          {horizontalTicks.map(({ flowX, screenX, type, label }) => {
            const isMajor = type === 'major';
            const isMid = type === 'mid';
            const tickH = isMajor ? 6 : isMid ? 3.5 : 2;
            const isOrigin = flowX === 0;

            return (
              <g key={`h-tick-${flowX}`}>
                <line
                  x1={screenX}
                  y1={RULER_THICKNESS - tickH}
                  x2={screenX}
                  y2={RULER_THICKNESS}
                  stroke={isMajor ? majorTickColor : minorTickColor}
                  strokeWidth={isMajor ? (isOrigin ? 1.1 : 0.75) : 0.5}
                  strokeOpacity={isMajor ? (isDarkTheme ? 0.55 : 0.75) : isMid ? (isDarkTheme ? 0.32 : 0.5) : 0.18}
                />
                {label !== undefined && (
                  <text
                    x={screenX + 2.5}
                    y={9.5}
                    fill={numColor}
                    fontSize={8.5}
                    fontWeight={isOrigin ? '700' : '500'}
                    fontFamily="'JetBrains Mono', monospace"
                    letterSpacing="0.02em"
                    opacity={isOrigin ? 0.92 : 0.72}
                  >
                    {label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Dynamic Cursor Hairline Guide on Top Ruler */}
          {mousePos && mousePos.x >= RULER_THICKNESS && (
            <line
              x1={mousePos.x}
              y1={0}
              x2={mousePos.x}
              y2={RULER_THICKNESS}
              stroke={numColor}
              strokeWidth={1}
              strokeOpacity={0.25}
              strokeDasharray="2 2"
            />
          )}
        </svg>
      </div>

      {/* 2. LEFT VERTICAL RULER BAR */}
      <div
        className="absolute top-0 left-0 bottom-0 w-[18px] backdrop-blur-md border-r transition-colors duration-200"
        style={{
          backgroundColor: rulerBg,
          borderColor: rulerBorder,
        }}
      >
        <svg className="w-full h-full overflow-visible">
          {verticalTicks.map(({ flowY, screenY, type, label }) => {
            const isMajor = type === 'major';
            const isMid = type === 'mid';
            const tickW = isMajor ? 6 : isMid ? 3.5 : 2;
            const isOrigin = flowY === 0;

            return (
              <g key={`v-tick-${flowY}`}>
                <line
                  x1={RULER_THICKNESS - tickW}
                  y1={screenY}
                  x2={RULER_THICKNESS}
                  y2={screenY}
                  stroke={isMajor ? majorTickColor : minorTickColor}
                  strokeWidth={isMajor ? (isOrigin ? 1.1 : 0.75) : 0.5}
                  strokeOpacity={isMajor ? (isDarkTheme ? 0.55 : 0.75) : isMid ? (isDarkTheme ? 0.32 : 0.5) : 0.18}
                />
                {label !== undefined && (
                  <text
                    x={2}
                    y={screenY - 2.5}
                    fill={numColor}
                    fontSize={8.5}
                    fontWeight={isOrigin ? '700' : '500'}
                    fontFamily="'JetBrains Mono', monospace"
                    letterSpacing="0.02em"
                    transform={`rotate(-90, 9, ${screenY})`}
                    textAnchor="middle"
                    opacity={isOrigin ? 0.92 : 0.72}
                  >
                    {label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Dynamic Cursor Hairline Guide on Left Ruler */}
          {mousePos && mousePos.y >= RULER_THICKNESS && (
            <line
              x1={0}
              y1={mousePos.y}
              x2={RULER_THICKNESS}
              y2={mousePos.y}
              stroke={numColor}
              strokeWidth={1}
              strokeOpacity={0.25}
              strokeDasharray="2 2"
            />
          )}
        </svg>
      </div>

      {/* 3. TOP-LEFT CORNER RULER INTERSECTION (Clean architectural origin mark; zoom readout moved to Viewport Bar) */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 w-[18px] h-[18px] flex items-center justify-center border-r border-b transition-colors duration-150"
        style={{
          backgroundColor: rulerBg,
          borderColor: rulerBorder,
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full opacity-50"
          style={{ backgroundColor: numColor }}
        />
      </div>
    </div>
  );
};
