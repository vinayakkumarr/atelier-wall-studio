import React from 'react';
import { useViewport } from '@xyflow/react';
import { Minus, Plus, Scan, Magnet, Map as MapIcon } from 'lucide-react';
import { formatShortcut } from '../utils/shortcuts';
import { RulersMark } from './icons/StudioMarks';
import { useGlassSurface } from '../context/LiquidGlassContext';

interface ViewportControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitView: () => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  snapToGrid: boolean;
  onToggleSnap: () => void;
  showMinimap: boolean;
  onToggleMinimap: () => void;
}

export const ViewportControls: React.FC<ViewportControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitView,
  showRulers,
  onToggleRulers,
  snapToGrid,
  onToggleSnap,
  showMinimap,
  onToggleMinimap,
}) => {
  const { zoom } = useViewport();
  const zoomPercent = Math.round(zoom * 100);
  const { style: glassStyle } = useGlassSurface('controls', 'chrome');

  return (
    <div
      aria-label="Viewport Controls"
      style={glassStyle}
      className="pointer-events-auto ui-chrome ui-glass-radius flex items-center gap-0.5 p-1 border select-none font-mono transition-all duration-200"
    >
      {/* Zoom Out */}
      <button
        type="button"
        onClick={onZoomOut}
        aria-label="Zoom Out"
        title="Zoom Out"
        className="btn-tactile w-7 h-7 flex items-center justify-center rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
      >
        <Minus size={13} />
      </button>

      {/* Live Zoom Readout / Reset 100% */}
      <button
        type="button"
        onClick={onResetZoom}
        aria-label={`Current zoom ${zoomPercent}%. Click to reset to 100%`}
        title={`Reset Zoom to 100% (${formatShortcut('0')})`}
        className="btn-tactile px-1.5 h-7 min-w-[44px] flex items-center justify-center rounded-lg text-[11px] font-medium text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
      >
        {zoomPercent}%
      </button>

      {/* Zoom In */}
      <button
        type="button"
        onClick={onZoomIn}
        aria-label="Zoom In"
        title="Zoom In"
        className="btn-tactile w-7 h-7 flex items-center justify-center rounded-lg text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
      >
        <Plus size={13} />
      </button>

      <div className="h-4 w-[1px] bg-[var(--ui-divider)] mx-0.5" />

      {/* Fit All */}
      <button
        type="button"
        onClick={onFitView}
        aria-label="Fit all cards in view"
        title="Fit all cards in view (F)"
        className="btn-tactile flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
      >
        <Scan size={13} className="text-[var(--ui-accent-text)]" />
        <span className="hidden sm:inline">Fit</span>
      </button>

      {/* Rulers */}
      <button
        type="button"
        onClick={onToggleRulers}
        aria-label="Toggle precision rulers"
        aria-pressed={showRulers}
        title="Toggle Precision Rulers (R)"
        className={`btn-tactile flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] transition-colors border ${
          showRulers
            ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] border-[var(--ui-accent-border)] font-medium'
            : 'border-transparent text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
        }`}
      >
        <RulersMark size={13} />
        <span className="hidden min-[1660px]:inline">Rulers</span>
      </button>

      {/* Snap to Grid */}
      <button
        type="button"
        onClick={onToggleSnap}
        aria-label="Toggle grid snap"
        aria-pressed={snapToGrid}
        title="Toggle Grid Snap (16px)"
        className={`btn-tactile flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] transition-colors border ${
          snapToGrid
            ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] border-[var(--ui-accent-border)] font-medium'
            : 'border-transparent text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
        }`}
      >
        <Magnet size={13} />
        <span className="hidden min-[1660px]:inline">Snap</span>
      </button>

      {/* Overview Minimap */}
      <button
        type="button"
        onClick={onToggleMinimap}
        aria-label="Toggle overview minimap"
        aria-pressed={showMinimap}
        title="Toggle Overview Minimap"
        className={`btn-tactile flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] transition-colors border ${
          showMinimap
            ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)] border-[var(--ui-accent-border)] font-medium'
            : 'border-transparent text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)]'
        }`}
      >
        <MapIcon size={13} />
        <span className="hidden min-[1660px]:inline">Map</span>
      </button>
    </div>
  );
};
