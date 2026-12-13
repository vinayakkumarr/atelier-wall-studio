import React, { useState, useEffect, useMemo } from 'react';
import { X, RotateCcw, Check } from 'lucide-react';
import {
  type GlassElementId,
  type GlassMaterial,
  type GlassSurfaceSettings,
  GLASS_MATERIAL_PRESETS,
  GLASS_ELEMENT_META,
  resolveElementSettings,
  buildGlassSurfaceVars,
} from '../constants/glass';
import { useLiquidGlass, useGlassSurface } from '../context/LiquidGlassContext';
import { useAdaptiveTheme } from '../context/AdaptiveThemeContext';
import { usePresence } from '../hooks/usePresence';
import { GlassMark } from './icons/StudioMarks';

interface AppearanceStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface StudioSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  hint?: string;
  disabled?: boolean;
  onChange: (next: number) => void;
}

const StudioSlider: React.FC<StudioSliderProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  hint,
  disabled = false,
  onChange,
}) => (
  <div className={`space-y-1.5 ${disabled ? 'opacity-45 pointer-events-none' : ''}`}>
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <label htmlFor={id} className="font-sans font-medium text-[var(--ui-text-secondary)]">
        {label}
        {hint && (
          <span className="ml-1.5 font-mono text-[10px] text-[var(--ui-text-muted)]">
            {hint}
          </span>
        )}
      </label>
      <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--ui-text-primary)] px-1.5 py-0.5 rounded bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)]">
        {value}
        {unit}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-1.5 rounded-full cursor-pointer accent-[var(--ui-text-primary)] bg-[var(--ui-chrome-border-strong)]"
    />
  </div>
);

