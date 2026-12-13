export type GlassMaterial = 'frosted' | 'clear' | 'smoked' | 'solid';

export type GlassElementId =
  | 'navbar'
  | 'dock'
  | 'controls'
  | 'batchBar'
  | 'floatingToolbar'
  | 'overlays'
  | 'cards';

export type GlassSurfaceRole = 'chrome' | 'elevated' | 'card' | 'modal';

export interface GlassSurfaceSettings {
  enabled: boolean;
  material: GlassMaterial;
  intensity: number; // 0..100
  blur: number; // 0..36 px
  transparency: number; // 0..92 % (higher = clearer)
  reflection: number; // 0..100 %
  refraction: number; // 0..100 %
  depth: number; // 0..100 %
  borderVisibility: number; // 0..100 %
  cornerRadius: number; // 4..24 px
  motionIntensity: number; // 0..150 %
}

export interface ElementGlassOverride extends Partial<GlassSurfaceSettings> {
  inherit: boolean;
}

export interface LiquidGlassConfig {
  global: GlassSurfaceSettings;
  overrides: Partial<Record<GlassElementId, ElementGlassOverride>>;
}

interface GlassMaterialPresetMeta {
  id: GlassMaterial;
  label: string;
  subtitle: string;
  settings: Omit<GlassSurfaceSettings, 'enabled' | 'motionIntensity'>;
}

export const GLASS_MATERIAL_PRESETS: Record<GlassMaterial, GlassMaterialPresetMeta> = {
  frosted: {
    id: 'frosted',
    label: 'Frosted',
    subtitle: 'Balanced blur, soft depth, crisp rim',
    settings: {
      material: 'frosted',
      intensity: 82,
      blur: 20,
      transparency: 44,
      reflection: 64,
      refraction: 28,
      depth: 58,
      borderVisibility: 68,
      cornerRadius: 14,
    },
  },
  clear: {
    id: 'clear',
    label: 'Clear',
    subtitle: 'Crystal transparency, optical edge light',
    settings: {
      material: 'clear',
      intensity: 90,
      blur: 8,
      transparency: 78,
      reflection: 84,
      refraction: 44,
      depth: 40,
      borderVisibility: 80,
      cornerRadius: 16,
    },
  },
  smoked: {
    id: 'smoked',
    label: 'Smoked',
    subtitle: 'Deep neutral obsidian glass, high depth',
    settings: {
      material: 'smoked',
      intensity: 85,
      blur: 16,
      transparency: 32,
      reflection: 44,
      refraction: 22,
      depth: 76,
      borderVisibility: 62,
      cornerRadius: 14,
    },
  },
  solid: {
    id: 'solid',
    label: 'Solid',
    subtitle: 'Clean opaque neutral architectural finish',
    settings: {
      material: 'solid',
      intensity: 0,
      blur: 0,
      transparency: 0,
      reflection: 18,
      refraction: 0,
      depth: 48,
      borderVisibility: 68,
      cornerRadius: 12,
    },
  },
};

export const DEFAULT_GLASS_SETTINGS: GlassSurfaceSettings = {
  enabled: true,
  ...GLASS_MATERIAL_PRESETS.frosted.settings,
  motionIntensity: 100,
};

export const DEFAULT_LIQUID_GLASS_CONFIG: LiquidGlassConfig = {
  global: { ...DEFAULT_GLASS_SETTINGS },
  overrides: {},
};

interface GlassElementMeta {
  id: GlassElementId;
  label: string;
  shortLabel: string;
  description: string;
  defaultRole: GlassSurfaceRole;
}

