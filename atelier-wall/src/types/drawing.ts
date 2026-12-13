export type DrawingInkTool = 'pen' | 'pencil' | 'marker' | 'highlighter';

export type DrawingTool =
  | DrawingInkTool
  | 'eraser'
  | 'select';

export type EraserMode = 'precision' | 'stroke';

export interface StrokePoint {
  x: number;
  y: number;
  pressure?: number;
  tiltX?: number;
  tiltY?: number;
  t?: number;
}

export interface DrawingStroke {
  id: string;
  tool: DrawingInkTool;
  points: StrokePoint[];
  color: string;
  width: number;
  opacity: number;
  createdAt: number;
  updatedAt: number;
}

export interface FavoritePenPreset {
  id: string;
  name: string;
  tool: DrawingInkTool;
  color: string;
  width: number;
  opacity: number;
}

export interface StrokeBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}