export const AppearanceStudioModal: React.FC<AppearanceStudioModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    config,
    updateGlobal,
    applyGlobalMaterial,
    setElementInherit,
    updateElementOverride,
    applyElementMaterial,
    resetElementOverride,
    resetAll,
  } = useLiquidGlass();
  const { isLight: canvasIsLight } = useAdaptiveTheme();

  const [selectedScope, setSelectedScope] = useState<'global' | GlassElementId>('global');
  const [previewSurface, setPreviewSurface] = useState<'auto' | 'grid' | 'dark' | 'light'>('auto');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const { shouldRender, isExiting } = usePresence(isOpen, 165);
  const { style: modalGlassStyle } = useGlassSurface('overlays', 'modal');

  const isGlobalScope = selectedScope === 'global';
  const activeElementMeta = !isGlobalScope
    ? GLASS_ELEMENT_META.find((m) => m.id === selectedScope) || GLASS_ELEMENT_META[0]
    : null;

  const resolvedScope = useMemo(() => {
    if (isGlobalScope) {
      return { settings: config.global, isOverridden: false };
    }
    return resolveElementSettings(config, selectedScope);
  }, [config, isGlobalScope, selectedScope]);

  const activeSettings = resolvedScope.settings;
  const isInheriting = !isGlobalScope && !resolvedScope.isOverridden;

  const previewIsLight =
    previewSurface === 'light'
      ? true
      : previewSurface === 'dark' || previewSurface === 'grid'
      ? false
      : canvasIsLight;

  const previewRole = activeElementMeta ? activeElementMeta.defaultRole : 'chrome';
  const previewTokens = useMemo(
    () => buildGlassSurfaceVars(activeSettings, previewIsLight, previewRole),
    [activeSettings, previewIsLight, previewRole]
  );

  const overrideCount = Object.values(config.overrides).filter(
    (ov) => ov && ov.inherit === false
  ).length;

  const handleSettingChange = (patch: Partial<GlassSurfaceSettings>) => {
    if (isGlobalScope) {
      updateGlobal(patch);
    } else {
      updateElementOverride(selectedScope, patch);
    }
  };

  const handleMaterialSelect = (material: GlassMaterial) => {
    if (isGlobalScope) {
      applyGlobalMaterial(material);
    } else {
      applyElementMaterial(selectedScope, material);
    }
  };

  if (!shouldRender) return null;

  const isGlassActive = activeSettings.enabled && activeSettings.material !== 'solid';
  const motionLabel =
    config.global.motionIntensity === 0
      ? 'Off'
      : config.global.motionIntensity < 70
      ? 'Subtle'
      : config.global.motionIntensity <= 115
      ? 'Smooth'
      : 'Expressive';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Appearance Studio · Liquid Glass"
      className={`fixed inset-0 z-50 bg-black/20 flex items-end sm:items-stretch justify-center sm:justify-end p-2 sm:p-4 select-none ${
        isExiting ? 'modal-backdrop-exit pointer-events-none' : 'modal-backdrop-animate'
      }`}
      onClick={onClose}
    >
      <div
        style={modalGlassStyle}
        className={`ui-glass-modal ui-glass-radius w-full sm:w-[448px] max-w-full border overflow-hidden flex flex-col max-h-[90dvh] sm:max-h-full ${
          isExiting ? 'drawer-right-exit' : 'drawer-right-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--ui-divider)] flex items-center justify-between bg-[var(--modal-header-bg)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[var(--ui-badge-bg)] border border-[var(--ui-badge-border)] flex items-center justify-center text-[var(--ui-text-primary)] shrink-0">
              <GlassMark size={14} />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-mono font-bold tracking-wider uppercase text-[var(--ui-text-primary)] truncate">
                Appearance Studio
              </h2>
              <p className="text-[11px] text-[var(--ui-text-muted)] mt-0.5 truncate">
                Neutral Liquid Glass material & optical controls
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Appearance Studio"
            className="btn-tactile p-1.5 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scope Selector: Global vs Individual Elements */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--ui-divider)] bg-[var(--modal-subbar-bg)] space-y-2 shrink-0">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--ui-text-muted)]">
            <span>Target Surface</span>
            {overrideCount > 0 && (
              <span className="text-[var(--ui-text-secondary)]">
                {overrideCount} custom {overrideCount === 1 ? 'override' : 'overrides'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedScope('global')}
              className={`btn-pill-tactile px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap border transition-all shrink-0 ${
                selectedScope === 'global'
                  ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] border-transparent font-semibold shadow-sm'
                  : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:border-[var(--ui-chrome-border-strong)]'
              }`}
            >
              Global
            </button>

            {GLASS_ELEMENT_META.map((meta) => {
              const hasOverride =
                config.overrides[meta.id] && config.overrides[meta.id]?.inherit === false;
              const isSelected = selectedScope === meta.id;
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => setSelectedScope(meta.id)}
                  className={`btn-pill-tactile flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap border transition-all shrink-0 ${
                    isSelected
                      ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] border-transparent font-semibold shadow-sm'
                      : 'bg-[var(--modal-item-bg)] border-[var(--ui-chrome-border)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] hover:border-[var(--ui-chrome-border-strong)]'
                  }`}
                  title={meta.label}
                >
                  <span>{meta.shortLabel}</span>
                  {hasOverride && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-[var(--ui-pill-active-text)]' : 'bg-[var(--ui-accent)]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Scrollable Studio Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Live Monochrome Preview Stage */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--ui-text-muted)]">
              <span>Live Material Preview · {isGlobalScope ? 'Global' : activeElementMeta?.shortLabel}</span>
              <div className="flex items-center gap-1">
                {(['auto', 'grid', 'dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPreviewSurface(mode)}
                    className={`px-1.5 py-0.5 rounded text-[9px] uppercase transition-colors ${
                      previewSurface === mode
                        ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-semibold'
                        : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div
              data-testid="appearance-live-preview"
              className="relative h-28 rounded-xl overflow-hidden border border-[var(--ui-chrome-border)] flex items-center justify-center p-3"
              style={{
                backgroundColor: previewIsLight ? '#e8e8ec' : '#0b0b0e',
              }}
            >
              {/* Crisp Monochrome Geometric Backdrop Details (for visible blur & refraction) */}
              <svg
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <defs>
                  <pattern id="lg-preview-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path
                      d="M 20 0 L 0 0 0 20"
                      fill="none"
                      stroke={previewIsLight ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.08)'}
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#lg-preview-grid)" />
                <circle
                  cx="24%"
                  cy="52%"
                  r="26"
                  fill={previewIsLight ? '#18181b' : '#f4f4f5'}
                  fillOpacity={previewIsLight ? 0.18 : 0.16}
                />
                <rect
                  x="56%"
                  y="24%"
                  width="96"
                  height="52"
                  rx="8"
                  fill={previewIsLight ? '#27272a' : '#e4e4e7'}
                  fillOpacity={previewIsLight ? 0.14 : 0.14}
                />
                <line
                  x1="10%"
                  y1="72%"
                  x2="90%"
                  y2="34%"
                  stroke={previewIsLight ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.22)'}
                  strokeWidth="2"
                />
              </svg>

              {/* Live Specimen Glass Bar rendered with exact current tokens */}
              <div
                style={previewTokens.cssVars as React.CSSProperties}
                className="relative z-10 ui-chrome ui-glass-radius px-3.5 py-2.5 border flex items-center justify-between gap-3 w-full max-w-[330px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-md border border-[var(--ui-divider)] bg-[var(--ui-badge-bg)] flex items-center justify-center shrink-0">
                    <GlassMark size={12} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-sans font-semibold text-[var(--ui-text-primary)] truncate">
                      {GLASS_MATERIAL_PRESETS[activeSettings.material].label} Glass
                    </div>
                    <div className="text-[10px] font-mono text-[var(--ui-text-muted)] truncate">
                      {activeSettings.enabled && activeSettings.material !== 'solid'
                        ? `${activeSettings.blur}px blur · ${activeSettings.transparency}% clear`
                        : 'Opaque neutral surface'}
                    </div>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono border border-[var(--ui-badge-border)] bg-[var(--ui-badge-bg)] text-[var(--ui-text-primary)] shrink-0">
                  {activeSettings.cornerRadius}px
                </span>
              </div>
            </div>
          </div>

          {/* Element Override Controls when inspecting a specific element */}
          {!isGlobalScope && activeElementMeta && (
            <div className="p-3 rounded-xl border border-[var(--ui-chrome-border)] bg-[var(--modal-item-bg)] space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-sans font-semibold text-[var(--ui-text-primary)]">
                    {activeElementMeta.label}
                  </div>
                  <div className="text-[11px] text-[var(--ui-text-muted)] mt-0.5">
                    {activeElementMeta.description}
                  </div>
                </div>
                {!isInheriting && (
                  <button
                    type="button"
                    onClick={() => resetElementOverride(activeElementMeta.id)}
                    className="btn-tactile flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--ui-chrome-border)] hover:border-[var(--ui-chrome-border-strong)] bg-[var(--ui-badge-bg)] text-[10px] font-mono text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] shrink-0"
                  >
                    <RotateCcw size={10} />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg border border-[var(--ui-chrome-border)] bg-[var(--modal-subbar-bg)] text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setElementInherit(activeElementMeta.id, true)}
                  className={`py-1 px-2 rounded-md transition-all ${
                    isInheriting
                      ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-semibold shadow-sm'
                      : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]'
                  }`}
                >
                  Inherit Global
                </button>
                <button
                  type="button"
                  onClick={() => setElementInherit(activeElementMeta.id, false)}
                  className={`py-1 px-2 rounded-md transition-all ${
                    !isInheriting
                      ? 'bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] font-semibold shadow-sm'
                      : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)]'
                  }`}
                >
                  Custom Override
                </button>
              </div>
            </div>
          )}

          {/* Enable / Disable Glass Effect Toggle */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--ui-chrome-border)] bg-[var(--modal-item-bg)]">
            <div>
              <div className="text-xs font-sans font-semibold text-[var(--ui-text-primary)]">
                Liquid Glass Effect
              </div>
              <div className="text-[11px] text-[var(--ui-text-muted)]">
                {activeSettings.enabled
                  ? 'Optical blur, depth & edge reflections active'
                  : 'Clean opaque neutral finish (glass disabled)'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={activeSettings.enabled}
              aria-label="Enable Liquid Glass"
              onClick={() => handleSettingChange({ enabled: !activeSettings.enabled })}
              className={`btn-tactile relative w-10 h-5.5 rounded-full border transition-colors shrink-0 ${
                activeSettings.enabled
                  ? 'bg-[var(--ui-pill-active-bg)] border-transparent'
                  : 'bg-[var(--ui-badge-bg)] border-[var(--ui-chrome-border-strong)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full transition-transform duration-150 ${
                  activeSettings.enabled
                    ? 'translate-x-5 bg-[var(--ui-pill-active-text)]'
                    : 'translate-x-0.5 bg-[var(--ui-text-muted)]'
                }`}
              />
            </button>
          </div>

          {/* 4 Glass Materials */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ui-text-muted)]">
              Glass Material
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(Object.keys(GLASS_MATERIAL_PRESETS) as GlassMaterial[]).map((matKey) => {
                const preset = GLASS_MATERIAL_PRESETS[matKey];
                const isSelected = activeSettings.material === matKey;
                return (
                  <button
                    key={matKey}
                    type="button"
                    onClick={() => handleMaterialSelect(matKey)}
                    className={`btn-tactile p-2 rounded-xl border text-left transition-all flex flex-col justify-between gap-1 ${
                      isSelected
                        ? 'border-[var(--ui-text-primary)] bg-[var(--ui-chrome-active)]'
                        : 'border-[var(--ui-chrome-border)] bg-[var(--modal-item-bg)] hover:border-[var(--ui-chrome-border-strong)] hover:bg-[var(--modal-item-hover)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-sans font-semibold text-[var(--ui-text-primary)]">
                        {preset.label}
                      </span>
                      {isSelected && <Check size={11} className="text-[var(--ui-text-primary)]" />}
                    </div>
                    <span className="text-[9.5px] leading-tight text-[var(--ui-text-muted)]">
                      {preset.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fine-Grain Optical Controls */}
          <div className="space-y-3 pt-1 border-t border-[var(--ui-divider)]">
            <StudioSlider
              id="lg-intensity"
              label="Glass Intensity"
              value={activeSettings.intensity}
              min={0}
              max={100}
              unit="%"
              disabled={!isGlassActive}
              onChange={(intensity) => handleSettingChange({ intensity })}
            />
            <StudioSlider
              id="lg-blur"
              label="Background Blur"
              value={activeSettings.blur}
              min={0}
              max={36}
              unit="px"
              disabled={!isGlassActive}
              onChange={(blur) => handleSettingChange({ blur })}
            />
            <StudioSlider
              id="lg-transparency"
              label="Transparency"
              value={activeSettings.transparency}
              min={0}
              max={92}
              unit="%"
              disabled={!isGlassActive}
              onChange={(transparency) => handleSettingChange({ transparency })}
            />
            <StudioSlider
              id="lg-reflection"
              label="Reflection Intensity"
              value={activeSettings.reflection}
              min={0}
              max={100}
              unit="%"
              onChange={(reflection) => handleSettingChange({ reflection })}
            />
            <StudioSlider
              id="lg-refraction"
              label="Refraction Intensity"
              value={activeSettings.refraction}
              min={0}
              max={100}
              unit="%"
              disabled={!isGlassActive}
              onChange={(refraction) => handleSettingChange({ refraction })}
            />
            <StudioSlider
              id="lg-depth"
              label="Depth & Shadow"
              value={activeSettings.depth}
              min={0}
              max={100}
              unit="%"
              onChange={(depth) => handleSettingChange({ depth })}
            />
            <StudioSlider
              id="lg-border"
              label="Border Visibility"
              value={activeSettings.borderVisibility}
              min={0}
              max={100}
              unit="%"
              onChange={(borderVisibility) => handleSettingChange({ borderVisibility })}
            />
            <StudioSlider
              id="lg-radius"
              label="Corner Radius"
              value={activeSettings.cornerRadius}
              min={4}
              max={24}
              unit="px"
              onChange={(cornerRadius) => handleSettingChange({ cornerRadius })}
            />
            <StudioSlider
              id="lg-motion"
              label="Motion Intensity"
              hint={motionLabel}
              value={config.global.motionIntensity}
              min={0}
              max={150}
              step={5}
              unit="%"
              onChange={(motionIntensity) => updateGlobal({ motionIntensity })}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[var(--ui-divider)] bg-[var(--modal-header-bg)] flex items-center justify-between gap-2 text-[11px] font-mono shrink-0">
          <button
            type="button"
            onClick={resetAll}
            className="btn-tactile flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--ui-chrome-border)] hover:border-[var(--ui-chrome-border-strong)] bg-[var(--ui-badge-bg)] text-[var(--ui-text-secondary)] hover:text-[var(--ui-text-primary)] transition-colors"
          >
            <RotateCcw size={11} />
            <span>Reset Defaults</span>
          </button>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline text-[10px] text-[var(--ui-text-muted)]">
              Saved locally
            </span>
            <button
              type="button"
              onClick={onClose}
              className="btn-tactile px-3.5 py-1 rounded-lg bg-[var(--ui-pill-active-bg)] text-[var(--ui-pill-active-text)] hover:opacity-90 font-semibold transition-all"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