export const GLASS_ELEMENT_META: GlassElementMeta[] = [
  {
    id: 'navbar',
    label: 'Top Navigation Bar',
    shortLabel: 'Navbar',
    description: 'Studio bar, tag filter shelf, and board menu',
    defaultRole: 'chrome',
  },
  {
    id: 'dock',
    label: 'Creation Dock',
    shortLabel: 'Dock',
    description: 'Bottom card creation & workspace dock',
    defaultRole: 'chrome',
  },
  {
    id: 'controls',
    label: 'Viewport Controls',
    shortLabel: 'Viewport',
    description: 'Zoom, fit, rulers, snap, minimap bar',
    defaultRole: 'chrome',
  },
  {
    id: 'batchBar',
    label: 'Multi-Select Bar',
    shortLabel: 'Batch Bar',
    description: 'Floating multi-card alignment & layer pill',
    defaultRole: 'chrome',
  },
  {
    id: 'floatingToolbar',
    label: 'Floating Toolbars',
    shortLabel: 'Toolbars',
    description: 'Card floating bar, connector pill & inspector',
    defaultRole: 'elevated',
  },
  {
    id: 'overlays',
    label: 'Modals & Drawers',
    shortLabel: 'Overlays',
    description: 'Walls, Surfaces, Search, Shortcuts & context menu',
    defaultRole: 'modal',
  },
  {
    id: 'cards',
    label: 'Canvas Cards & Toasts',
    shortLabel: 'Cards',
    description: 'Note, Tasks, Image, Link shells & notifications',
    defaultRole: 'card',
  },
];

export const LIQUID_GLASS_STORAGE_KEY = 'atelier.liquidGlass.v1';

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function sanitizeGlassSettings(
  partial: Partial<GlassSurfaceSettings> | undefined,
  fallback: GlassSurfaceSettings = DEFAULT_GLASS_SETTINGS
): GlassSurfaceSettings {
  const mat =
    partial?.material && partial.material in GLASS_MATERIAL_PRESETS
      ? partial.material
      : fallback.material;
  return {
    enabled: typeof partial?.enabled === 'boolean' ? partial.enabled : fallback.enabled,
    material: mat,
    intensity: clampNum(partial?.intensity ?? fallback.intensity, 0, 100),
    blur: clampNum(partial?.blur ?? fallback.blur, 0, 36),
    transparency: clampNum(partial?.transparency ?? fallback.transparency, 0, 92),
    reflection: clampNum(partial?.reflection ?? fallback.reflection, 0, 100),
    refraction: clampNum(partial?.refraction ?? fallback.refraction, 0, 100),
    depth: clampNum(partial?.depth ?? fallback.depth, 0, 100),
    borderVisibility: clampNum(partial?.borderVisibility ?? fallback.borderVisibility, 0, 100),
    cornerRadius: clampNum(partial?.cornerRadius ?? fallback.cornerRadius, 4, 24),
    motionIntensity: clampNum(partial?.motionIntensity ?? fallback.motionIntensity, 0, 150),
  };
}

export function resolveElementSettings(
  config: LiquidGlassConfig,
  elementId: GlassElementId
): { settings: GlassSurfaceSettings; isOverridden: boolean } {
  const global = sanitizeGlassSettings(config.global, DEFAULT_GLASS_SETTINGS);
  const ov = config.overrides?.[elementId];
  if (!ov || ov.inherit) {
    return { settings: global, isOverridden: false };
  }
  return {
    settings: sanitizeGlassSettings({ ...global, ...ov, motionIntensity: global.motionIntensity }, global),
    isOverridden: true,
  };
}

let cachedBackdropSvgSupport: boolean | null = null;

/**
 * Checks whether the current browser engine accepts SVG filter `url(#id)` inside CSS
 * `backdrop-filter`. Chromium/Edge support it; Firefox and Safari/WebKit reject the
 * whole declaration if `url(#...)` is included alongside `blur(...)`, losing glass blur.
 */
export function supportsBackdropSvgUrl(): boolean {
  if (cachedBackdropSvgSupport !== null) return cachedBackdropSvgSupport;
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') {
    cachedBackdropSvgSupport = false;
    return false;
  }
  cachedBackdropSvgSupport =
    CSS.supports('backdrop-filter', 'blur(2px) url(#lg-refract-test)') ||
    CSS.supports('-webkit-backdrop-filter', 'blur(2px) url(#lg-refract-test)');
  return cachedBackdropSvgSupport;
}

