import React from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle, Trash2 } from 'lucide-react';
import type { ToastMessage } from '../types';
import { useGlassSurface } from '../context/LiquidGlassContext';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  onClearAll?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
  onClearAll,
  onMouseEnter,
  onMouseLeave,
}) => {
  const { style: glassStyle } = useGlassSurface('cards', 'elevated');
  if (toasts.length === 0) return null;

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="fixed bottom-[112px] sm:bottom-[120px] 2xl:bottom-9 left-2.5 sm:left-5 z-[60] flex flex-col gap-1.5 pointer-events-none items-start max-w-[calc(100vw-1.25rem)] sm:max-w-[320px] w-auto select-none font-mono"
    >
      {/* Clear All Pill if multiple notifications exist */}
      {toasts.length > 1 && onClearAll && (
        <button
          type="button"
          onClick={onClearAll}
          style={glassStyle}
          className="pointer-events-auto ui-chrome mb-0.5 px-2.5 py-0.5 rounded-full border text-[10px] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] flex items-center gap-1 transition-all duration-150 active:scale-95"
          title="Dismiss all notifications (Esc)"
        >
          <Trash2 size={10} className="text-[var(--ui-text-muted)]" />
          <span>Clear all ({toasts.length})</span>
        </button>
      )}

      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        const isWarning = toast.type === 'warning';

        return (
          <div
            key={toast.id}
            onClick={() => onDismiss(toast.id)}
            style={glassStyle}
            className="toast-animate ui-chrome ui-glass-radius pointer-events-auto cursor-pointer flex items-center justify-between gap-2.5 px-3 py-1.5 border text-xs tracking-tight transition-all duration-150 hover:scale-[1.01] active:scale-[0.99] max-w-full"
          >
            <div className="flex items-center gap-2 min-w-0">
              {/* Type indicator icon dot */}
              <span className="shrink-0 flex items-center justify-center">
                {isSuccess && <CheckCircle2 size={13} className="text-[var(--ui-success-text)]" />}
                {isError && <AlertCircle size={13} className="text-[var(--ui-danger-text)]" />}
                {isWarning && <AlertTriangle size={13} className="text-[var(--ui-warning-text)]" />}
                {!isSuccess && !isError && !isWarning && (
                  <Info size={13} className="text-[var(--ui-accent-text)]" />
                )}
              </span>

              {/* Message text */}
              <span className="font-sans text-[12px] text-[var(--ui-text-primary)] truncate">
                {toast.message}
              </span>

              {/* Anti-spam repetition counter badge (e.g. ×3) */}
              {toast.count && toast.count > 1 && (
                <span className="check-pop shrink-0 px-1.5 py-0.2 rounded-md bg-[var(--ui-warning-bg)] border border-[var(--ui-warning-border)] text-[10px] font-mono font-bold text-[var(--ui-warning-text)]">
                  ×{toast.count}
                </span>
              )}
            </div>

            {/* Individual dismiss button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss(toast.id);
              }}
              aria-label="Dismiss notification"
              className="text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] p-0.5 rounded transition-colors shrink-0"
              title="Dismiss"
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
