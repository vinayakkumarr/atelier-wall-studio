import type { BackgroundPreset } from '../types';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface AdaptiveSurfaceInput {
  bgColor: string;
  isDarkHint?: boolean;
  accentHint?: string;
  borderHint?: string;
}

export interface AdaptiveThemePalette {
  isLight: boolean;
  surfaceHex: string;
  accentHex: string;
  accentHoverHex: string;
  accentSolidText: string;
  chromeBg: string;
  chromeElevatedBg: string;
  cardBg: string;
  cardHeaderBg: string;
  minimapBg: string;
  minimapMask: string;
  edgeDefaultStroke: string;
  edgeSelectedStroke: string;
  cssVars: Record<string, string>;
}

function parseHexColor(color?: string | null): RGB | null {
  if (!color || typeof color !== 'string') return null;
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    let hex = trimmed.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((ch) => ch + ch)
        .join('');
    }
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if ([r, g, b].every((n) => !Number.isNaN(n))) {
        return { r, g, b };
      }
    }
  }
  const rgbMatch = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return {
      r: Math.min(255, Math.max(0, Number(rgbMatch[1]))),
      g: Math.min(255, Math.max(0, Number(rgbMatch[2]))),
      b: Math.min(255, Math.max(0, Number(rgbMatch[3]))),
    };
  }
  return null;
}

