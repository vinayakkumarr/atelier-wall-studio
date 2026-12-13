import { useState, useEffect } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getMotionDuration(ms: number): number {
  return prefersReducedMotion() ? 0 : ms;
}

/** Tracks mount visibility so modal/drawer exit animations complete before unmount. */
export function usePresence(isOpen: boolean, exitDurationMs = 170): {
  shouldRender: boolean;
  isExiting: boolean;
} {
  const [rendered, setRendered] = useState(isOpen);

  if (isOpen && !rendered) {
    setRendered(true);
  }

  useEffect(() => {
    if (isOpen || !rendered) return;

    const duration = prefersReducedMotion() ? 0 : exitDurationMs;
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [isOpen, rendered, exitDurationMs]);

  return {
    shouldRender: isOpen || rendered,
    isExiting: !isOpen && rendered,
  };
}
