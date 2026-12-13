import type {
  DrawingInkTool,
  DrawingStroke,
  FavoritePenPreset,
  StrokeBounds,
  StrokePoint,
} from '../types/drawing';

export const DRAW_TOOL_DEFAULTS: Record<
  DrawingInkTool,
  { label: string; width: number; minWidth: number; maxWidth: number; opacity: number }
> = {
  pen: { label: 'Pen', width: 3.5, minWidth: 1, maxWidth: 24, opacity: 0.96 },
  pencil: { label: 'Pencil', width: 2.5, minWidth: 1, maxWidth: 16, opacity: 0.78 },
  marker: { label: 'Marker', width: 8, minWidth: 3, maxWidth: 36, opacity: 0.98 },
  highlighter: { label: 'Highlighter', width: 22, minWidth: 8, maxWidth: 56, opacity: 0.36 },
};

export const DRAW_COLOR_PALETTE: { id: string; label: string; hex: string }[] = [
  { id: 'chalk', label: 'Chalk White', hex: '#f4f4f5' },
  { id: 'obsidian', label: 'Ink Black', hex: '#18181b' },
  { id: 'graphite', label: 'Graphite', hex: '#71717a' },
  { id: 'cobalt', label: 'Cobalt Blue', hex: '#3b82f6' },
  { id: 'emerald', label: 'Studio Emerald', hex: '#10b981' },
  { id: 'amber', label: 'Amber Highlight', hex: '#f59e0b' },
  { id: 'crimson', label: 'Editorial Red', hex: '#ef4444' },
  { id: 'violet', label: 'Studio Violet', hex: '#8b5cf6' },
];

export const DEFAULT_FAVORITE_PENS: FavoritePenPreset[] = [
  { id: 'fav-fine-pen', name: 'Fine Pen', tool: 'pen', color: '#f4f4f5', width: 3, opacity: 0.96 },
  { id: 'fav-sketch-pencil', name: 'Sketch Pencil', tool: 'pencil', color: '#a1a1aa', width: 2.5, opacity: 0.78 },
  { id: 'fav-amber-hi', name: 'Amber Highlight', tool: 'highlighter', color: '#f59e0b', width: 24, opacity: 0.36 },
];

export const DRAWING_PREFS_STORAGE_KEY = 'atelier.drawingPrefs.v1';
export const FAVORITE_PENS_STORAGE_KEY = 'atelier.favoritePens.v1';

/**
 * Light Chaikin / weighted smoothing preserving authentic handwriting corners & character.
 */
function smoothStrokePoints(points: StrokePoint[]): StrokePoint[] {
  if (points.length <= 2) return points;
  const result: StrokePoint[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];
    result.push({
      x: prev.x * 0.2 + curr.x * 0.6 + next.x * 0.2,
      y: prev.y * 0.2 + curr.y * 0.6 + next.y * 0.2,
      pressure: curr.pressure,
      tiltX: curr.tiltX,
      tiltY: curr.tiltY,
      t: curr.t,
    });
  }
  result.push(points[points.length - 1]);
  return result;
}

/**
 * Generates a continuous smooth quadratic SVG center path for Marker/Highlighter or quick fallback.
 */
export function getSmoothCenterlinePath(rawPoints: StrokePoint[]): string {
  if (rawPoints.length === 0) return '';
  const points = smoothStrokePoints(rawPoints);
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)} L ${(p.x + 0.01).toFixed(2)} ${(p.y + 0.01).toFixed(2)}`;
  }

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    d += ` Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

/**
 * Computes effective stroke half-radius at a given sample based on pressure, velocity, and stylus tilt.
 */
