import { useState, useCallback, useRef, useEffect } from 'react';
import type { ToastMessage } from '../types';

const MAX_TOASTS = 3;

const DURATION_MAP: Record<ToastMessage['type'], number> = {
  info: 2400,
  success: 2500,
  warning: 3400,
  error: 4500,
};

export function useToastEngine() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const lastToastRef = useRef<{ message: string; timestamp: number } | null>(null);
  const isHoveredRef = useRef(false);

  const removeToast = useCallback((id: string) => {
    const timer = timeoutsRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timeoutsRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearAllToasts = useCallback(() => {
    timeoutsRef.current.forEach((timer) => clearTimeout(timer));
    timeoutsRef.current.clear();
    setToasts([]);
  }, []);

  const addToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const now = Date.now();

      // Suppress identical triggers fired within 180ms
      if (
        lastToastRef.current &&
        lastToastRef.current.message === message &&
        now - lastToastRef.current.timestamp < 180
      ) {
        return;
      }
      lastToastRef.current = { message, timestamp: now };

      const duration = DURATION_MAP[type] || 2400;

      setToasts((prev) => {
        const existingIndex = prev.findIndex((t) => t.message === message && t.type === type);

        if (existingIndex !== -1) {
          const existing = prev[existingIndex];
          const oldTimer = timeoutsRef.current.get(existing.id);
          if (oldTimer) clearTimeout(oldTimer);

          if (!isHoveredRef.current) {
            const newTimer = setTimeout(() => {
              removeToast(existing.id);
            }, duration);
            timeoutsRef.current.set(existing.id, newTimer);
          }

          const updated = [...prev];
          updated[existingIndex] = {
            ...existing,
            count: (existing.count || 1) + 1,
            timestamp: now,
          };
          return updated;
        }

        const nextToasts = prev.length >= MAX_TOASTS ? prev.slice(1) : [...prev];

        if (prev.length >= MAX_TOASTS) {
          const droppedId = prev[0].id;
          const droppedTimer = timeoutsRef.current.get(droppedId);
          if (droppedTimer) {
            clearTimeout(droppedTimer);
            timeoutsRef.current.delete(droppedId);
          }
        }

        const id = `toast-${now}-${Math.random().toString(36).slice(2, 6)}`;

        if (!isHoveredRef.current) {
          const timer = setTimeout(() => {
            removeToast(id);
          }, duration);
          timeoutsRef.current.set(id, timer);
        }

        return [
          ...nextToasts,
          {
            id,
            type,
            message,
            count: 1,
            timestamp: now,
          },
        ];
      });
    },
    [removeToast]
  );

  const pauseToasts = useCallback(() => {
    isHoveredRef.current = true;
    timeoutsRef.current.forEach((timer) => clearTimeout(timer));
    timeoutsRef.current.clear();
  }, []);

  const resumeToasts = useCallback(() => {
    isHoveredRef.current = false;
    setToasts((currentToasts) => {
      currentToasts.forEach((t) => {
        const timer = setTimeout(() => {
          removeToast(t.id);
        }, 1600);
        timeoutsRef.current.set(t.id, timer);
      });
      return currentToasts;
    });
  }, [removeToast]);

  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      timeouts.forEach((timer) => clearTimeout(timer));
      timeouts.clear();
    };
  }, []);

  return {
    toasts,
    addToast,
    removeToast,
    clearAllToasts,
    pauseToasts,
    resumeToasts,
  };
}
