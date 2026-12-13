import type { HandwritingFontStyle } from '../types';

export interface HandwritingFontDefinition {
  id: HandwritingFontStyle;
  label: string;
  subtitle: string;
  fontFamily: string;
  fontWeight: number;
  scaleFactor: number;
  connectedScript: boolean;
  jitterBaselinePx: number;
  jitterRotateDeg: number;
  jitterKerningPx: number;
}

export const HANDWRITING_FONTS: Record<HandwritingFontStyle, HandwritingFontDefinition> = {
  neat: {
    id: 'neat',
    label: 'Neat',
    subtitle: 'Clean gel pen notes',
    fontFamily: "'Kalam', 'Segoe Script', cursive",
    fontWeight: 400,
    scaleFactor: 0.96,
    connectedScript: false,
    jitterBaselinePx: 0.45,
    jitterRotateDeg: 0.75,
    jitterKerningPx: 0.22,
  },
  casual: {
    id: 'casual',
    label: 'Casual',
    subtitle: 'Natural whiteboard feel',
    fontFamily: "'Caveat', 'Comic Sans MS', cursive",
    fontWeight: 600,
    scaleFactor: 1.15,
    connectedScript: false,
    jitterBaselinePx: 0.65,
    jitterRotateDeg: 1.1,
    jitterKerningPx: 0.28,
  },
  cursive: {
    id: 'cursive',
    label: 'Cursive',
    subtitle: 'Flowing connected script',
    fontFamily: "'Dancing Script', 'Brush Script MT', cursive",
    fontWeight: 500,
    scaleFactor: 1.08,
    connectedScript: true,
    jitterBaselinePx: 0.55,
    jitterRotateDeg: 0.65,
    jitterKerningPx: 0.3,
  },
  print: {
    id: 'print',
    label: 'Print',
    subtitle: 'Architectural block print',
    fontFamily: "'Patrick Hand', 'Architects Daughter', cursive",
    fontWeight: 400,
    scaleFactor: 1.02,
    connectedScript: false,
    jitterBaselinePx: 0.35,
    jitterRotateDeg: 0.55,
    jitterKerningPx: 0.18,
  },
  elegant: {
    id: 'elegant',
    label: 'Elegant',
    subtitle: 'Fine fountain calligraphy',
    fontFamily: "'Parisienne', 'Georgia', cursive",
    fontWeight: 400,
    scaleFactor: 1.12,
    connectedScript: true,
    jitterBaselinePx: 0.4,
    jitterRotateDeg: 0.5,
    jitterKerningPx: 0.25,
  },
};

export const HANDWRITING_FONT_LIST: HandwritingFontDefinition[] = [
  HANDWRITING_FONTS.neat,
  HANDWRITING_FONTS.casual,
  HANDWRITING_FONTS.cursive,
  HANDWRITING_FONTS.print,
  HANDWRITING_FONTS.elegant,
];

export const HANDWRITING_PREFS_STORAGE_KEY = 'atelier.handwritingPrefs.v1';

export interface HandwritingDefaultsPrefs {
  fontStyle: HandwritingFontStyle;
  fontSize: number;
  letterSpacing: number;
  lineHeight: number;
  textAlign: 'left' | 'center' | 'right';
  opacity: number;
}

export const DEFAULT_HANDWRITING_PREFS: HandwritingDefaultsPrefs = {
  fontStyle: 'casual',
  fontSize: 28,
  letterSpacing: 0,
  lineHeight: 1.35,
  textAlign: 'left',
  opacity: 0.96,
};

/**
 * Deterministic pseudo-random in [-1, 1] keyed by text token index so organic variations stay stable.
 */
export function deterministicJitter(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const frac = x - Math.floor(x);
  return frac * 2 - 1;
}
