import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useReactFlow, useViewport } from '@xyflow/react';
import type {
  DrawingInkTool,
  DrawingStroke,
  DrawingTool,
  EraserMode,
  StrokeBounds,
  StrokePoint,
} from '../../types/drawing';
import {
  getCombinedStrokesBounds,
  getSmoothCenterlinePath,
  getVariableWidthStrokePath,
  isPointNearStroke,
  isStrokeInLasso,
  precisionEraseStroke,
  scaleStrokeInBounds,
  translateStroke,
} from '../../utils/drawingEngine';

interface DrawingOverlayProps {
  isDrawMode: boolean;
  activeTool: DrawingTool;
  color: string;
  strokeWidth: number;
  opacity: number;
  eraserMode: EraserMode;
  eraserSize: number;
  palmRejection: boolean;
  isLightSurface?: boolean;
  strokes: DrawingStroke[];
  selectedStrokeIds: Set<string>;
  onSelectStrokes: (ids: Set<string>) => void;
  onBeginStrokeHistory: () => void;
  onCommitStrokes: (nextStrokes: DrawingStroke[], takeHistoryBefore?: boolean) => void;
  onUpdateStrokesLive: (nextStrokes: DrawingStroke[]) => void;
  liveStrokeSvgRef: React.RefObject<SVGPathElement | null>;
  lassoPoints: { x: number; y: number }[];
  onLassoChange: (pts: { x: number; y: number }[]) => void;
  onDrawContextMenu?: (clientX: number, clientY: number) => void;
}