function computePointRadius(
  point: StrokePoint,
  prev: StrokePoint | undefined,
  baseWidth: number,
  tool: DrawingInkTool,
  isFirstOrLast: boolean
): number {
  const half = Math.max(0.4, baseWidth / 2);
  if (tool === 'highlighter' || tool === 'marker') {
    const tiltMag =
      point.tiltX || point.tiltY
        ? Math.min(1, Math.hypot(point.tiltX || 0, point.tiltY || 0) / 60)
        : 0;
    const pressureFactor =
      typeof point.pressure === 'number' && point.pressure > 0 && point.pressure !== 0.5
        ? 0.8 + point.pressure * 0.4
        : 1;
    return half * pressureFactor * (1 + tiltMag * (tool === 'marker' ? 0.35 : 0.25));
  }

  // Pen & Pencil: expressive pressure + organic speed taper
  let factor = 1;
  const hasRealPressure =
    typeof point.pressure === 'number' && point.pressure > 0 && Math.abs(point.pressure - 0.5) > 0.015;

  if (hasRealPressure) {
    factor = 0.45 + (point.pressure ?? 0.5) * 0.95;
  } else if (prev) {
    const dist = Math.hypot(point.x - prev.x, point.y - prev.y);
    const dt = Math.max(1, (point.t ?? 0) - (prev.t ?? 0));
    const velocity = dist / dt; // px/ms
    const speedTaper = 1 - Math.min(0.42, velocity * 0.14);
    factor = 0.72 + 0.36 * speedTaper;
  }

  // Pencil widens & softens slightly when tilted like physical graphite lead
  if (tool === 'pencil' && (point.tiltX || point.tiltY)) {
    const tiltFactor = Math.min(0.55, Math.hypot(point.tiltX || 0, point.tiltY || 0) / 70);
    factor *= 1 + tiltFactor;
  }

  if (isFirstOrLast) {
    factor *= tool === 'pen' ? 0.72 : 0.65;
  }
  return Math.max(0.35, half * factor);
}

/**
 * Generates a tapered variable-width closed SVG outline path for organic Pen & Pencil handwriting.
 */
