import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  type GlassElementId,
  type GlassMaterial,
  type GlassSurfaceRole,
  type GlassSurfaceSettings,
  type ElementGlassOverride,
  type LiquidGlassConfig,
  GLASS_MATERIAL_PRESETS,
  DEFAULT_GLASS_SETTINGS,
  DEFAULT_LIQUID_GLASS_CONFIG,
  GLASS_ELEMENT_META,
  LIQUID_GLASS_STORAGE_KEY,
  sanitizeGlassSettings,
  resolveElementSettings,
  buildGlassSurfaceVars,
  computeRefractionScale,
  supportsBackdropSvgUrl,
} from '../constants/glass';
import { useAdaptiveTheme } from './AdaptiveThemeContext';

interface LiquidGlassContextValue {
  config: LiquidGlassConfig;
  updateGlobal: (patch: Partial<GlassSurfaceSettings>) => void;
  applyGlobalMaterial: (material: GlassMaterial) => void;
  resetGlobal: () => void;
  setElementInherit: (elementId: GlassElementId, inherit: boolean) => void;
  updateElementOverride: (elementId: GlassElementId, patch: Partial<GlassSurfaceSettings>) => void;
  applyElementMaterial: (elementId: GlassElementId, material: GlassMaterial) => void;
  resetElementOverride: (elementId: GlassElementId) => void;
  resetAll: () => void;
  activeRefractionScales: number[];
}

const LiquidGlassContext = createContext<LiquidGlassContextValue>({
  config: DEFAULT_LIQUID_GLASS_CONFIG,
  updateGlobal: () => {},
  applyGlobalMaterial: () => {},
  resetGlobal: () => {},
  setElementInherit: () => {},
  updateElementOverride: () => {},
  applyElementMaterial: () => {},
  resetElementOverride: () => {},
  resetAll: () => {},
  activeRefractionScales: [],
});

function loadStoredConfig(): LiquidGlassConfig {
  if (typeof window === 'undefined') return DEFAULT_LIQUID_GLASS_CONFIG;
  try {
    const raw = window.localStorage.getItem(LIQUID_GLASS_STORAGE_KEY);
    if (!raw) return DEFAULT_LIQUID_GLASS_CONFIG;
    const parsed = JSON.parse(raw) as Partial<LiquidGlassConfig>;
    const global = sanitizeGlassSettings(parsed?.global, DEFAULT_GLASS_SETTINGS);
    const overrides: Partial<Record<GlassElementId, ElementGlassOverride>> = {};
    if (parsed?.overrides && typeof parsed.overrides === 'object') {
      for (const meta of GLASS_ELEMENT_META) {
        const entry = (parsed.overrides as Record<string, ElementGlassOverride | undefined>)[meta.id];
        if (entry && typeof entry === 'object') {
          overrides[meta.id] = {
            ...entry,
            inherit: entry.inherit !== false,
          };
        }
      }
    }
    return { global, overrides };
  } catch {
    return DEFAULT_LIQUID_GLASS_CONFIG;
  }
}