export const DrawingOverlay: React.FC<DrawingOverlayProps> = ({
  isDrawMode,
  activeTool,
  color,
  strokeWidth,
  opacity,
  eraserMode,
  eraserSize,
  palmRejection,
  isLightSurface = false,
  strokes,
  selectedStrokeIds,
  onSelectStrokes,
  onBeginStrokeHistory,
  onCommitStrokes,
  onUpdateStrokesLive,
  liveStrokeSvgRef,
  lassoPoints: _lassoPoints,
  onLassoChange,
  onDrawContextMenu,
}) => {
  const { screenToFlowPosition, getViewport, setViewport } = useReactFlow();
  const { zoom } = useViewport();
  const overlayRef = useRef<HTMLDivElement>(null);

  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [eraserCursor, setEraserCursor] = useState<{ x: number; y: number } | null>(null);
  const [selectHoverCursor, setSelectHoverCursor] = useState<string>('default');

  // Active high-frequency stroke refs (avoids React state updates per move frame)
  const activePointerIdRef = useRef<number | null>(null);
  const activePointsRef = useRef<StrokePoint[]>([]);
  const lastStylusTimeRef = useRef<number>(0);
  const rafPendingRef = useRef<number | null>(null);

  // Eraser session working buffer
  const isErasingRef = useRef(false);
  const eraseSnapshotTakenRef = useRef(false);
  const eraseWorkingStrokesRef = useRef<DrawingStroke[]>([]);
  const lastErasePointRef = useRef<{ x: number; y: number } | null>(null);

  // Lasso & Transform refs
  const isLassoingRef = useRef(false);
  const lassoRef = useRef<{ x: number; y: number }[]>([]);
  const transformSessionRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se';
    startFlow: { x: number; y: number };
    initialBounds: StrokeBounds;
    initialSelectedStrokes: Map<string, DrawingStroke>;
    snapshotTaken: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isDrawMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInput = ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName);
      if (e.code === 'Space' && !isInput) {
        setIsSpacePressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };
    const handleBlur = () => {
      setIsSpacePressed(false);
      setEraserCursor(null);
      setSelectHoverCursor('default');
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isDrawMode]);

  const hitTestSelectionHandle = useCallback(
    (flowPt: { x: number; y: number }): 'nw' | 'ne' | 'sw' | 'se' | 'move' | null => {
      if (selectedStrokeIds.size === 0) return null;
      const selectedList = strokes.filter((s) => selectedStrokeIds.has(s.id));
      const bounds = getCombinedStrokesBounds(selectedList);
      if (!bounds) return null;
      const invZ = 1 / Math.max(0.25, zoom);
      const handleRadius = 11 * invZ;
      const corners: { id: 'nw' | 'ne' | 'sw' | 'se'; x: number; y: number }[] = [
        { id: 'nw', x: bounds.minX, y: bounds.minY },
        { id: 'ne', x: bounds.maxX, y: bounds.minY },
        { id: 'sw', x: bounds.minX, y: bounds.maxY },
        { id: 'se', x: bounds.maxX, y: bounds.maxY },
      ];
      for (const c of corners) {
        if (Math.abs(flowPt.x - c.x) <= handleRadius && Math.abs(flowPt.y - c.y) <= handleRadius) {
          return c.id;
        }
      }
      const pad = 6 * invZ;
      if (
        flowPt.x >= bounds.minX - pad &&
        flowPt.x <= bounds.maxX + pad &&
        flowPt.y >= bounds.minY - pad &&
        flowPt.y <= bounds.maxY + pad
      ) {
        return 'move';
      }
      return null;
    },
    [selectedStrokeIds, strokes, zoom]
  );

  const flushLiveStrokePath = useCallback(() => {
    rafPendingRef.current = null;
    const pathEl = liveStrokeSvgRef.current;
    if (!pathEl) return;
    const pts = activePointsRef.current;
    if (pts.length === 0) {
      pathEl.setAttribute('d', '');
      return;
    }
    const inkTool = activeTool as DrawingInkTool;
    const d =
      inkTool === 'highlighter' || inkTool === 'marker'
        ? getSmoothCenterlinePath(pts)
        : getVariableWidthStrokePath(pts, strokeWidth, inkTool);
    pathEl.setAttribute('d', d);
  }, [activeTool, strokeWidth, liveStrokeSvgRef]);

  const scheduleLiveFlush = useCallback(() => {
    if (rafPendingRef.current !== null) return;
    rafPendingRef.current = requestAnimationFrame(flushLiveStrokePath);
  }, [flushLiveStrokePath]);

  const shouldRejectPalm = (pointerType: string): boolean => {
    if (pointerType === 'pen') {
      lastStylusTimeRef.current = Date.now();
      return false;
    }
    if (palmRejection && pointerType === 'touch') {
      if (Date.now() - lastStylusTimeRef.current < 2500) {
        return true;
      }
    }
    return false;
  };

  const applyEraseSwipe = (prevPt: { x: number; y: number }, currPt: { x: number; y: number }) => {
    const worldRadius = Math.max(4, (eraserSize / 2) / Math.max(0.2, zoom));
    const segmentPts = [prevPt, currPt];
    let anyChanged = false;
    const nextList: DrawingStroke[] = [];

    if (eraserMode === 'stroke') {
      for (const s of eraseWorkingStrokesRef.current) {
        const hitStart = isPointNearStroke(prevPt.x, prevPt.y, s, worldRadius);
        const hitEnd = isPointNearStroke(currPt.x, currPt.y, s, worldRadius);
        const hitMid = isPointNearStroke(
          (prevPt.x + currPt.x) / 2,
          (prevPt.y + currPt.y) / 2,
          s,
          worldRadius
        );
        if (hitStart || hitEnd || hitMid) {
          anyChanged = true;
        } else {
          nextList.push(s);
        }
      }
    } else {
      for (const s of eraseWorkingStrokesRef.current) {
        const { result, changed } = precisionEraseStroke(s, segmentPts, worldRadius);
        if (changed) anyChanged = true;
        nextList.push(...result);
      }
    }

    if (anyChanged) {
      if (!eraseSnapshotTakenRef.current) {
        eraseSnapshotTakenRef.current = true;
        onBeginStrokeHistory();
      }
      eraseWorkingStrokesRef.current = nextList;
      onUpdateStrokesLive(nextList);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawMode || isSpacePressed || e.button === 1 || e.button === 2) return;
    if (shouldRejectPalm(e.pointerType)) return;

    e.preventDefault();
    e.stopPropagation();
    overlayRef.current?.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;

    const flowPt = screenToFlowPosition({ x: e.clientX, y: e.clientY });

    if (activeTool === 'eraser') {
      setEraserCursor({ x: e.clientX, y: e.clientY });
      isErasingRef.current = true;
      eraseSnapshotTakenRef.current = false;
      eraseWorkingStrokesRef.current = strokes;
      lastErasePointRef.current = flowPt;
      applyEraseSwipe(flowPt, flowPt);
      return;
    }

    if (activeTool === 'select') {
      // 1. Grab existing selection corner resize handle or bounding-box move area
      const hitHandle = hitTestSelectionHandle(flowPt);
      if (hitHandle && !e.shiftKey) {
        const selectedList = strokes.filter((s) => selectedStrokeIds.has(s.id));
        const bounds = getCombinedStrokesBounds(selectedList);
        if (bounds) {
          const map = new Map<string, DrawingStroke>();
          selectedList.forEach((s) => map.set(s.id, s));
          transformSessionRef.current = {
            mode: hitHandle,
            startFlow: flowPt,
            initialBounds: bounds,
            initialSelectedStrokes: map,
            snapshotTaken: false,
          };
          return;
        }
      }

      // 2. Hit-test individual strokes (click selects, or click-drag moves immediately)
      const worldTol = 8 / Math.max(0.25, zoom);
      const hit = [...strokes]
        .reverse()
        .find((s) => isPointNearStroke(flowPt.x, flowPt.y, s, worldTol));

      if (hit) {
        if (e.shiftKey) {
          activePointerIdRef.current = null;
          const nextSet = new Set(selectedStrokeIds);
          if (nextSet.has(hit.id)) nextSet.delete(hit.id);
          else nextSet.add(hit.id);
          onSelectStrokes(nextSet);
          return;
        }
        onSelectStrokes(new Set([hit.id]));
        const bounds = getCombinedStrokesBounds([hit]);
        if (bounds) {
          const map = new Map<string, DrawingStroke>();
          map.set(hit.id, hit);
          transformSessionRef.current = {
            mode: 'move',
            startFlow: flowPt,
            initialBounds: bounds,
            initialSelectedStrokes: map,
            snapshotTaken: false,
          };
        }
        return;
      }

      if (!e.shiftKey && selectedStrokeIds.size > 0) {
        onSelectStrokes(new Set());
      }
      isLassoingRef.current = true;
      lassoRef.current = [flowPt];
      onLassoChange([flowPt]);
      return;
    }

    // Ink Tool (Pen, Pencil, Marker, Highlighter)
    if (selectedStrokeIds.size > 0) {
      onSelectStrokes(new Set());
    }
    const point: StrokePoint = {
      x: flowPt.x,
      y: flowPt.y,
      pressure: e.pressure,
      tiltX: e.tiltX,
      tiltY: e.tiltY,
      t: performance.now(),
    };
    activePointsRef.current = [point];
    flushLiveStrokePath();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawMode) return;

    if (activeTool === 'eraser') {
      setEraserCursor({ x: e.clientX, y: e.clientY });
    }

    if (activeTool === 'select' && activePointerIdRef.current === null) {
      const hoverFlow = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const handle = hitTestSelectionHandle(hoverFlow);
      if (handle === 'nw' || handle === 'se') setSelectHoverCursor('nwse-resize');
      else if (handle === 'ne' || handle === 'sw') setSelectHoverCursor('nesw-resize');
      else if (handle === 'move') setSelectHoverCursor('move');
      else setSelectHoverCursor('default');
      return;
    }

    if (activePointerIdRef.current !== e.pointerId) return;
    if (shouldRejectPalm(e.pointerType)) return;

    if (activeTool === 'select' && transformSessionRef.current) {
      const session = transformSessionRef.current;
      const flowPt = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const dx = flowPt.x - session.startFlow.x;
      const dy = flowPt.y - session.startFlow.y;
      if (!session.snapshotTaken) {
        if (Math.hypot(dx, dy) < 1.5 / Math.max(0.25, zoom)) return;
        session.snapshotTaken = true;
        onBeginStrokeHistory();
      }
      const ob = session.initialBounds;
      if (session.mode === 'move') {
        onUpdateStrokesLive(
          strokes.map((s) => {
            const orig = session.initialSelectedStrokes.get(s.id);
            return orig ? translateStroke(orig, dx, dy) : s;
          })
        );
      } else {
        let minX = ob.minX;
        let minY = ob.minY;
        let maxX = ob.maxX;
        let maxY = ob.maxY;
        if (session.mode === 'nw') {
          minX = Math.min(ob.maxX - 16, ob.minX + dx);
          minY = Math.min(ob.maxY - 16, ob.minY + dy);
        } else if (session.mode === 'ne') {
          maxX = Math.max(ob.minX + 16, ob.maxX + dx);
          minY = Math.min(ob.maxY - 16, ob.minY + dy);
        } else if (session.mode === 'sw') {
          minX = Math.min(ob.maxX - 16, ob.minX + dx);
          maxY = Math.max(ob.minY + 16, ob.maxY + dy);
        } else if (session.mode === 'se') {
          maxX = Math.max(ob.minX + 16, ob.maxX + dx);
          maxY = Math.max(ob.minY + 16, ob.maxY + dy);
        }
        const nextBounds: StrokeBounds = {
          minX,
          minY,
          maxX,
          maxY,
          width: maxX - minX,
          height: maxY - minY,
        };
        onUpdateStrokesLive(
          strokes.map((s) => {
            const orig = session.initialSelectedStrokes.get(s.id);
            return orig ? scaleStrokeInBounds(orig, ob, nextBounds) : s;
          })
        );
      }
      return;
    }

    const nativeEvt = e.nativeEvent;
    const coalesced =
      typeof nativeEvt.getCoalescedEvents === 'function' && nativeEvt.getCoalescedEvents().length > 0
        ? nativeEvt.getCoalescedEvents()
        : [nativeEvt];

    if (activeTool === 'eraser' && isErasingRef.current) {
      for (const cev of coalesced) {
        const pt = screenToFlowPosition({ x: cev.clientX, y: cev.clientY });
        if (lastErasePointRef.current) {
          applyEraseSwipe(lastErasePointRef.current, pt);
        }
        lastErasePointRef.current = pt;
      }
      return;
    }

    if (activeTool === 'select' && isLassoingRef.current) {
      const pt = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const prev = lassoRef.current[lassoRef.current.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 4 / Math.max(0.25, zoom)) {
        const next = [...lassoRef.current, pt];
        lassoRef.current = next;
        onLassoChange(next);
      }
      return;
    }

    // High-frequency ink sampling with zoom-adaptive minimum point distance
    const minDistWorld = 1.4 / Math.max(0.25, zoom);
    let added = false;

    for (const cev of coalesced) {
      const flowPt = screenToFlowPosition({ x: cev.clientX, y: cev.clientY });
      const prev = activePointsRef.current[activePointsRef.current.length - 1];
      if (!prev || Math.hypot(flowPt.x - prev.x, flowPt.y - prev.y) >= minDistWorld) {
        activePointsRef.current.push({
          x: flowPt.x,
          y: flowPt.y,
          pressure: cev.pressure,
          tiltX: cev.tiltX,
          tiltY: cev.tiltY,
          t: performance.now(),
        });
        added = true;
      }
    }

    if (added) {
      scheduleLiveFlush();
    }
  };

  const finalizeActivePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    try {
      overlayRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was already released
    }

    if (activeTool === 'eraser') {
      isErasingRef.current = false;
      eraseSnapshotTakenRef.current = false;
      lastErasePointRef.current = null;
      return;
    }

    if (activeTool === 'select') {
      if (transformSessionRef.current) {
        transformSessionRef.current = null;
        return;
      }
      if (isLassoingRef.current) {
        isLassoingRef.current = false;
        const polygon = lassoRef.current;
        lassoRef.current = [];
        onLassoChange([]);
        if (polygon.length >= 3) {
          const hitIds = new Set<string>(e.shiftKey ? selectedStrokeIds : []);
          strokes.forEach((s) => {
            if (isStrokeInLasso(s, polygon)) hitIds.add(s.id);
          });
          onSelectStrokes(hitIds);
        }
      }
      return;
    }

    if (rafPendingRef.current !== null) {
      cancelAnimationFrame(rafPendingRef.current);
      rafPendingRef.current = null;
    }

    const pts = activePointsRef.current;
    activePointsRef.current = [];
    if (liveStrokeSvgRef.current) {
      liveStrokeSvgRef.current.setAttribute('d', '');
    }

    if (pts.length === 0) return;

    const inkTool = activeTool as DrawingInkTool;
    const now = Date.now();
    const newStroke: DrawingStroke = {
      id: `stroke-${now}-${Math.random().toString(36).slice(2, 6)}`,
      tool: inkTool,
      points: pts,
      color,
      width: strokeWidth,
      opacity,
      createdAt: now,
      updatedAt: now,
    };

    onCommitStrokes([...strokes, newStroke], true);
  };

  // Preserve trackpad/wheel zoom & pan smoothly across Chromium, Firefox (deltaMode=1), and Safari
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const vp = getViewport();
    const lineScale =
      e.deltaMode === 1
        ? 16
        : e.deltaMode === 2
        ? typeof window !== 'undefined'
          ? window.innerHeight
          : 800
        : 1;
    const dx = e.deltaX * lineScale;
    const dy = e.deltaY * lineScale;
    if (dx === 0 && dy === 0) return;

    const wantsZoom =
      ((e.ctrlKey || e.metaKey) && dy !== 0) ||
      (!e.shiftKey && Math.abs(dx) < 1 && Math.abs(dy) >= 4);

    if (wantsZoom && dy !== 0) {
      const zoomFactor =
        (e.ctrlKey || e.metaKey) && Math.abs(dy) < 20
          ? Math.min(1.12, Math.max(0.88, Math.exp(-dy * 0.01)))
          : dy > 0
          ? 0.92
          : 1.08;
      const nextZoom = Math.min(2.5, Math.max(0.08, vp.zoom * zoomFactor));
      const rect = overlayRef.current?.getBoundingClientRect();
      if (!rect) return;
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const scaleChange = nextZoom / vp.zoom;
      setViewport({
        x: mouseX - (mouseX - vp.x) * scaleChange,
        y: mouseY - (mouseY - vp.y) * scaleChange,
        zoom: nextZoom,
      });
    } else {
      setViewport({
        x: vp.x - dx,
        y: vp.y - dy,
        zoom: vp.zoom,
      });
    }
  };

  if (!isDrawMode) return null;

  const cursorClass = isSpacePressed
    ? 'cursor-grab pointer-events-none'
    : activeTool === 'eraser'
    ? 'cursor-none'
    : activeTool !== 'select'
    ? 'cursor-crosshair'
    : '';

  return (
    <div
      ref={overlayRef}
      data-testid="drawing-canvas-overlay"
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finalizeActivePointer}
      onPointerCancel={finalizeActivePointer}
      onPointerLeave={() => setEraserCursor(null)}
      onWheel={handleWheel}
      onContextMenu={(e) => {
        if (!onDrawContextMenu) return;
        e.preventDefault();
        e.stopPropagation();
        onDrawContextMenu(e.clientX, e.clientY);
      }}
      style={{
        touchAction: 'none',
        overscrollBehavior: 'none',
        WebkitTouchCallout: 'none',
        ...(activeTool === 'select' && !isSpacePressed ? { cursor: selectHoverCursor } : {}),
      }}
      className={`absolute inset-0 z-20 select-none ${cursorClass}`}
    >
      {activeTool === 'eraser' && eraserCursor && !isSpacePressed && (
        <div
          aria-hidden="true"
          className={`fixed pointer-events-none rounded-full border ${
            isLightSurface
              ? 'border-zinc-900/75 bg-zinc-900/5 shadow-[0_0_0_1px_rgba(255,255,255,0.85)]'
              : 'border-white/80 bg-white/10 shadow-[0_0_0_1px_rgba(0,0,0,0.45)]'
          }`}
          style={{
            width: Math.max(10, eraserSize),
            height: Math.max(10, eraserSize),
            left: eraserCursor.x,
            top: eraserCursor.y,
            transform: 'translate(-50%, -50%)',
          }}
        />
      )}
    </div>
  );
};
