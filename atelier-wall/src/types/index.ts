import type { Node, Edge } from '@xyflow/react';
import type { DrawingStroke } from './drawing';

export * from './drawing';

export type CardColor =
  | 'slate'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'orange'
  | 'red'
  | 'pink'
  | 'rose'
  | 'purple';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export type CardSizePreset = 'S' | 'M' | 'L' | 'XL' | 'auto';

export interface BaseCardData {
  title: string;
  color: CardColor;
  tags?: string[];
  pinned?: boolean;
  collapsed?: boolean;
  customWidth?: number;
  customHeight?: number;
  sizePreset?: CardSizePreset;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
}

export interface NoteNodeData extends BaseCardData {
  content: string;
  isMarkdownPreview?: boolean;
}

export interface ChecklistNodeData extends BaseCardData {
  items: ChecklistItem[];
  filter?: 'all' | 'active' | 'completed';
}

export interface ImageNodeData extends BaseCardData {
  imageData: string; // Base64 or URL
  caption?: string;
  aspectRatio?: number;
  frameMode?: 'flush' | 'matte';
}

export interface LinkNodeData extends BaseCardData {
  url: string;
  description?: string;
}

export interface GroupNodeData {
  label: string;
  color: CardColor;
  createdAt: number;
  [key: string]: unknown;
}

export type HandwritingFontStyle = 'neat' | 'casual' | 'cursive' | 'print' | 'elegant';

export interface HandwritingNodeData {
  text: string;
  fontStyle: HandwritingFontStyle;
  fontSize: number;
  color: string;
  letterSpacing: number;
  lineHeight: number;
  textAlign: 'left' | 'center' | 'right';
  opacity: number;
  rotation: number;
  autoFocus?: boolean;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
}

export type CreativeCardShape = 'rounded' | 'sharp' | 'pill' | 'chamfer' | 'squircle' | 'diamond' | 'badge';
export type CreativeCardLayout = 'standard' | 'minimal' | 'metric' | 'quote' | 'split' | 'banner';
export type CreativeCardFont = 'sans' | 'mono' | 'serif' | 'display';
export type CreativeCardBorderStyle = 'solid' | 'dashed' | 'dotted' | 'double' | 'glow' | 'none';
export type CreativeCardEffect = 'none' | 'subtle' | 'deep' | 'glass' | 'neon';
export type CreativeCardGradient = 'none' | 'sunset' | 'aurora' | 'blueprint' | 'neon' | 'obsidian' | 'sand' | 'rose';
export type CreativeCardPattern = 'none' | 'dots' | 'grid' | 'hatch';

export interface CreativeCardNodeData extends BaseCardData {
  content: string;
  shape?: CreativeCardShape;
  layout?: CreativeCardLayout;
  fontFamily?: CreativeCardFont;
  borderStyle?: CreativeCardBorderStyle;
  borderWidth?: number;
  borderColor?: string;
  bgType?: 'solid' | 'gradient' | 'glass' | 'pattern';
  bgColor?: string;
  gradientPreset?: CreativeCardGradient;
  patternType?: CreativeCardPattern;
  textColor?: string;
  accentColor?: string;
  effect?: CreativeCardEffect;
  opacity?: number;
  fontSize?: 'sm' | 'base' | 'lg' | 'xl';
  alignment?: 'left' | 'center' | 'right';
  metricValue?: string;
  metricLabel?: string;
  metricTrend?: string;
  quoteAuthor?: string;
  secondaryContent?: string;
}

export type CustomNode = Node;
export type CustomEdge = Edge;

export type WallCategory = 'general' | 'sprint' | 'technical' | 'moodboard' | 'research';

export interface WallRecord {
  id: string;
  name: string;
  description?: string;
  category: WallCategory;
  createdAt: number;
  updatedAt: number;
  nodes: CustomNode[];
  edges: CustomEdge[];
  strokes?: DrawingStroke[];
  viewport?: { x: number; y: number; zoom: number };
  background?: WorkspaceBackgroundState;
  color?: CardColor;
}

export type Board = WallRecord;

export interface IdeaWallBackup {
  version: number;
  timestamp: number;
  boardName?: string;
  activeWallId?: string;
  walls?: WallRecord[];
  nodes: CustomNode[];
  edges: CustomEdge[];
  strokes?: DrawingStroke[];
  viewport?: { x: number; y: number; zoom: number };
  background?: WorkspaceBackgroundState;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
  count?: number;
  timestamp?: number;
}

export interface CanvasContextMenuState {
  x: number;
  y: number;
  flowX: number;
  flowY: number;
  nodeId?: string;
  selectedNodeIds?: string[];
  overlappingNodeIds?: string[];
  isDrawMode?: boolean;
}

/* Background System Types */
export type BackgroundCategory =
  | 'cutting-mat'
  | 'technical'
  | 'neutral'
  | 'custom';

export type BackgroundStyleType =
  | 'cutting-mat-numbered' // authentic cutting mat with numbered ruler, border, ticks, 45/60 deg angle guides
  | 'cutting-mat-ticks'    // cutting mat with border, ticks, angle guides, but NO numbers
  | 'cutting-mat-minimal'  // cutting mat with dual lines, no ticks, no numbers
  | 'technical-blueprint'  // blueprint with coordinate labels (A-Z, 1-N), title block, millimeter grid
  | 'technical-matrix'     // coordinate markings / crosshairs
  | 'dot-matrix'           // crisp optical dot grid
  | 'plain';               // pure clean surface, NO grid, NO markings

export type GridVariantType = 'dots' | 'lines' | 'cross' | 'dual-grid' | 'none';

export interface BackgroundPreset {
  id: string;
  name: string;
  category: BackgroundCategory;
  styleType: BackgroundStyleType;
  bgColor: string;
  isDark: boolean;
  description: string;
  badge?: string; // e.g. "Numbered Ruler", "Φ 1.618", "Pure Plain", "30° Axonometric", "Coordinates"

  // Grid & Line Hierarchy
  gridColor?: string;
  majorGridColor?: string;
  minorGridColor?: string;
  gridGap?: number;       // default minor gap e.g. 24 or 20
  majorGap?: number;      // major gap e.g. 120 or 100
  lineWidth?: number;
  majorLineWidth?: number;
  dotSize?: number;
  gridType?: GridVariantType;

  // Mat / Surface Features
  hasBorder?: boolean;
  hasNumbers?: boolean;
  hasTicks?: boolean;
  hasAngleGuides?: boolean;
  numberColor?: string;
  tickColor?: string;
  borderColor?: string;
  
  // Dimensions for physical mat boundaries (if applicable)
  matBounds?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };

  texturePattern?: string; // CSS SVG pattern or gradient
}

export interface CustomBackgroundConfig {
  imageData: string;
  displayMode: 'cover' | 'repeat' | 'contain';
  opacity: number;
  overlayGrid: 'none' | 'dots' | 'lines' | 'cross';
}

export interface WorkspaceBackgroundState {
  type: 'preset' | 'custom';
  presetId?: string;
  customColor?: string;
  custom?: CustomBackgroundConfig;
  gridContrast?: number;
  showRulers?: boolean;
}
