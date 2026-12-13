import React, { useEffect, useRef, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { useGlassSurface } from '../../context/LiquidGlassContext';
import { usePresence } from '../../hooks/usePresence';

interface HsvColor {
  h: number; // 0..360
  s: number; // 0..1
  v: number; // 0..1
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function normalizeHex(input: string): string | null {
  const clean = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = clean[0] + clean[0];
    const g = clean[1] + clean[1];
    const b = clean[2] + clean[2];
    return `#${r}${g}${b}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean}`.toLowerCase();
  }
  return null;
}

function hexToHsv(hex: string): HsvColor {
  const normalized = normalizeHex(hex) || '#f4f4f5';
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hh < 60) [rp, gp, bp] = [c, x, 0];
  else if (hh < 120) [rp, gp, bp] = [x, c, 0];
  else if (hh < 180) [rp, gp, bp] = [0, c, x];
  else if (hh < 240) [rp, gp, bp] = [0, x, c];
  else if (hh < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

function hsvToHex(h: number, s: number, v: number): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  const toHex = (n: number) => clamp(n, 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

interface ColorWheelPopoverProps {
  isOpen: boolean;
  color: string;
  onChangeColor: (hex: string) => void;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  align?: 'left' | 'right';
  inline?: boolean;
}

const WHEEL_SIZE = 168;

export const ColorWheelPopover: React.FC<ColorWheelPopoverProps> = ({
  isOpen,
  color,
  onChangeColor,
  onClose,
  triggerRef,
  align = 'left',
  inline = false,
}) => {
  const { style: glassStyle } = useGlassSurface('overlays', 'elevated');
  const { shouldRender, isExiting } = usePresence(isOpen, 150);

  const [pickerState, setPickerState] = useState<{
    syncedColor: string;
    hsv: HsvColor;
    hexInput: string;
  }>(() => ({
    syncedColor: color,
    hsv: hexToHsv(color),
    hexInput: color.toUpperCase(),
  }));

  if (color.toLowerCase() !== pickerState.syncedColor.toLowerCase()) {
    setPickerState({
      syncedColor: color,
      hsv: hexToHsv(color),
      hexInput: color.toUpperCase(),
    });
  }

  const popoverRef = useRef<HTMLDivElement>(null);
  const wheelCanvasRef = useRef<HTMLCanvasElement>(null);
  const brightnessTrackRef = useRef<HTMLDivElement>(null);

  // Render polar hue/saturation spectrum onto canvas once mounted
  useEffect(() => {
    if (!shouldRender) return;
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxSize = Math.round(WHEEL_SIZE * dpr);
    canvas.width = pxSize;
    canvas.height = pxSize;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(pxSize, pxSize);
    const data = img.data;
    const cx = pxSize / 2;
    const cy = pxSize / 2;
    const radius = pxSize / 2 - 1.5 * dpr;

    for (let y = 0; y < pxSize; y++) {
      for (let x = 0; x < pxSize; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        const idx = (y * pxSize + x) * 4;

        if (dist > radius + 1.2 * dpr) {
          data[idx + 3] = 0;
          continue;
        }

        const sat = clamp(dist / radius, 0, 1);
        let hue = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (hue < 0) hue += 360;

        const { r, g, b } = hsvToRgb(hue, sat, 1);
        const edgeAlpha = clamp((radius + 1.2 * dpr - dist) / (1.2 * dpr), 0, 1);

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = Math.round(edgeAlpha * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
  }, [shouldRender]);

  // Close on outside click or Escape (capture Escape so Draw Mode stays active)
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };

    window.addEventListener('pointerdown', handlePointerDownOutside, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDownOutside, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!shouldRender) return null;

  const commitHsv = (nextHsv: HsvColor) => {
    const nextHex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    setPickerState({
      syncedColor: nextHex,
      hsv: nextHsv,
      hexInput: nextHex.toUpperCase(),
    });
    onChangeColor(nextHex);
  };

  const updateWheelFromClient = (clientX: number, clientY: number) => {
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width / 2 - 2;

    const dx = clientX - cx;
    const dy = clientY - cy;
    let hue = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (hue < 0) hue += 360;
    const sat = clamp(Math.hypot(dx, dy) / Math.max(1, radius), 0, 1);

    commitHsv({ h: hue, s: sat, v: pickerState.hsv.v });
  };

  const updateBrightnessFromClient = (clientX: number) => {
    const track = brightnessTrackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const nextV = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    commitHsv({ ...pickerState.hsv, v: nextV });
  };

  const handleHexInputChange = (val: string) => {
    setPickerState((prev) => ({ ...prev, hexInput: val }));
    const parsed = normalizeHex(val);
    if (parsed) {
      const nextHsv = hexToHsv(parsed);
      setPickerState({
        syncedColor: parsed,
        hsv: nextHsv,
        hexInput: val.toUpperCase(),
      });
      onChangeColor(parsed);
    }
  };

  const { hsv } = pickerState;
  const activeHex = hsvToHex(hsv.h, hsv.s, hsv.v);
  const fullBrightnessHex = hsvToHex(hsv.h, hsv.s, 1);

  // Thumb position in 168px CSS box
  const wheelRadius = WHEEL_SIZE / 2 - 2;
  const rad = (hsv.h * Math.PI) / 180;
  const thumbX = WHEEL_SIZE / 2 + Math.cos(rad) * hsv.s * wheelRadius;
  const thumbY = WHEEL_SIZE / 2 + Math.sin(rad) * hsv.s * wheelRadius;

  return (
    <div
      ref={popoverRef}
      data-testid="color-wheel-popover"
      role="dialog"
      aria-label="Color Wheel"
      style={glassStyle}
      className={
        inline
          ? `relative mt-2 w-full rounded-xl bg-[var(--modal-header-bg)] border border-[var(--ui-chrome-border-strong)] p-3 flex flex-col gap-3 select-none ${
              isExiting ? 'modal-card-exit pointer-events-none' : 'modal-card-animate'
            }`
          : `absolute top-full ${
              align === 'right' ? 'right-0' : 'left-0 sm:left-2'
            } mt-2 z-50 w-[224px] ui-elevated ui-glass-radius border p-3 flex flex-col gap-3 select-none ${
              isExiting ? 'modal-card-exit pointer-events-none' : 'modal-card-animate'
            }`
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ui-text-muted)]">
          Color Spectrum
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close color wheel"
          className="p-1 rounded-md text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
        >
          <X size={12} />
        </button>
      </div>

      {/* Polar Hue & Saturation Canvas Wheel */}
      <div className="relative mx-auto" style={{ width: WHEEL_SIZE, height: WHEEL_SIZE }}>
        <canvas
          ref={wheelCanvasRef}
          data-testid="color-wheel-canvas"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            updateWheelFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.buttons !== 1 && e.pointerType === 'mouse') return;
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            updateWheelFromClient(e.clientX, e.clientY);
          }}
          style={{ width: WHEEL_SIZE, height: WHEEL_SIZE, touchAction: 'none' }}
          className="block rounded-full cursor-crosshair shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]"
        />

        {/* Wheel Target Thumb */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.4)]"
          style={{
            left: thumbX,
            top: thumbY,
            transform: 'translate(-50%, -50%)',
            backgroundColor: fullBrightnessHex,
          }}
        />
      </div>

      {/* Brightness / Value Track */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between font-mono text-[10px] text-[var(--ui-text-muted)]">
          <span className="uppercase tracking-wider">Brightness</span>
          <span className="text-[var(--ui-text-primary)]">{Math.round(hsv.v * 100)}%</span>
        </div>
        <div
          ref={brightnessTrackRef}
          data-testid="color-wheel-brightness"
          role="slider"
          aria-label="Color brightness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(hsv.v * 100)}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            updateBrightnessFromClient(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            updateBrightnessFromClient(e.clientX);
          }}
          style={{
            background: `linear-gradient(to right, #000000 0%, ${fullBrightnessHex} 100%)`,
            touchAction: 'none',
          }}
          className="relative h-3.5 rounded-full border border-[var(--ui-divider-strong)] cursor-pointer"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
            style={{
              left: `${clamp(hsv.v * 100, 0, 100)}%`,
              transform: 'translate(-50%, -50%)',
              backgroundColor: activeHex,
            }}
          />
        </div>
      </div>

      {/* Live Preview + Editable Hex Input */}
      <div className="flex items-center gap-2 pt-1 border-t border-[var(--ui-divider)]">
        <div
          className="w-6 h-6 rounded-lg border border-[var(--ui-divider-strong)] flex-shrink-0 shadow-inner"
          style={{ backgroundColor: activeHex }}
          title={activeHex.toUpperCase()}
        />
        <input
          type="text"
          data-testid="color-wheel-hex-input"
          aria-label="Hex color value"
          value={pickerState.hexInput}
          onChange={(e) => handleHexInputChange(e.target.value)}
          onBlur={() =>
            setPickerState((prev) => ({
              ...prev,
              hexInput: activeHex.toUpperCase(),
            }))
          }
          maxLength={7}
          spellCheck={false}
          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[var(--ui-input-bg)] border border-[var(--ui-input-border)] text-[var(--ui-text-primary)] font-mono text-[11px] uppercase tracking-wider outline-none focus:border-[var(--ui-text-secondary)]"
        />
        <button
          type="button"
          title="Reset to full brightness & pure white"
          aria-label="Set neutral white"
          onClick={() => commitHsv({ h: hsv.h, s: 0, v: 0.96 })}
          className="p-1.5 rounded-lg text-[var(--ui-text-muted)] hover:text-[var(--ui-text-primary)] hover:bg-[var(--ui-chrome-hover)] transition-colors"
        >
          <RotateCcw size={12} />
        </button>
      </div>
    </div>
  );
};
