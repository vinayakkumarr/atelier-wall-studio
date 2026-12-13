import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react';
import { RotateCw } from 'lucide-react';
import { useAdaptiveTheme } from '../../context/AdaptiveThemeContext';
import type { HandwritingFontStyle, HandwritingNodeData } from '../../types';
import {
  HANDWRITING_FONTS,
  deterministicJitter,
  type HandwritingFontDefinition,
} from '../../constants/handwriting';

interface OrganicHandwritingTextProps {
  text: string;
  fontDef: HandwritingFontDefinition;
  letterSpacing: number;
}

const OrganicHandwritingText: React.FC<OrganicHandwritingTextProps> = React.memo(
  ({ text, fontDef, letterSpacing }) => {
    const lines = useMemo(() => text.split('\n'), [text]);

    return (
      <>
        {lines.map((line, lineIdx) => {
          if (line.length === 0) {
            return (
              <div key={`line-${lineIdx}`} className="min-h-[1em]">
                {'\u00A0'}
              </div>
            );
          }

          // Split into words and whitespace so browser line-wrapping behaves naturally
          const tokens = line.split(/(\s+)/);
          let runningCharIndex = lineIdx * 137;

          return (
            <div key={`line-${lineIdx}`}>
              {tokens.map((token, tokenIdx) => {
                if (/^\s+$/.test(token)) {
                  runningCharIndex += token.length;
                  return <React.Fragment key={`ws-${lineIdx}-${tokenIdx}`}>{token}</React.Fragment>;
                }

                // Connected scripts (Cursive & Elegant): keep whole words connected so ligatures & joins flow
                if (fontDef.connectedScript) {
                  const seed = lineIdx * 97 + tokenIdx * 31 + token.charCodeAt(0);
                  const dy = deterministicJitter(seed) * fontDef.jitterBaselinePx;
                  const rot = deterministicJitter(seed + 7) * fontDef.jitterRotateDeg;
                  const extraKern = deterministicJitter(seed + 13) * fontDef.jitterKerningPx;
                  runningCharIndex += token.length;

                  return (
                    <span
                      key={`w-${lineIdx}-${tokenIdx}`}
                      style={{
                        display: 'inline-block',
                        transform: `translateY(${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg)`,
                        marginRight: `${extraKern.toFixed(2)}px`,
                      }}
                    >
                      {token}
                    </span>
                  );
                }

                // Printed & Neat/Casual scripts: micro per-character baseline & tilt variation inside non-breaking word wrapper
                const chars = Array.from(token);
                return (
                  <span
                    key={`w-${lineIdx}-${tokenIdx}`}
                    style={{ display: 'inline-block', whiteSpace: 'pre' }}
                  >
                    {chars.map((ch, cIdx) => {
                      const seed = (runningCharIndex++) * 19 + ch.charCodeAt(0) * 7 + cIdx;
                      const dy = deterministicJitter(seed) * fontDef.jitterBaselinePx;
                      const rot = deterministicJitter(seed + 5) * fontDef.jitterRotateDeg;
                      const extraKern =
                        letterSpacing + deterministicJitter(seed + 11) * fontDef.jitterKerningPx;

                      return (
                        <span
                          key={`c-${cIdx}`}
                          style={{
                            display: 'inline-block',
                            transform: `translateY(${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg)`,
                            marginRight:
                              cIdx < chars.length - 1 ? `${extraKern.toFixed(2)}px` : undefined,
                          }}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                );
              })}
            </div>
          );
        })}
      </>
    );
  }
);

OrganicHandwritingText.displayName = 'OrganicHandwritingText';

export const HandwritingNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const nodeData = data as unknown as HandwritingNodeData;
  const { setNodes } = useReactFlow();
  const { isLight: isLightSurface } = useAdaptiveTheme();

  const fontStyleId: HandwritingFontStyle = nodeData.fontStyle || 'casual';
  const fontDef = HANDWRITING_FONTS[fontStyleId] || HANDWRITING_FONTS.casual;
  const fontSize = nodeData.fontSize || 28;
  const color = nodeData.color || (isLightSurface ? '#18181b' : '#f4f4f5');
  const letterSpacing = typeof nodeData.letterSpacing === 'number' ? nodeData.letterSpacing : 0;
  const lineHeight = nodeData.lineHeight || 1.35;
  const textAlign = nodeData.textAlign || 'left';
  const opacity = typeof nodeData.opacity === 'number' ? nodeData.opacity : 0.96;
  const rotation = typeof nodeData.rotation === 'number' ? nodeData.rotation : 0;
  const text = nodeData.text ?? '';

  const [isEditing, setIsEditing] = useState(() => Boolean(nodeData.autoFocus));
  const [isRotating, setIsRotating] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const snapshotTakenRef = useRef(false);
  const editGuardUntilRef = useRef<number>(0);

  const updateData = useCallback(
    (updates: Partial<HandwritingNodeData>) => {
      setNodes((nds) =>
        nds.map((node) =>
          node.id === id
            ? {
                ...node,
                data: {
                  ...node.data,
                  ...updates,
                  updatedAt: Date.now(),
                },
              }
            : node
        )
      );
    },
    [id, setNodes]
  );

  // Auto-focus immediately on fresh canvas placement (handles React Flow mount & ResizeObserver visibility)
  useEffect(() => {
    if (!nodeData.autoFocus) return;
    editGuardUntilRef.current = Date.now() + 300;

    const tryFocus = () => {
      const el = textareaRef.current;
      if (!el) return;
      if (window.getComputedStyle(el).visibility === 'hidden') return;
      if (document.activeElement !== el) {
        el.focus({ preventScroll: true });
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    };

    tryFocus();
    const raf = requestAnimationFrame(tryFocus);
    const timers = [20, 60, 140, 240].map((ms) => window.setTimeout(tryFocus, ms));

    let ro: ResizeObserver | null = null;
    if (containerRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => tryFocus());
      ro.observe(containerRef.current);
    }

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      ro?.disconnect();
    };
  }, [nodeData.autoFocus]);

  // Allow contextual toolbar to trigger edit mode directly
  useEffect(() => {
    const handleEditRequest = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: string }>).detail;
      if (detail?.id === id) {
        setIsEditing(true);
        requestAnimationFrame(() => {
          const el = textareaRef.current;
          if (el) {
            el.focus();
            const len = el.value.length;
            el.setSelectionRange(len, len);
          }
        });
      }
    };
    window.addEventListener('edit-handwriting-node', handleEditRequest);
    return () => window.removeEventListener('edit-handwriting-node', handleEditRequest);
  }, [id]);

  // Sync textarea auto-height while typing multiline text
  const syncTextareaHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 36)}px`;
  }, []);

  useEffect(() => {
    if (isEditing) {
      syncTextareaHeight();
    }
  }, [isEditing, text, fontSize, fontStyleId, lineHeight, letterSpacing, syncTextareaHeight]);

  const finishEditing = useCallback(() => {
    setIsEditing(false);
    snapshotTakenRef.current = false;
    if (text.trim().length === 0) {
      setNodes((nds) => nds.filter((n) => n.id !== id));
    } else if (nodeData.autoFocus) {
      updateData({ autoFocus: false });
    }
  }, [id, nodeData.autoFocus, setNodes, text, updateData]);

  const handleTextareaBlur = useCallback(() => {
    if (Date.now() < editGuardUntilRef.current) {
      requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
      return;
    }
    finishEditing();
  }, [finishEditing]);

  const enterEditMode = (e: React.MouseEvent) => {
    e.stopPropagation();
    snapshotTakenRef.current = false;
    setIsEditing(true);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  };

  // Interactive smooth rotation drag handle
  const handleRotatePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const box = containerRef.current;
    if (!box) return;

    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setIsRotating(true);

    const rect = box.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const handleMove = (ev: PointerEvent) => {
      let deg = Math.round((Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90);
      if (deg > 180) deg -= 360;
      if (deg < -180) deg += 360;

      if (ev.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      } else {
        // Subtle magnetic snap at orthogonal horizons
        if (Math.abs(deg) <= 3) deg = 0;
        else if (Math.abs(deg - 90) <= 3) deg = 90;
        else if (Math.abs(deg + 90) <= 3) deg = -90;
        else if (Math.abs(Math.abs(deg) - 180) <= 3) deg = 180;
      }

      updateData({ rotation: deg });
    };

    const handleUp = () => {
      setIsRotating(false);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const effectiveFontSizePx = Math.round(fontSize * fontDef.scaleFactor);

  const sharedTypographyStyle: React.CSSProperties = {
    fontFamily: fontDef.fontFamily,
    fontWeight: fontDef.fontWeight,
    fontSize: `${effectiveFontSizePx}px`,
    lineHeight,
    letterSpacing: `${letterSpacing}px`,
    textAlign,
    color,
    opacity,
    fontVariantLigatures: 'common-ligatures contextual',
    fontKerning: 'normal',
  };

  return (
    <>
      <NodeResizer
        isVisible={Boolean(selected && !isEditing)}
        minWidth={140}
        minHeight={44}
        lineClassName={rotation !== 0 ? '!border-transparent' : '!border-blue-500/65'}
        handleClassName={`!w-2.5 !h-2.5 !bg-white !border-[1.5px] !border-blue-500 !rounded-sm transition-opacity ${
          rotation !== 0 ? '!opacity-80 hover:!opacity-100' : ''
        }`}
      />

      <div
        ref={containerRef}
        data-testid={`handwriting-node-${id}`}
        data-font-style={fontStyleId}
        onDoubleClick={enterEditMode}
        style={{
          transform: rotation !== 0 ? `rotate(${rotation}deg)` : undefined,
          transformOrigin: 'center center',
        }}
        className={`relative w-full min-h-full px-3 py-2 rounded-lg transition-shadow duration-150 ${
          isEditing
            ? 'nodrag nopan cursor-text ring-1.5 ring-blue-500/80 bg-[var(--ui-chrome-hover)] backdrop-blur-[1px]'
            : selected && rotation !== 0
            ? 'cursor-move ring-1 ring-blue-500/75'
            : selected
            ? 'cursor-move'
            : 'cursor-move hover:ring-1 hover:ring-[var(--ui-chrome-border-strong)]'
        }`}
      >
        {/* Top Rotation Handle (visible while selected and not editing) */}
        {selected && !isEditing && (
          <div className="nodrag nopan absolute -top-7 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto">
            {isRotating && (
              <span className="mb-1 px-1.5 py-0.5 rounded bg-[var(--ui-chrome-elevated)] border border-[var(--ui-chrome-border-strong)] text-[10px] font-mono text-[var(--ui-text-primary)] whitespace-nowrap shadow-md">
                {rotation}°
              </span>
            )}
            <button
              type="button"
              data-testid="handwriting-rotate-handle"
              aria-label="Rotate handwritten text"
              title={`Rotate (${rotation}° · Hold Shift for 15° steps)`}
              onPointerDown={handleRotatePointerDown}
              className="w-5 h-5 rounded-full bg-white text-zinc-800 border border-blue-500 shadow-sm flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-110 transition-transform"
            >
              <RotateCw size={10} />
            </button>
            <div className="w-[1px] h-2 bg-blue-500/70" />
          </div>
        )}

        {isEditing ? (
          <textarea
            ref={textareaRef}
            autoFocus={Boolean(nodeData.autoFocus)}
            data-testid="handwriting-textarea"
            aria-label="Handwritten text editor"
            value={text}
            placeholder="Write something..."
            rows={1}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => {
              if (!snapshotTakenRef.current) {
                snapshotTakenRef.current = true;
                window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
              }
              updateData({ text: e.target.value, autoFocus: false });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                finishEditing();
              }
            }}
            onBlur={handleTextareaBlur}
            style={sharedTypographyStyle}
            className="nodrag nopan nowheel w-full bg-transparent border-0 outline-none resize-none overflow-hidden p-0 m-0 select-text placeholder:opacity-35"
          />
        ) : (
          <div
            data-testid="handwriting-display"
            style={sharedTypographyStyle}
            className="w-full whitespace-pre-wrap break-words select-none"
          >
            {text.length > 0 ? (
              <OrganicHandwritingText
                text={text}
                fontDef={fontDef}
                letterSpacing={letterSpacing}
              />
            ) : (
              <span className="opacity-35">Double-click to write...</span>
            )}
          </div>
        )}
      </div>
    </>
  );
};