export function getVariableWidthStrokePath(
  rawPoints: StrokePoint[],
  baseWidth: number,
  tool: DrawingInkTool
): string {
  if (rawPoints.length === 0) return '';
  if (rawPoints.length === 1) {
    const p = rawPoints[0];
    const r = Math.max(0.75, baseWidth * 0.48);
    return `M ${(p.x - r).toFixed(2)} ${p.y.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(p.x + r).toFixed(2)} ${p.y.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(p.x - r).toFixed(2)} ${p.y.toFixed(2)} Z`;
  }

  const pts = smoothStrokePoints(rawPoints);
  const leftEdge: { x: number; y: number }[] = [];
  const rightEdge: { x: number; y: number }[] = [];

  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const prev = pts[i - 1];
    const next = pts[i + 1];

    let tx = 0;
    let ty = 0;
    if (prev && next) {
      tx = next.x - prev.x;
      ty = next.y - prev.y;
    } else if (next) {
      tx = next.x - curr.x;
      ty = next.y - curr.y;
    } else if (prev) {
      tx = curr.x - prev.x;
      ty = curr.y - prev.y;
    }

    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;

    const r = computePointRadius(
      curr,
      prev,
      baseWidth,
      tool,
      i === 0 || i === pts.length - 1
    );

    leftEdge.push({ x: curr.x + nx * r, y: curr.y + ny * r });
    rightEdge.push({ x: curr.x - nx * r, y: curr.y - ny * r });
  }

  const buildSmoothSide = (edge: { x: number; y: number }[], moveStart: boolean): string => {
    let seg = moveStart
      ? `M ${edge[0].x.toFixed(2)} ${edge[0].y.toFixed(2)}`
      : ` L ${edge[0].x.toFixed(2)} ${edge[0].y.toFixed(2)}`;
    for (let i = 1; i < edge.length - 1; i++) {
      const mx = (edge[i].x + edge[i + 1].x) / 2;
      const my = (edge[i].y + edge[i + 1].y) / 2;
      seg += ` Q ${edge[i].x.toFixed(2)} ${edge[i].y.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
    }
    const endPt = edge[edge.length - 1];
    seg += ` L ${endPt.x.toFixed(2)} ${endPt.y.toFixed(2)}`;
    return seg;
  };

  const reversedRight = [...rightEdge].reverse();
  const startCap = pts[0];
  const endCap = pts[pts.length - 1];
  const firstLeft = leftEdge[0];
  const lastRight = rightEdge[rightEdge.length - 1];

  return (
    buildSmoothSide(leftEdge, true) +
    ` Q ${endCap.x.toFixed(2)} ${endCap.y.toFixed(2)} ${lastRight.x.toFixed(2)} ${lastRight.y.toFixed(2)}` +
    buildSmoothSide(reversedRight, false) +
    ` Q ${startCap.x.toFixed(2)} ${startCap.y.toFixed(2)} ${firstLeft.x.toFixed(2)} ${firstLeft.y.toFixed(2)} Z`
  );
}

/**
 * Shared vector presentation helper used by both interactive Canvas SVG and SVG Blueprint export.
 */
export function getStrokeSvgAppearance(stroke: DrawingStroke): {
  mode: 'fill' | 'stroke';
  d: string;
  strokeWidth?: number;
  lineCap?: 'round' | 'square';
  opacity: number;
  isPencil: boolean;
  isHighlighter: boolean;
} {
  if (stroke.tool === 'highlighter' || stroke.tool === 'marker') {
    return {
      mode: 'stroke',
      d: getSmoothCenterlinePath(stroke.points),
      strokeWidth: stroke.width,
      lineCap: stroke.tool === 'highlighter' ? 'square' : 'round',
      opacity: stroke.opacity,
      isPencil: false,
      isHighlighter: stroke.tool === 'highlighter',
    };
  }

  return {
    mode: 'fill',
    d: getVariableWidthStrokePath(stroke.points, stroke.width, stroke.tool),
    opacity: stroke.opacity,
    isPencil: stroke.tool === 'pencil',
    isHighlighter: false,
  };
}

/**
 * Computes tight world-space bounding box of a stroke including half stroke thickness.
 */
export function getStrokeBounds(stroke: DrawingStroke): StrokeBounds {
  if (stroke.points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }
  const pad = Math.max(2, stroke.width * 0.6);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of stroke.points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  minX -= pad;
  minY -= pad;
  maxX += pad;
  maxY += pad;
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(4, maxX - minX),
    height: Math.max(4, maxY - minY),
  };
}

export function getCombinedStrokesBounds(strokes: DrawingStroke[]): StrokeBounds | null {
  if (strokes.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const s of strokes) {
    const b = getStrokeBounds(s);
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(8, maxX - minX),
    height: Math.max(8, maxY - minY),
  };
}

function distSqToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const rx = px - projX;
  const ry = py - projY;
  return rx * rx + ry * ry;
}

export function isPointNearStroke(
  px: number,
  py: number,
  stroke: DrawingStroke,
  extraTolerance = 6
): boolean {
  const bounds = getStrokeBounds(stroke);
  if (
    px < bounds.minX - extraTolerance ||
    px > bounds.maxX + extraTolerance ||
    py < bounds.minY - extraTolerance ||
    py > bounds.maxY + extraTolerance
  ) {
    return false;
  }

  const threshold = Math.max(5, stroke.width * 0.55 + extraTolerance);
  const threshSq = threshold * threshold;
  const pts = stroke.points;

  if (pts.length === 1) {
    const dx = px - pts[0].x;
    const dy = py - pts[0].y;
    return dx * dx + dy * dy <= threshSq;
  }

  for (let i = 0; i < pts.length - 1; i++) {
    if (distSqToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= threshSq) {
      return true;
    }
  }
  return false;
}

function pointInPolygon(px: number, py: number, polygon: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isStrokeInLasso(
  stroke: DrawingStroke,
  lasso: { x: number; y: number }[]
): boolean {
  if (lasso.length < 3 || stroke.points.length === 0) return false;
  // Quick bounding box pre-check against lasso bounds
  let lMinX = Infinity;
  let lMinY = Infinity;
  let lMaxX = -Infinity;
  let lMaxY = -Infinity;
  for (const pt of lasso) {
    if (pt.x < lMinX) lMinX = pt.x;
    if (pt.y < lMinY) lMinY = pt.y;
    if (pt.x > lMaxX) lMaxX = pt.x;
    if (pt.y > lMaxY) lMaxY = pt.y;
  }
  const sb = getStrokeBounds(stroke);
  if (sb.maxX < lMinX || sb.minX > lMaxX || sb.maxY < lMinY || sb.minY > lMaxY) {
    return false;
  }

  // Select stroke if any sample point lies inside lasso polygon
  const step = Math.max(1, Math.floor(stroke.points.length / 28));
  for (let i = 0; i < stroke.points.length; i += step) {
    if (pointInPolygon(stroke.points[i].x, stroke.points[i].y, lasso)) {
      return true;
    }
  }
  const last = stroke.points[stroke.points.length - 1];
  return pointInPolygon(last.x, last.y, lasso);
}

/**
 * Precision eraser: removes only the segments/points of a stroke inside `eraserRadius`
 * of the eraser path and splits remaining continuous runs into clean independent strokes.
 */
export function precisionEraseStroke(
  stroke: DrawingStroke,
  eraserPoints: { x: number; y: number }[],
  eraserRadius: number
): { result: DrawingStroke[]; changed: boolean } {
  if (eraserPoints.length === 0 || stroke.points.length === 0) {
    return { result: [stroke], changed: false };
  }

  // Fast AABB rejection
  let eMinX = Infinity;
  let eMinY = Infinity;
  let eMaxX = -Infinity;
  let eMaxY = -Infinity;
  for (const ep of eraserPoints) {
    if (ep.x < eMinX) eMinX = ep.x;
    if (ep.y < eMinY) eMinY = ep.y;
    if (ep.x > eMaxX) eMaxX = ep.x;
    if (ep.y > eMaxY) eMaxY = ep.y;
  }
  const sb = getStrokeBounds(stroke);
  const effectiveRadius = eraserRadius + stroke.width * 0.35;
  if (
    sb.maxX < eMinX - effectiveRadius ||
    sb.minX > eMaxX + effectiveRadius ||
    sb.maxY < eMinY - effectiveRadius ||
    sb.minY > eMaxY + effectiveRadius
  ) {
    return { result: [stroke], changed: false };
  }

  const rSq = effectiveRadius * effectiveRadius;
  const isPointErased = (pt: StrokePoint): boolean => {
    if (eraserPoints.length === 1) {
      const dx = pt.x - eraserPoints[0].x;
      const dy = pt.y - eraserPoints[0].y;
      return dx * dx + dy * dy <= rSq;
    }
    for (let i = 0; i < eraserPoints.length - 1; i++) {
      if (
        distSqToSegment(
          pt.x,
          pt.y,
          eraserPoints[i].x,
          eraserPoints[i].y,
          eraserPoints[i + 1].x,
          eraserPoints[i + 1].y
        ) <= rSq
      ) {
        return true;
      }
    }
    return false;
  };

  // Densify long straight segments temporarily so fast straight strokes erase accurately mid-span
  const expanded: StrokePoint[] = [];
  const stepDist = Math.max(4, effectiveRadius * 0.6);
  for (let i = 0; i < stroke.points.length; i++) {
    const curr = stroke.points[i];
    if (i > 0) {
      const prev = stroke.points[i - 1];
      const d = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      if (d > stepDist * 1.5) {
        const subSteps = Math.min(40, Math.ceil(d / stepDist));
        for (let s = 1; s < subSteps; s++) {
          const t = s / subSteps;
          expanded.push({
            x: prev.x + (curr.x - prev.x) * t,
            y: prev.y + (curr.y - prev.y) * t,
            pressure:
              prev.pressure !== undefined && curr.pressure !== undefined
                ? prev.pressure + (curr.pressure - prev.pressure) * t
                : curr.pressure,
            tiltX: curr.tiltX,
            tiltY: curr.tiltY,
          });
        }
      }
    }
    expanded.push(curr);
  }

  const runs: StrokePoint[][] = [];
  let currentRun: StrokePoint[] = [];
  let erasedAny = false;

  for (const pt of expanded) {
    if (isPointErased(pt)) {
      erasedAny = true;
      if (currentRun.length >= 2) {
        runs.push(currentRun);
      }
      currentRun = [];
    } else {
      currentRun.push(pt);
    }
  }
  if (currentRun.length >= 2 || (!erasedAny && currentRun.length === 1)) {
    runs.push(currentRun);
  }

  if (!erasedAny) {
    return { result: [stroke], changed: false };
  }

  const now = Date.now();
  const splitStrokes: DrawingStroke[] = runs.map((pts, idx) => ({
    ...stroke,
    id: idx === 0 ? stroke.id : `${stroke.id}-split-${now}-${idx}`,
    points: pts,
    updatedAt: now,
  }));

  return { result: splitStrokes, changed: true };
}

export function translateStroke(stroke: DrawingStroke, dx: number, dy: number): DrawingStroke {
  return {
    ...stroke,
    points: stroke.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
    updatedAt: Date.now(),
  };
}

export function scaleStrokeInBounds(
  stroke: DrawingStroke,
  oldBounds: StrokeBounds,
  newBounds: StrokeBounds
): DrawingStroke {
  const oldW = Math.max(8, oldBounds.width);
  const oldH = Math.max(8, oldBounds.height);
  const scaleX = Math.max(0.15, newBounds.width / oldW);
  const scaleY = Math.max(0.15, newBounds.height / oldH);
  const avgScale = (scaleX + scaleY) / 2;

  return {
    ...stroke,
    width: Math.max(1, Number((stroke.width * avgScale).toFixed(2))),
    points: stroke.points.map((p) => ({
      ...p,
      x: newBounds.minX + ((p.x - oldBounds.minX) / oldW) * newBounds.width,
      y: newBounds.minY + ((p.y - oldBounds.minY) / oldH) * newBounds.height,
    })),
    updatedAt: Date.now(),
  };
}