export function computeRefractionScale(settings: GlassSurfaceSettings): number {
  if (!settings.enabled || settings.material === 'solid' || settings.refraction <= 0 || settings.intensity <= 0) {
    return 0;
  }
  const intensityFactor = 0.25 + 0.75 * (settings.intensity / 100);
  return Math.round((settings.refraction / 100) * 14 * intensityFactor);
}

export function buildGlassSurfaceVars(
  settings: GlassSurfaceSettings,
  isLightCanvas: boolean,
  role: GlassSurfaceRole = 'chrome'
): {
  cssVars: Record<string, string>;
  refractionScale: number;
  forcesDarkInk: boolean;
} {
  const isGlassActive = settings.enabled && settings.material !== 'solid';
  const intensityScale = isGlassActive ? 0.25 + 0.75 * (settings.intensity / 100) : 0;

  // Smoked glass is always dark neutral obsidian even over light canvas surfaces.
  // Frosted & Clear stay dark neutral on dark surfaces, crisp neutral white/gray on light surfaces.
  const isDarkGlass =
    settings.material === 'smoked'
      ? true
      : !isLightCanvas;

  // Base fill opacity derived from Transparency slider (0% transparency -> ~0.96 opaque, 92% transparency -> 0.08 crystal)
  let fillAlpha = 1;
  if (isGlassActive) {
    const rawAlpha = 1 - (settings.transparency / 100) * 0.92;
    const roleBoost = role === 'modal' ? 0.16 : role === 'elevated' ? 0.09 : role === 'card' ? 0.06 : 0;
    fillAlpha = clampNum(rawAlpha + roleBoost, 0.08, 0.96);
    if (isDarkGlass && isLightCanvas) {
      // Keep dark/smoked obsidian glass rich and deep over bright paper canvases
      fillAlpha = clampNum(Math.max(fillAlpha + 0.12, 0.82), 0.82, 0.97);
    }
    if (role === 'modal') {
      // Keep dense controls inside modals/drawers crisp even under Clear transparency
      fillAlpha = Math.max(fillAlpha, isDarkGlass ? 0.78 : 0.84);
    }
  } else {
    fillAlpha = role === 'card' ? 0.99 : 0.98;
  }

  // Strictly neutral black / white / gray RGB bases (zero hue tint, zero gradients)
  const baseRgb =
    settings.material === 'smoked'
      ? '10, 10, 12'
      : isDarkGlass
      ? role === 'modal' || role === 'elevated'
        ? '20, 20, 23'
        : '16, 16, 19'
      : settings.material === 'clear'
      ? '255, 255, 255'
      : '248, 248, 250';

  const bg = `rgba(${baseRgb}, ${fillAlpha.toFixed(3)})`;
  const elevatedBg = `rgba(${baseRgb}, ${clampNum(fillAlpha + 0.08, 0.16, 0.98).toFixed(3)})`;

  // Blur & optical backdrop filter
  let effectiveBlur = isGlassActive ? Math.round(settings.blur * intensityScale) : 0;
  if (isGlassActive && role === 'modal') {
    effectiveBlur = Math.max(effectiveBlur, 16);
  }
  const refractionScale = computeRefractionScale(settings);
  const filterParts: string[] = [];
  if (effectiveBlur > 0) {
    filterParts.push(`blur(${effectiveBlur}px)`);
  }
  if (isGlassActive && (settings.reflection > 0 || settings.intensity > 0)) {
    const contrastBoost = 1 + 0.04 * intensityScale;
    const brightnessAdjust = isDarkGlass ? 1.02 : 1.01;
    filterParts.push(`contrast(${contrastBoost.toFixed(2)}) brightness(${brightnessAdjust.toFixed(2)})`);
  }
  if (refractionScale > 0 && supportsBackdropSvgUrl()) {
    filterParts.push(`url(#lg-refract-${refractionScale})`);
  }
  const backdropValue = filterParts.length > 0 ? filterParts.join(' ') : 'none';

  // Neutral border visibility (pure white alpha on dark glass, pure black/neutral gray on light glass)
  const borderWeight = settings.borderVisibility / 100;
  const borderAlpha = isDarkGlass
    ? clampNum(0.03 + borderWeight * 0.24, 0.02, 0.34)
    : clampNum(0.04 + borderWeight * 0.22, 0.03, 0.32);
  const borderHoverAlpha = clampNum(borderAlpha + 0.12, 0.08, 0.46);
  const borderColor = isDarkGlass
    ? `rgba(255, 255, 255, ${borderAlpha.toFixed(3)})`
    : `rgba(0, 0, 0, ${borderAlpha.toFixed(3)})`;
  const borderHoverColor = isDarkGlass
    ? `rgba(255, 255, 255, ${borderHoverAlpha.toFixed(3)})`
    : `rgba(0, 0, 0, ${borderHoverAlpha.toFixed(3)})`;

  // Layered neutral light reflections (no gradients — multi-layer crisp inset shadows)
  const refFactor = isGlassActive
    ? (settings.reflection / 100) * intensityScale
    : (settings.reflection / 100) * 0.22;

  const topSpecularAlpha = isDarkGlass
    ? clampNum(refFactor * 0.34, 0, 0.42)
    : clampNum(refFactor * 0.85, 0, 0.92);
  const innerRimAlpha = isDarkGlass
    ? clampNum(refFactor * 0.12, 0, 0.18)
    : clampNum(refFactor * 0.48, 0, 0.58);
  const bottomBounceAlpha = isDarkGlass
    ? clampNum(refFactor * 0.42, 0, 0.5)
    : clampNum(refFactor * 0.09, 0, 0.14);

  const highlightLayers = [
    topSpecularAlpha > 0.005 ? `inset 0 1px 0 rgba(255, 255, 255, ${topSpecularAlpha.toFixed(3)})` : '',
    innerRimAlpha > 0.005 ? `inset 0 0 0 1px rgba(255, 255, 255, ${innerRimAlpha.toFixed(3)})` : '',
    bottomBounceAlpha > 0.005 ? `inset 0 -1px 0 rgba(0, 0, 0, ${bottomBounceAlpha.toFixed(3)})` : '',
  ].filter(Boolean);

  // Depth & floating shadows (neutral black alpha only)
  const depthFactor = settings.depth / 100;
  const roleShadowMult = role === 'modal' ? 1.35 : role === 'elevated' ? 1.15 : role === 'card' ? 0.9 : 1;
  const dropNearAlpha = clampNum(depthFactor * (isDarkGlass ? 0.42 : 0.12) * roleShadowMult, 0, 0.65);
  const dropFarAlpha = clampNum(depthFactor * (isDarkGlass ? 0.64 : 0.20) * roleShadowMult, 0, 0.82);
  const dropFarBlur = Math.round(14 + depthFactor * 34 * roleShadowMult);
  const dropFarY = Math.round(6 + depthFactor * 18 * roleShadowMult);

  const dropLayers =
    depthFactor > 0.01
      ? [
          `0 2px 8px -1px rgba(0, 0, 0, ${dropNearAlpha.toFixed(3)})`,
          `0 ${dropFarY}px ${dropFarBlur}px -8px rgba(0, 0, 0, ${dropFarAlpha.toFixed(3)})`,
        ]
      : [];

  const combinedShadow = [...dropLayers, ...highlightLayers].join(', ') || 'none';
  const hoverShadow = [
    ...(depthFactor > 0.01
      ? [
          `0 4px 12px -1px rgba(0, 0, 0, ${clampNum(dropNearAlpha + 0.06, 0, 0.72).toFixed(3)})`,
          `0 ${dropFarY + 2}px ${dropFarBlur + 6}px -8px rgba(0, 0, 0, ${clampNum(dropFarAlpha + 0.08, 0, 0.88).toFixed(3)})`,
        ]
      : []),
    ...highlightLayers,
  ].join(', ') || 'none';

  // Radius mapping by role so overall silhouette scales smoothly
  const radiusPx =
    role === 'modal'
      ? Math.min(28, Math.round(settings.cornerRadius + 4))
      : role === 'card'
      ? Math.min(24, Math.round(settings.cornerRadius))
      : Math.round(settings.cornerRadius);

  const cssVars: Record<string, string> = {
    '--glass-bg': bg,
    '--glass-elevated-bg': elevatedBg,
    '--glass-border': borderColor,
    '--glass-border-hover': borderHoverColor,
    '--glass-shadow': combinedShadow,
    '--glass-shadow-hover': hoverShadow,
    '--glass-backdrop': backdropValue,
    '--glass-radius': `${radiusPx}px`,
    '--ui-chrome-bg': bg,
    '--ui-chrome-elevated': elevatedBg,
    '--ui-chrome-border': borderColor,
    '--ui-chrome-border-strong': borderHoverColor,
    '--ui-shadow-chrome': combinedShadow,
    '--ui-shadow-popover': hoverShadow,
    '--card-bg': bg,
    '--card-border': borderColor,
    '--card-border-hover': borderHoverColor,
    '--card-shadow': combinedShadow,
    '--modal-bg': elevatedBg,
  };

  // Smoked glass (dark translucent) or dark glass over light canvas enforces legible monochrome ink
  if (isDarkGlass && isLightCanvas) {
    Object.assign(cssVars, {
      '--ui-text-primary': '#ffffff',
      '--ui-text-secondary': '#e4e4e7',
      '--ui-text-muted': '#c4c4cc',
      '--ui-text-subtle': '#a1a1aa',
      '--ui-text-placeholder': '#8c8c96',
      '--ui-pill-active-bg': '#f4f4f5',
      '--ui-pill-active-text': '#18181b',
      '--ui-accent-text': '#93c5fd',
      '--ui-accent-soft': 'rgba(96, 165, 250, 0.20)',
      '--ui-accent-soft-hover': 'rgba(96, 165, 250, 0.30)',
      '--ui-accent-border': 'rgba(96, 165, 250, 0.45)',
      '--ui-danger-bg': 'rgba(244, 63, 94, 0.18)',
      '--ui-danger-border': 'rgba(244, 63, 94, 0.42)',
      '--ui-danger-text': '#fda4af',
      '--ui-warning-bg': 'rgba(245, 158, 11, 0.18)',
      '--ui-warning-border': 'rgba(245, 158, 11, 0.42)',
      '--ui-warning-text': '#fcd34d',
      '--ui-success-text': '#34d399',
      '--ui-chrome-hover': 'rgba(255, 255, 255, 0.10)',
      '--ui-chrome-active': 'rgba(255, 255, 255, 0.16)',
      '--ui-divider': 'rgba(255, 255, 255, 0.14)',
      '--ui-badge-bg': 'rgba(255, 255, 255, 0.09)',
      '--ui-badge-border': 'rgba(255, 255, 255, 0.16)',
      '--ui-input-bg': 'rgba(0, 0, 0, 0.38)',
      '--ui-input-border': 'rgba(255, 255, 255, 0.18)',
      '--card-header-bg': 'rgba(0, 0, 0, 0.30)',
      '--modal-item-bg': 'rgba(255, 255, 255, 0.05)',
      '--modal-item-hover': 'rgba(255, 255, 255, 0.10)',
      '--modal-header-bg': 'rgba(14, 14, 17, 0.94)',
      '--modal-subbar-bg': 'rgba(10, 10, 13, 0.88)',
    });
  } else if (!isDarkGlass) {
    // High-clarity neutral white/gray ink on light glass
    Object.assign(cssVars, {
      '--ui-chrome-hover': 'rgba(0, 0, 0, 0.06)',
      '--ui-chrome-active': 'rgba(0, 0, 0, 0.10)',
      '--ui-divider': 'rgba(0, 0, 0, 0.10)',
      '--ui-badge-bg': 'rgba(0, 0, 0, 0.05)',
      '--ui-badge-border': 'rgba(0, 0, 0, 0.11)',
      '--modal-header-bg': `rgba(246, 246, 248, ${clampNum(fillAlpha + 0.12, 0.55, 0.96).toFixed(3)})`,
      '--modal-subbar-bg': `rgba(240, 240, 244, ${clampNum(fillAlpha + 0.08, 0.48, 0.94).toFixed(3)})`,
    });
  }

  return {
    cssVars,
    refractionScale,
    forcesDarkInk: !isDarkGlass,
  };
}