export const LiquidGlassProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<LiquidGlassConfig>(() => loadStoredConfig());

  useEffect(() => {
    try {
      window.localStorage.setItem(LIQUID_GLASS_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [config]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const scale = Math.max(0.01, config.global.motionIntensity / 100);
    document.documentElement.style.setProperty(
      '--lg-motion-scale',
      config.global.motionIntensity === 0 ? '0.001' : scale.toFixed(3)
    );
  }, [config.global.motionIntensity]);

  const updateGlobal = useCallback((patch: Partial<GlassSurfaceSettings>) => {
    setConfig((prev) => ({
      ...prev,
      global: sanitizeGlassSettings({ ...prev.global, ...patch }, DEFAULT_GLASS_SETTINGS),
    }));
  }, []);

  const applyGlobalMaterial = useCallback((material: GlassMaterial) => {
    const preset = GLASS_MATERIAL_PRESETS[material];
    if (!preset) return;
    setConfig((prev) => ({
      ...prev,
      global: sanitizeGlassSettings({
        ...prev.global,
        enabled: material !== 'solid' ? true : prev.global.enabled,
        ...preset.settings,
      }),
    }));
  }, []);

  const resetGlobal = useCallback(() => {
    setConfig((prev) => ({
      ...prev,
      global: { ...DEFAULT_GLASS_SETTINGS },
    }));
  }, []);

  const setElementInherit = useCallback((elementId: GlassElementId, inherit: boolean) => {
    setConfig((prev) => {
      if (inherit) {
        const nextOverrides = { ...prev.overrides };
        delete nextOverrides[elementId];
        return { ...prev, overrides: nextOverrides };
      }
      const existing = prev.overrides[elementId];
      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [elementId]: {
            ...prev.global,
            ...(existing || {}),
            inherit: false,
          },
        },
      };
    });
  }, []);

  const updateElementOverride = useCallback(
    (elementId: GlassElementId, patch: Partial<GlassSurfaceSettings>) => {
      setConfig((prev) => {
        const existing = prev.overrides[elementId];
        const base =
          existing && !existing.inherit
            ? sanitizeGlassSettings({ ...prev.global, ...existing }, prev.global)
            : prev.global;
        const merged = sanitizeGlassSettings({ ...base, ...patch }, prev.global);
        return {
          ...prev,
          overrides: {
            ...prev.overrides,
            [elementId]: {
              ...merged,
              inherit: false,
            },
          },
        };
      });
    },
    []
  );

  const applyElementMaterial = useCallback(
    (elementId: GlassElementId, material: GlassMaterial) => {
      const preset = GLASS_MATERIAL_PRESETS[material];
      if (!preset) return;
      updateElementOverride(elementId, {
        enabled: material !== 'solid' ? true : undefined,
        ...preset.settings,
      });
    },
    [updateElementOverride]
  );

  const resetElementOverride = useCallback((elementId: GlassElementId) => {
    setConfig((prev) => {
      if (!prev.overrides[elementId]) return prev;
      const nextOverrides = { ...prev.overrides };
      delete nextOverrides[elementId];
      return { ...prev, overrides: nextOverrides };
    });
  }, []);

  const resetAll = useCallback(() => {
    setConfig({
      global: { ...DEFAULT_GLASS_SETTINGS },
      overrides: {},
    });
  }, []);

  const activeRefractionScales = useMemo(() => {
    const scales = new Set<number>();
    const gScale = computeRefractionScale(config.global);
    if (gScale > 0) scales.add(gScale);
    for (const meta of GLASS_ELEMENT_META) {
      const { settings } = resolveElementSettings(config, meta.id);
      const s = computeRefractionScale(settings);
      if (s > 0) scales.add(s);
    }
    return Array.from(scales).sort((a, b) => a - b);
  }, [config]);

  const value = useMemo<LiquidGlassContextValue>(
    () => ({
      config,
      updateGlobal,
      applyGlobalMaterial,
      resetGlobal,
      setElementInherit,
      updateElementOverride,
      applyElementMaterial,
      resetElementOverride,
      resetAll,
      activeRefractionScales,
    }),
    [
      config,
      updateGlobal,
      applyGlobalMaterial,
      resetGlobal,
      setElementInherit,
      updateElementOverride,
      applyElementMaterial,
      resetElementOverride,
      resetAll,
      activeRefractionScales,
    ]
  );

  return <LiquidGlassContext.Provider value={value}>{children}</LiquidGlassContext.Provider>;
};

export function useLiquidGlass(): LiquidGlassContextValue {
  return useContext(LiquidGlassContext);
}

/**
 * Resolves the exact neutral Liquid Glass CSS tokens for an element or global scope.
 */
export function useGlassSurface(
  elementId: GlassElementId,
  role: GlassSurfaceRole = 'chrome'
): {
  style: React.CSSProperties;
  settings: GlassSurfaceSettings;
  isOverridden: boolean;
  forcesDarkInk: boolean;
} {
  const { config } = useLiquidGlass();
  const { isLight } = useAdaptiveTheme();

  return useMemo(() => {
    const { settings, isOverridden } = resolveElementSettings(config, elementId);
    const { cssVars, forcesDarkInk } = buildGlassSurfaceVars(settings, isLight, role);
    return {
      style: cssVars as React.CSSProperties,
      settings,
      isOverridden,
      forcesDarkInk,
    };
  }, [config, elementId, isLight, role]);
}

/**
 * Hidden SVG optical refraction filter bank rendered at the app root.
 * Each active quantized displacement scale gets a smooth lens field (zero static noise).
 */
export const LiquidGlassFilterDefs: React.FC = () => {
  const { activeRefractionScales } = useLiquidGlass();
  if (!supportsBackdropSvgUrl() || activeRefractionScales.length === 0) return null;

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none', overflow: 'hidden' }}
    >
      <defs>
        {activeRefractionScales.map((scale) => (
          <filter
            key={scale}
            id={`lg-refract-${scale}`}
            x="-8%"
            y="-8%"
            width="116%"
            height="116%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.012"
              numOctaves="2"
              seed="7"
              result="rawNoise"
            />
            <feGaussianBlur in="rawNoise" stdDeviation="7" edgeMode="duplicate" result="lensField" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="lensField"
              scale={scale}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        ))}
      </defs>
    </svg>
  );
};
