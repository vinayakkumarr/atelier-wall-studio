import React from 'react';
import { FileText, CheckSquare, PenLine, PenTool } from 'lucide-react';
import { formatShortcut } from '../utils/shortcuts';
import { SpecimenMark } from './icons/StudioMarks';
import { AtelierMark } from './icons/AtelierBrand';
import { useAdaptiveTheme } from '../context/AdaptiveThemeContext';
import { useGlassSurface } from '../context/LiquidGlassContext';

interface EmptyCanvasGuideProps {
  isDarkSurface: boolean;
  onAddNote: () => void;
  onAddChecklist: () => void;
  onAddCreative: () => void;
  onStartHandwriting?: () => void;
  onStartDraw?: () => void;
}

/**
 * Quiet centered onboarding prompt displayed when the active workspace wall has zero cards.
 */
export const EmptyCanvasGuide: React.FC<EmptyCanvasGuideProps> = ({
  isDarkSurface,
  onAddNote,
  onAddChecklist,
  onAddCreative,
  onStartHandwriting,
  onStartDraw,
}) => {
  const { style: glassStyle } = useGlassSurface('overlays', 'modal');
  const { isLight } = useAdaptiveTheme();
  const darkSurface = isDarkSurface ?? !isLight;

  return (
    <div
      aria-label="Empty Wall Guide"
      className="fixed inset-0 z-10 flex items-center justify-center px-4 pointer-events-none select-none"
    >
      <div
        onDoubleClick={(e) => e.stopPropagation()}
        style={glassStyle}
        className="pointer-events-auto ui-glass-modal ui-glass-radius max-w-md w-full border p-5 sm:p-6 text-center transition-all modal-card-animate"
      >
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider mb-3 border bg-[var(--ui-badge-bg)] border-[var(--ui-badge-border)] text-[var(--ui-text-muted)]">
          <AtelierMark
            size={11}
            isDarkSurface={darkSurface}
            accentColor="var(--ui-accent)"
            className="text-[var(--ui-text-primary)]"
          />
          <span>Blank Studio Wall</span>
        </div>

        <h2 className="text-sm sm:text-base font-sans font-semibold tracking-tight text-[var(--ui-text-primary)]">
          Start laying out your ideas
        </h2>

        <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[var(--ui-text-muted)]">
          Double-click anywhere for a note, press{' '}
          <kbd className="px-1.5 py-0.5 rounded font-mono text-[10px] border bg-[var(--ui-badge-bg)] border-[var(--ui-badge-border)] text-[var(--ui-text-primary)]">
            T
          </kbd>{' '}
          for handwritten text,{' '}
          <kbd className="px-1.5 py-0.5 rounded font-mono text-[10px] border bg-[var(--ui-badge-bg)] border-[var(--ui-badge-border)] text-[var(--ui-text-primary)]">
            D
          </kbd>{' '}
          to sketch, or{' '}
          <kbd className="px-1.5 py-0.5 rounded font-mono text-[10px] border bg-[var(--ui-badge-bg)] border-[var(--ui-badge-border)] text-[var(--ui-text-primary)]">
            {formatShortcut('V')}
          </kbd>{' '}
          to paste.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onAddNote}
            className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-sans font-medium border bg-[var(--ui-badge-bg)] hover:bg-[var(--ui-chrome-hover)] border-[var(--ui-badge-border)] text-[var(--ui-text-primary)] transition-colors"
          >
            <FileText size={13} className="text-[var(--ui-text-muted)]" />
            <span>+ Note</span>
          </button>

          <button
            type="button"
            onClick={onAddChecklist}
            className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-sans font-medium border bg-[var(--ui-badge-bg)] hover:bg-[var(--ui-chrome-hover)] border-[var(--ui-badge-border)] text-[var(--ui-text-primary)] transition-colors"
          >
            <CheckSquare size={13} className="text-[var(--ui-text-muted)]" />
            <span>+ Tasks</span>
          </button>

          <button
            type="button"
            onClick={onAddCreative}
            className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-sans font-medium border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] hover:bg-[var(--ui-accent-soft-hover)] text-[var(--ui-accent-text)] transition-colors"
          >
            <SpecimenMark size={13} />
            <span>+ Specimen</span>
          </button>

          {onStartHandwriting && (
            <button
              type="button"
              onClick={onStartHandwriting}
              className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-sans font-medium border bg-[var(--ui-badge-bg)] hover:bg-[var(--ui-chrome-hover)] border-[var(--ui-badge-border)] text-[var(--ui-text-primary)] transition-colors"
            >
              <PenLine size={13} className="text-[var(--ui-text-muted)]" />
              <span>Write</span>
            </button>
          )}

          {onStartDraw && (
            <button
              type="button"
              onClick={onStartDraw}
              className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-sans font-medium border bg-[var(--ui-badge-bg)] hover:bg-[var(--ui-chrome-hover)] border-[var(--ui-badge-border)] text-[var(--ui-text-primary)] transition-colors"
            >
              <PenTool size={13} className="text-[var(--ui-text-muted)]" />
              <span>Draw</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