function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (n: number) => Math.round(Math.min(255, Math.max(0, n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToRgba(color: string, alpha: number): string {
  const rgb = parseHexColor(color);
  if (!rgb) return color;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = parseHexColor(hexA) || { r: 18, g: 18, b: 22 };
  const b = parseHexColor(hexB) || a;
  const t = Math.min(1, Math.max(0, weightB));
  return rgbToHex({
    r: a.r * (1 - t) + b.r * t,
    g: a.g * (1 - t) + b.g * t,
    b: a.b * (1 - t) + b.b * t,
  });
}

function getRelativeLuminance(color?: string | null): number {
  const rgb = parseHexColor(color);
  if (!rgb) return 0.05;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastRatio(colorA: string, colorB: string): number {
  const lumA = getRelativeLuminance(colorA);
  const lumB = getRelativeLuminance(colorB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function isLightColor(color?: string | null, threshold = 0.38): boolean {
  return getRelativeLuminance(color) > threshold;
}

/**
 * Ensures an accent color maintains >= minContrast against a target surface by
 * shifting luminance cleanly toward dark ink or bright highlight while keeping hue.
 */
function ensureAccessibleAccent(accent: string, backdropHex: string, isLightSurface: boolean, minContrast = 4.2): string {
  let candidate = parseHexColor(accent) ? accent : isLightSurface ? '#2563eb' : '#60a5fa';
  if (getContrastRatio(candidate, backdropHex) >= minContrast) {
    return candidate;
  }
  const target = isLightSurface ? '#0f172a' : '#f8fafc';
  for (let step = 0.1; step <= 0.9; step += 0.1) {
    const mixed = mixHex(candidate, target, step);
    if (getContrastRatio(mixed, backdropHex) >= minContrast) {
      return mixed;
    }
  }
  return isLightSurface ? '#1d4ed8' : '#60a5fa';
}

/**
 * Selects a harmonious accent color for the current canvas environment.
 */
function resolveEnvironmentAccent(
  bgHex: string,
  isLight: boolean,
  accentHint?: string,
  borderHint?: string
): { accent: string; hover: string } {
  const rawCandidate = accentHint || borderHint;
  const rgb = parseHexColor(rawCandidate);
  const bgRgb = parseHexColor(bgHex);

  // Detect near-neutral surfaces so neutral canvases keep our crisp signature Atelier cobalt/sky
  const isNeutralBg =
    bgRgb &&
    Math.max(bgRgb.r, bgRgb.g, bgRgb.b) - Math.min(bgRgb.r, bgRgb.g, bgRgb.b) < 18;
  const isNeutralHint =
    !rgb || Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b) < 20;

  let baseAccent =
    isNeutralBg && isNeutralHint
      ? isLight
        ? '#2563eb'
        : '#3b82f6'
      : rawCandidate || (isLight ? '#2563eb' : '#3b82f6');

  // If the surface is rich colored (e.g. Olfa green, Terracotta, Rose), boost saturation slightly if hint is muted
  if (!isNeutralBg && !rgb) {
    baseAccent = isLight ? '#2563eb' : '#38bdf8';
  }

  // Ensure accent maintains contrast on canvas surface & chrome
  const surfaceCheckHex = isLight ? '#ffffff' : mixHex('#121318', bgHex, 0.24);
  const accessible = ensureAccessibleAccent(baseAccent, surfaceCheckHex, isLight, 4.2);
  const hover = isLight ? mixHex(accessible, '#000000', 0.14) : mixHex(accessible, '#ffffff', 0.18);

  return { accent: accessible, hover };
}

/**
 * Derives a complete, visually harmonious BackgroundPreset (gridlines, dots, ticks,
 * ruler numbers, and border) from ANY base theme preset and user-selected background color.
 */
export function derivePresetWithCustomColor(
  basePreset: BackgroundPreset,
  customColor?: string
): BackgroundPreset {
  if (!customColor) return basePreset;
  const parsed = parseHexColor(customColor);
  if (!parsed) return basePreset;

  const safeBg = rgbToHex(parsed);
  const lum = getRelativeLuminance(safeBg);
  const isLightSurface = lum > 0.34;
  const darkInkContrast = getContrastRatio('#09090b', safeBg);
  const lightInkContrast = getContrastRatio('#ffffff', safeBg);
  const useDarkLines = darkInkContrast > lightInkContrast;

  const targetLineInk = useDarkLines ? '#09090b' : '#ffffff';
  const isMidTone = lum >= 0.08 && lum <= 0.52;

  const minorWeight = isMidTone ? (useDarkLines ? 0.24 : 0.28) : (useDarkLines ? 0.13 : 0.15);
  const majorWeight = isMidTone ? (useDarkLines ? 0.40 : 0.44) : (useDarkLines ? 0.24 : 0.28);
  const borderWeight = isMidTone ? 0.48 : 0.34;

  const gridColor = mixHex(safeBg, targetLineInk, minorWeight);
  const majorGridColor = mixHex(safeBg, targetLineInk, majorWeight);
  const borderColor = mixHex(safeBg, targetLineInk, borderWeight);
  const tickColor = hexToRgba(targetLineInk, isMidTone ? 0.58 : 0.40);
  const numberColor = hexToRgba(targetLineInk, isMidTone ? 0.90 : 0.78);

  return {
    ...basePreset,
    bgColor: safeBg,
    isDark: !isLightSurface,
    gridColor,
    majorGridColor,
    borderColor,
    tickColor,
    numberColor,
  };
}

/**
 * Computes full context-aware adaptive design tokens from the active canvas surface.
 * Automatically adapts to light paper, deep studio neutrals, colored mats, and custom images.
 */
export function buildAdaptiveTheme(input: AdaptiveSurfaceInput): AdaptiveThemePalette {
  const safeBg = parseHexColor(input.bgColor) ? rgbToHex(parseHexColor(input.bgColor)!) : '#0b0c0f';
  const lum = getRelativeLuminance(safeBg);
  const isLight = input.isDarkHint !== undefined ? !input.isDarkHint : lum > 0.34;
  const canvasDarkInk = getContrastRatio('#18181b', safeBg) > getContrastRatio('#f4f4f5', safeBg);
  const canvasInkHex = canvasDarkInk ? '#18181b' : '#f4f4f5';

  const { accent, hover } = resolveEnvironmentAccent(
    safeBg,
    isLight,
    input.accentHint,
    input.borderHint
  );

  // Solid button text contrast over accent fill
  const accentSolidText = getContrastRatio('#ffffff', accent) >= 3.2 ? '#ffffff' : '#09090b';

  if (isLight) {
    // Harmonized light studio palette (soft warm tint on Ivory, pure crisp on White)
    const chromeBase = mixHex('#ffffff', safeBg, 0.22);
    const chromeElevated = mixHex('#ffffff', safeBg, 0.12);
    const cardBg = mixHex('#ffffff', safeBg, 0.14);
    const modalHeaderBg = mixHex('#f6f7f9', safeBg, 0.25);
    const modalSubBg = mixHex('#eff1f4', safeBg, 0.28);
    const chromeBgRgba = hexToRgba(chromeBase, 0.88);
    const chromeElevatedRgba = hexToRgba(chromeElevated, 0.96);
    const cardHeaderBg = 'rgba(24, 24, 27, 0.032)';

    const accentText = ensureAccessibleAccent(accent, chromeBase, true, 4.6);
    const edgeDefault = ensureAccessibleAccent('#64748b', safeBg, canvasDarkInk, 3.0);

    return {
      isLight: true,
      surfaceHex: safeBg,
      accentHex: accent,
      accentHoverHex: hover,
      accentSolidText,
      chromeBg: chromeBgRgba,
      chromeElevatedBg: chromeElevatedRgba,
      cardBg,
      cardHeaderBg,
      minimapBg: hexToRgba(chromeElevated, 0.94),
      minimapMask: 'rgba(24, 24, 27, 0.08)',
      edgeDefaultStroke: edgeDefault,
      edgeSelectedStroke: accent,
      cssVars: {
        '--ui-surface': safeBg,
        '--ui-canvas-ink': canvasInkHex,
        '--ui-chrome-bg': chromeBgRgba,
        '--ui-chrome-elevated': chromeElevatedRgba,
        '--ui-chrome-hover': 'rgba(24, 24, 27, 0.065)',
        '--ui-chrome-active': 'rgba(24, 24, 27, 0.10)',
        '--ui-chrome-border': 'rgba(24, 24, 27, 0.12)',
        '--ui-chrome-border-strong': 'rgba(24, 24, 27, 0.22)',
        '--ui-highlight': 'rgba(255, 255, 255, 0.85)',
        '--ui-divider': 'rgba(24, 24, 27, 0.10)',

        '--ui-text-primary': '#18181b',
        '--ui-text-secondary': '#3f3f46',
        '--ui-text-muted': '#52525b',
        '--ui-text-subtle': '#64646e',
        '--ui-text-placeholder': '#8b8b96',
        '--ui-text-disabled': '#a1a1aa',

        '--ui-accent': accent,
        '--ui-accent-hover': hover,
        '--ui-accent-soft': hexToRgba(accent, 0.11),
        '--ui-accent-soft-hover': hexToRgba(accent, 0.18),
        '--ui-accent-border': hexToRgba(accent, 0.34),
        '--ui-accent-text': accentText,
        '--ui-accent-solid-text': accentSolidText,

        '--ui-pill-active-bg': '#18181b',
        '--ui-pill-active-text': '#ffffff',
        '--ui-badge-bg': 'rgba(24, 24, 27, 0.055)',
        '--ui-badge-border': 'rgba(24, 24, 27, 0.12)',
        '--ui-input-bg': 'rgba(24, 24, 27, 0.045)',
        '--ui-input-border': 'rgba(24, 24, 27, 0.14)',

        '--ui-danger-bg': 'rgba(225, 29, 72, 0.09)',
        '--ui-danger-border': 'rgba(225, 29, 72, 0.28)',
        '--ui-danger-text': '#be123c',
        '--ui-warning-bg': 'rgba(217, 119, 6, 0.11)',
        '--ui-warning-border': 'rgba(217, 119, 6, 0.34)',
        '--ui-warning-text': '#b45309',
        '--ui-success-text': '#047857',

        '--ui-shadow-chrome':
          '0 10px 28px -6px rgba(15, 23, 42, 0.13), 0 2px 6px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
        '--ui-shadow-popover':
          '0 18px 42px -10px rgba(15, 23, 42, 0.18), 0 4px 12px rgba(15, 23, 42, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.9)',

        '--card-bg': cardBg,
        '--card-header-bg': cardHeaderBg,
        '--card-border': 'rgba(24, 24, 27, 0.13)',
        '--card-border-hover': 'rgba(24, 24, 27, 0.26)',
        '--card-shadow':
          '0 12px 26px -8px rgba(15, 23, 42, 0.11), 0 2px 6px rgba(15, 23, 42, 0.05)',
        '--card-shadow-selected': `0 18px 38px -10px rgba(15, 23, 42, 0.18), 0 0 0 1px ${hexToRgba(accent, 0.45)}`,
        '--card-code-bg': 'rgba(24, 24, 27, 0.05)',

        '--modal-backdrop': 'rgba(15, 23, 42, 0.30)',
        '--modal-bg': chromeElevated,
        '--modal-header-bg': modalHeaderBg,
        '--modal-subbar-bg': modalSubBg,
        '--modal-item-bg': 'rgba(24, 24, 27, 0.03)',
        '--modal-item-hover': 'rgba(24, 24, 27, 0.06)',

        '--edge-default-stroke': edgeDefault,
        '--edge-selected-stroke': accent,
        '--edge-selected-glow': hexToRgba(accent, 0.28),
        '--scrollbar-thumb': 'rgba(24, 24, 27, 0.22)',
        '--scrollbar-thumb-hover': 'rgba(24, 24, 27, 0.38)',
        '--attribution-color': 'rgba(24, 24, 27, 0.55)',
      },
    };
  }

  // Dark & Expressive Colored Mat palette (harmonized tint blended into architectural obsidian)
  const chromeBase = mixHex('#121318', safeBg, 0.28);
  const chromeElevated = mixHex('#181920', safeBg, 0.24);
  const cardBg = mixHex('#111216', safeBg, 0.22);
  const cardHeaderBg = hexToRgba(mixHex('#16171d', safeBg, 0.26), 0.92);
  const modalHeaderBg = mixHex('#13141a', safeBg, 0.24);
  const modalSubBg = mixHex('#0e0f14', safeBg, 0.22);
  const chromeBgRgba = hexToRgba(chromeBase, 0.90);
  const chromeElevatedRgba = hexToRgba(chromeElevated, 0.96);
  const accentText = ensureAccessibleAccent(accent, chromeBase, false, 4.6);
  const edgeDefault = ensureAccessibleAccent('#71717a', safeBg, canvasDarkInk, 3.0);

  return {
    isLight: false,
    surfaceHex: safeBg,
    accentHex: accent,
    accentHoverHex: hover,
    accentSolidText,
    chromeBg: chromeBgRgba,
    chromeElevatedBg: chromeElevatedRgba,
    cardBg,
    cardHeaderBg,
    minimapBg: hexToRgba(chromeBase, 0.95),
    minimapMask: 'rgba(9, 9, 11, 0.72)',
    edgeDefaultStroke: edgeDefault,
    edgeSelectedStroke: '#ffffff',
    cssVars: {
      '--ui-surface': safeBg,
      '--ui-canvas-ink': canvasInkHex,
      '--ui-chrome-bg': chromeBgRgba,
      '--ui-chrome-elevated': chromeElevatedRgba,
      '--ui-chrome-hover': 'rgba(255, 255, 255, 0.075)',
      '--ui-chrome-active': 'rgba(255, 255, 255, 0.12)',
      '--ui-chrome-border': 'rgba(255, 255, 255, 0.11)',
      '--ui-chrome-border-strong': 'rgba(255, 255, 255, 0.21)',
      '--ui-highlight': 'rgba(255, 255, 255, 0.07)',
      '--ui-divider': 'rgba(255, 255, 255, 0.10)',

      '--ui-text-primary': '#f4f4f5',
      '--ui-text-secondary': '#d4d4d8',
      '--ui-text-muted': '#a1a1aa',
      '--ui-text-subtle': '#8c8c98',
      '--ui-text-placeholder': '#6f6f7b',
      '--ui-text-disabled': '#52525b',

      '--ui-accent': accent,
      '--ui-accent-hover': hover,
      '--ui-accent-soft': hexToRgba(accent, 0.16),
      '--ui-accent-soft-hover': hexToRgba(accent, 0.25),
      '--ui-accent-border': hexToRgba(accent, 0.42),
      '--ui-accent-text': accentText,
      '--ui-accent-solid-text': accentSolidText,

      '--ui-pill-active-bg': '#f4f4f5',
      '--ui-pill-active-text': '#18181b',
      '--ui-badge-bg': 'rgba(255, 255, 255, 0.06)',
      '--ui-badge-border': 'rgba(255, 255, 255, 0.11)',
      '--ui-input-bg': 'rgba(0, 0, 0, 0.28)',
      '--ui-input-border': 'rgba(255, 255, 255, 0.12)',

      '--ui-danger-bg': 'rgba(244, 63, 94, 0.14)',
      '--ui-danger-border': 'rgba(244, 63, 94, 0.35)',
      '--ui-danger-text': '#fda4af',
      '--ui-warning-bg': 'rgba(245, 158, 11, 0.15)',
      '--ui-warning-border': 'rgba(245, 158, 11, 0.38)',
      '--ui-warning-text': '#fcd34d',
      '--ui-success-text': '#34d399',

      '--ui-shadow-chrome':
        '0 14px 34px -6px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      '--ui-shadow-popover':
        '0 20px 48px -8px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.08)',

      '--card-bg': cardBg,
      '--card-header-bg': cardHeaderBg,
      '--card-border': 'rgba(255, 255, 255, 0.10)',
      '--card-border-hover': 'rgba(255, 255, 255, 0.20)',
      '--card-shadow':
        '0 16px 34px -10px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.35)',
      '--card-shadow-selected': `0 20px 44px -10px rgba(0, 0, 0, 0.7), 0 0 0 1px ${hexToRgba(accent, 0.55)}`,
      '--card-code-bg': 'rgba(0, 0, 0, 0.35)',

      '--modal-backdrop': 'rgba(0, 0, 0, 0.72)',
      '--modal-bg': chromeElevated,
      '--modal-header-bg': modalHeaderBg,
      '--modal-subbar-bg': modalSubBg,
      '--modal-item-bg': 'rgba(255, 255, 255, 0.03)',
      '--modal-item-hover': 'rgba(255, 255, 255, 0.065)',

      '--edge-default-stroke': edgeDefault,
      '--edge-selected-stroke': '#ffffff',
      '--edge-selected-glow': 'rgba(255, 255, 255, 0.35)',
      '--scrollbar-thumb': 'rgba(255, 255, 255, 0.16)',
      '--scrollbar-thumb-hover': 'rgba(255, 255, 255, 0.30)',
      '--attribution-color': 'rgba(228, 228, 231, 0.50)',
    },
  };
}

export interface ImageSurfaceSample {
  bgHex: string;
  isDark: boolean;
  accentHex: string;
}

/**
 * Samples a custom background image on an offscreen 24x24 canvas, factoring in opacity
 * over the underlying studio substrate (#09090b), so custom backgrounds automatically
 * receive matching rulers, overlay grids, chrome glass, and card contrast.
 */
export function sampleImageSurface(
  imageSrc: string,
  opacity = 1,
  substrateHex = '#09090b'
): Promise<ImageSurfaceSample> {
  return new Promise((resolve) => {
    const fallback = { bgHex: substrateHex, isDark: true, accentHex: '#3b82f6' };
    if (!imageSrc || typeof window === 'undefined') {
      resolve(fallback);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallback);
          return;
        }
        ctx.fillStyle = substrateHex;
        ctx.fillRect(0, 0, size, size);
        ctx.globalAlpha = Math.min(1, Math.max(0.05, opacity));
        ctx.drawImage(img, 0, 0, size, size);

        const data = ctx.getImageData(0, 0, size, size).data;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;

        // Track most saturated pixel as accent candidate
        let bestSat = 0;
        let bestAccent: RGB = { r: 59, g: 130, b: 246 };

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          rSum += r;
          gSum += g;
          bSum += b;
          count++;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          if (sat > bestSat && max > 45) {
            bestSat = sat;
            bestAccent = { r, g, b };
          }
        }

        if (count === 0) {
          resolve(fallback);
          return;
        }

        const avgHex = rgbToHex({
          r: rSum / count,
          g: gSum / count,
          b: bSum / count,
        });
        const isDark = !isLightColor(avgHex, 0.38);
        const accentHex =
          bestSat > 0.25 ? rgbToHex(bestAccent) : isDark ? '#3b82f6' : '#2563eb';

        resolve({ bgHex: avgHex, isDark, accentHex });
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => resolve(fallback);
    img.src = imageSrc;
  });
}
