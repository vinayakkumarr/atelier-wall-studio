import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import {
  ReactFlow,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  reconnectEdge,
  ReactFlowProvider,
  useReactFlow,
  Panel,
  ViewportPortal,
  MarkerType,
  ConnectionMode,
  type Connection,
} from '@xyflow/react';

import { NoteNode } from './components/nodes/NoteNode';
import { ChecklistNode } from './components/nodes/ChecklistNode';
import { ImageNode } from './components/nodes/ImageNode';
import { LinkNode } from './components/nodes/LinkNode';
import { GroupNode } from './components/nodes/GroupNode';
import { CreativeCardNode } from './components/nodes/CreativeCardNode';
import { HandwritingNode } from './components/nodes/HandwritingNode';
import { HandwritingToolbar } from './components/HandwritingToolbar';
import {
  DEFAULT_HANDWRITING_PREFS,
  HANDWRITING_PREFS_STORAGE_KEY,
  type HandwritingDefaultsPrefs,
} from './constants/handwriting';
import { CustomEdge } from './components/edges/CustomEdge';
import { Navbar } from './components/Navbar';
import { CreationDock } from './components/CreationDock';
import { ContextMenu } from './components/ContextMenu';
import { CommandMenu } from './components/CommandMenu';
import { ShortcutModal } from './components/ShortcutModal';
import { BackgroundPicker } from './components/BackgroundPicker';
import { WorkspaceSurface } from './components/WorkspaceSurface';
import { ToastContainer } from './components/Toast';
import { BatchActionBar } from './components/BatchActionBar';
import { WallManagerModal } from './components/WallManagerModal';
import { ViewportControls } from './components/ViewportControls';
import { EmptyCanvasGuide } from './components/EmptyCanvasGuide';
import { AppearanceStudioModal } from './components/AppearanceStudioModal';
import {
  AtelierMark,
  AtelierWallDescriptor,
  AtelierWordmark,
} from './components/icons/AtelierBrand';
import { OverlapProvider } from './context/OverlapContext';
import { AdaptiveThemeProvider } from './context/AdaptiveThemeContext';
import {
  LiquidGlassProvider,
  LiquidGlassFilterDefs,
  useGlassSurface,
} from './context/LiquidGlassContext';
import {
  buildAdaptiveTheme,
  derivePresetWithCustomColor,
  sampleImageSurface,
  type ImageSurfaceSample,
} from './utils/adaptiveTheme';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { resolveInkHexForCardColor } from './constants/theme';
import { exportCanvasToPng, exportCanvasToSvg } from './utils/exportBlueprint';
import { formatSavedToastLabel, saveExportFile } from './utils/nativeExport';
import { formatShortcut } from './utils/shortcuts';
import { usePresence, getMotionDuration } from './hooks/usePresence';
import { useCanvasHistory } from './hooks/useCanvasHistory';
import { useToastEngine } from './hooks/useToastEngine';
import {
  resolveCardOverlaps,
  distributeNodesHorizontally,
  distributeNodesVertically,
  alignNodes,
  bringToFront,
  sendToBack,
  bringForward,
  sendBackward,
  detectOverlaps,
  arrangeNodesInCleanGrid,
  findOpenSpawnPosition,
  computeAlignmentGuides,
  type AlignmentGuideSet,
} from './utils/cardArrangement';

import {
  loadInitialData,
  persistCanvas,
  writeSyncRecoverySnapshot,
  clearSyncRecoverySnapshot,
  createNewWall,
  duplicateExistingWall,
  deleteExistingWall,
  switchActiveWall,
  renameExistingWall,
  exportBackup,
  importBackup,
  clearAllData,
} from './db';
import type {
  CustomNode,
  CustomEdge as CustomEdgeType,
  CardColor,
  CanvasContextMenuState,
  WorkspaceBackgroundState,
  CustomBackgroundConfig,
  WallRecord,
  WallCategory,
} from './types';
import {
  BACKGROUND_PRESETS,
  DEFAULT_BACKGROUND_STATE,
} from './constants/backgrounds';
import { DrawingToolbar } from './components/drawing/DrawingToolbar';
import { FreehandStrokeLayer } from './components/drawing/FreehandStrokeLayer';
import { DrawingOverlay } from './components/drawing/DrawingOverlay';
import {
  DEFAULT_FAVORITE_PENS,
  DRAWING_PREFS_STORAGE_KEY,
  DRAW_TOOL_DEFAULTS,
  FAVORITE_PENS_STORAGE_KEY,
  getStrokeBounds,
  translateStroke,
} from './utils/drawingEngine';
import type {
  DrawingInkTool,
  DrawingStroke,
  DrawingTool,
  EraserMode,
  FavoritePenPreset,
  HandwritingNodeData,
} from './types';

interface StoredDrawingPrefs {
  tool: DrawingTool;
  color: string;
  widths: Record<DrawingInkTool, number>;
  opacities: Record<DrawingInkTool, number>;
  eraserMode: EraserMode;
  eraserSize: number;
  palmRejection: boolean;
  strokesBehindCards: boolean;
}

const DEFAULT_STORED_DRAWING_PREFS: StoredDrawingPrefs = {
  tool: 'pen',
  color: '#f4f4f5',
  widths: {
    pen: DRAW_TOOL_DEFAULTS.pen.width,
    pencil: DRAW_TOOL_DEFAULTS.pencil.width,
    marker: DRAW_TOOL_DEFAULTS.marker.width,
    highlighter: DRAW_TOOL_DEFAULTS.highlighter.width,
  },
  opacities: {
    pen: DRAW_TOOL_DEFAULTS.pen.opacity,
    pencil: DRAW_TOOL_DEFAULTS.pencil.opacity,
    marker: DRAW_TOOL_DEFAULTS.marker.opacity,
    highlighter: DRAW_TOOL_DEFAULTS.highlighter.opacity,
  },
  eraserMode: 'precision',
  eraserSize: 22,
  palmRejection: true,
  strokesBehindCards: false,
};

function readStoredDrawingPrefs(): StoredDrawingPrefs {
  try {
    const raw = localStorage.getItem(DRAWING_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_STORED_DRAWING_PREFS;
    const parsed = JSON.parse(raw);
    return {
      tool: parsed.tool || 'pen',
      color: typeof parsed.color === 'string' ? parsed.color : '#f4f4f5',
      widths: { ...DEFAULT_STORED_DRAWING_PREFS.widths, ...(parsed.widths || {}) },
      opacities: { ...DEFAULT_STORED_DRAWING_PREFS.opacities, ...(parsed.opacities || {}) },
      eraserMode: parsed.eraserMode === 'stroke' ? 'stroke' : 'precision',
      eraserSize: typeof parsed.eraserSize === 'number' ? parsed.eraserSize : 22,
      palmRejection: typeof parsed.palmRejection === 'boolean' ? parsed.palmRejection : true,
      strokesBehindCards: Boolean(parsed.strokesBehindCards),
    };
  } catch {
    return DEFAULT_STORED_DRAWING_PREFS;
  }
}

function readStoredFavoritePens(): FavoritePenPreset[] {
  try {
    const raw = localStorage.getItem(FAVORITE_PENS_STORAGE_KEY);
    if (!raw) return DEFAULT_FAVORITE_PENS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_FAVORITE_PENS;
  } catch {
    return DEFAULT_FAVORITE_PENS;
  }
}

function readStoredHandwritingPrefs(): HandwritingDefaultsPrefs {
  try {
    const raw = localStorage.getItem(HANDWRITING_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_HANDWRITING_PREFS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_HANDWRITING_PREFS, ...parsed };
  } catch {
    return DEFAULT_HANDWRITING_PREFS;
  }
}

const nodeTypes = {
  note: NoteNode,
  checklist: ChecklistNode,
  image: ImageNode,
  link: LinkNode,
  group: GroupNode,
  creative: CreativeCardNode,
  handwriting: HandwritingNode,
};

const edgeTypes = {
  custom: CustomEdge,
};

const MinimapGlassShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { style: glassStyle } = useGlassSurface('controls', 'chrome');
  return (
    <div
      style={glassStyle}
      className="pointer-events-auto ui-chrome ui-glass-radius border overflow-hidden p-1 popover-animate-up transition-colors duration-200"
    >
      {children}
    </div>
  );
};

function IdeaWallCanvas() {
  const [boardName, setBoardName] = useState('Studio Board');
  const [walls, setWalls] = useState<WallRecord[]>([]);
  const [activeWallId, setActiveWallId] = useState<string>('wall-studio-default');
  const [isWallManagerOpen, setIsWallManagerOpen] = useState(false);
  const [isWallTransitioning, setIsWallTransitioning] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<CustomNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<CustomEdgeType>([]);
  const [strokes, setStrokes] = useState<DrawingStroke[]>([]);
  const [isDrawMode, setIsDrawMode] = useState(false);
  const [isHandwritingToolActive, setIsHandwritingToolActive] = useState(false);
  const [handwritingPrefs, setHandwritingPrefs] = useState<HandwritingDefaultsPrefs>(
    readStoredHandwritingPrefs
  );
  const [drawingPrefs, setDrawingPrefs] = useState<StoredDrawingPrefs>(readStoredDrawingPrefs);
  const [favoritePens, setFavoritePens] = useState<FavoritePenPreset[]>(readStoredFavoritePens);
  const [selectedStrokeIds, setSelectedStrokeIds] = useState<Set<string>>(() => new Set());
  const [lassoPoints, setLassoPoints] = useState<{ x: number; y: number }[]>([]);
  const liveStrokeSvgRef = useRef<SVGPathElement | null>(null);
  const [isReady, setIsReady] = useState(false);
  const { shouldRender: showSplash, isExiting: isSplashExiting } = usePresence(!isReady, 220);
  const [showMinimap, setShowMinimap] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [backgroundState, setBackgroundState] = useState<WorkspaceBackgroundState>(
    DEFAULT_BACKGROUND_STATE
  );
  const [isBgPickerOpen, setIsBgPickerOpen] = useState(false);
  const [isAppearanceOpen, setIsAppearanceOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);
  const [isMobileTagsOpen, setIsMobileTagsOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<CanvasContextMenuState | null>(null);
  const [customSurfaceSample, setCustomSurfaceSample] = useState<ImageSurfaceSample>({
    bgHex: '#0b0c0f',
    isDark: true,
    accentHex: '#3b82f6',
  });
  const {
    toasts,
    addToast,
    removeToast,
    clearAllToasts,
    pauseToasts,
    resumeToasts,
  } = useToastEngine();

  const { screenToFlowPosition, setCenter, fitView, zoomIn, zoomOut } = useReactFlow();
  const { takeSnapshot, undo, redo, canUndo, canRedo } = useCanvasHistory();
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInitialFitRef = useRef(false);

  // Global snapshot subscriber for decoupled card operations
  useEffect(() => {
    const handleSnapshot = () => {
      takeSnapshot(nodes, edges, strokes);
    };
    window.addEventListener('take-canvas-snapshot', handleSnapshot);
    return () => window.removeEventListener('take-canvas-snapshot', handleSnapshot);
  }, [nodes, edges, strokes, takeSnapshot]);

  // Persist drawing tool preferences & favorite pens
  useEffect(() => {
    try {
      localStorage.setItem(DRAWING_PREFS_STORAGE_KEY, JSON.stringify(drawingPrefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [drawingPrefs]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITE_PENS_STORAGE_KEY, JSON.stringify(favoritePens));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoritePens]);

  // Global toast subscriber for decoupled node/picker validation errors
  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ type?: 'success' | 'info' | 'warning' | 'error'; message?: string }>).detail;
      if (detail?.message) {
        addToast(detail.type || 'info', detail.message);
      }
    };
    window.addEventListener('show-canvas-toast', handleToastEvent);
    return () => window.removeEventListener('show-canvas-toast', handleToastEvent);
  }, [addToast]);

  const handleAndroidBackRef = useRef<() => boolean>(() => false);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listenerPromise = CapacitorApp.addListener('backButton', () => {
      const handled = handleAndroidBackRef.current();
      if (!handled) {
        void CapacitorApp.minimizeApp();
      }
    });
    return () => {
      void listenerPromise.then((handle) => handle.remove());
    };
  }, []);

  // Initial load
  useEffect(() => {
    async function init() {
      const data = await loadInitialData();
      if (data.walls) setWalls(data.walls);
      if (data.activeWallId) setActiveWallId(data.activeWallId);
      setBoardName(data.boardName);
      setNodes(data.nodes);
      setEdges(data.edges);
      setStrokes(data.strokes || []);
      if (data.background) setBackgroundState(data.background);
      setIsReady(true);
    }
    init();
  }, [setNodes, setEdges]);

  // Frame initial board after IndexedDB hydration completes
  useEffect(() => {
    if (!isReady || hasInitialFitRef.current) return;
    hasInitialFitRef.current = true;
    const timer = setTimeout(() => {
      if (nodes.length > 0) {
        fitView({
          padding: { top: '116px', right: '48px', bottom: '96px', left: '48px' },
          maxZoom: 0.85,
          minZoom: 0.08,
          duration: getMotionDuration(280),
        });
      } else {
        setCenter(0, 0, { zoom: 0.9, duration: getMotionDuration(280) });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [isReady, nodes.length, fitView, setCenter]);

  const hasPendingSaveRef = useRef(false);
  const saveGenerationRef = useRef(0);
  const latestPersistRef = useRef({
    nodes,
    edges,
    boardName,
    backgroundState,
    activeWallId,
    strokes,
    isReady,
  });

  const writePendingSyncCheckpoint = useCallback(() => {
    const snap = latestPersistRef.current;
    if (!snap.isReady || !hasPendingSaveRef.current) return;
    writeSyncRecoverySnapshot({
      activeWallId: snap.activeWallId,
      boardName: snap.boardName,
      nodes: snap.nodes,
      edges: snap.edges,
      strokes: snap.strokes,
      background: snap.backgroundState,
      updatedAt: Date.now(),
    });
  }, []);

  const flushPersistNow = useCallback(async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const snap = latestPersistRef.current;
    if (!snap.isReady) return;
    const gen = saveGenerationRef.current;
    writePendingSyncCheckpoint();
    await persistCanvas(
      snap.nodes,
      snap.edges,
      snap.boardName,
      undefined,
      snap.backgroundState,
      snap.activeWallId,
      snap.strokes
    );
    if (saveGenerationRef.current === gen) {
      hasPendingSaveRef.current = false;
    }
  }, [writePendingSyncCheckpoint]);

  // Synchronously capture latest committed state and schedule fast auto-save
  useLayoutEffect(() => {
    latestPersistRef.current = {
      nodes,
      edges,
      boardName,
      backgroundState,
      activeWallId,
      strokes,
      isReady,
    };

    if (!isReady) return;

    saveGenerationRef.current += 1;
    const gen = saveGenerationRef.current;
    hasPendingSaveRef.current = true;

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      saveTimeoutRef.current = null;
      void persistCanvas(
        nodes,
        edges,
        boardName,
        undefined,
        backgroundState,
        activeWallId,
        strokes
      ).then(() => {
        if (saveGenerationRef.current === gen) {
          hasPendingSaveRef.current = false;
        }
      });
    }, 180);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [nodes, edges, strokes, boardName, backgroundState, activeWallId, isReady]);

  // Synchronously checkpoint pending edits on unload/hide and trigger immediate IDB flush
  useEffect(() => {
    const handleUnloadOrHide = () => {
      if (!hasPendingSaveRef.current || !latestPersistRef.current.isReady) return;
      writePendingSyncCheckpoint();
      void flushPersistNow();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleUnloadOrHide();
      }
    };
    window.addEventListener('beforeunload', handleUnloadOrHide);
    window.addEventListener('pagehide', handleUnloadOrHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', handleUnloadOrHide);
      window.removeEventListener('pagehide', handleUnloadOrHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [writePendingSyncCheckpoint, flushPersistNow]);

  // Active Background Resolution
  const basePreset = useMemo(() => {
    if (backgroundState.type === 'preset') {
      return (
        BACKGROUND_PRESETS.find((p) => p.id === backgroundState.presetId) ||
        BACKGROUND_PRESETS[0]
      );
    }
    return null;
  }, [backgroundState.type, backgroundState.presetId]);

  const activePreset = useMemo(() => {
    if (!basePreset) return null;
    return derivePresetWithCustomColor(basePreset, backgroundState.customColor);
  }, [basePreset, backgroundState.customColor]);

  // Sample custom uploaded image luminance & accent when active
  useEffect(() => {
    if (backgroundState.type !== 'custom' || !backgroundState.custom?.imageData) return;
    let cancelled = false;
    sampleImageSurface(
      backgroundState.custom.imageData,
      backgroundState.custom.opacity ?? 0.35,
      '#09090b'
    ).then((sample) => {
      if (!cancelled) setCustomSurfaceSample(sample);
    });
    return () => {
      cancelled = true;
    };
  }, [backgroundState]);

  // Context-aware adaptive theme tokens derived automatically from current canvas surface
  const adaptiveTheme = useMemo(() => {
    if (backgroundState.type === 'custom' && backgroundState.custom?.imageData) {
      return buildAdaptiveTheme({
        bgColor: customSurfaceSample.bgHex,
        isDarkHint: customSurfaceSample.isDark,
        accentHint: customSurfaceSample.accentHex,
      });
    }
    const preset = activePreset || BACKGROUND_PRESETS[0];
    return buildAdaptiveTheme({
      bgColor: preset.bgColor,
      isDarkHint: preset.isDark,
      accentHint: preset.numberColor || preset.majorGridColor,
      borderHint: preset.borderColor,
    });
  }, [backgroundState, activePreset, customSurfaceSample]);

  // Keep document root variables synchronized and snap transitions when Dark/Light polarity flips
  const prevThemeLightRef = useRef<boolean | null>(null);
  useLayoutEffect(() => {
    const rootEl = document.documentElement;
    const polarityChanged =
      prevThemeLightRef.current !== null && prevThemeLightRef.current !== adaptiveTheme.isLight;
    prevThemeLightRef.current = adaptiveTheme.isLight;

    if (polarityChanged) {
      rootEl.setAttribute('data-theme-snap', 'true');
    }

    Object.entries(adaptiveTheme.cssVars).forEach(([key, value]) => {
      rootEl.style.setProperty(key, value);
    });

    if (polarityChanged) {
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          rootEl.removeAttribute('data-theme-snap');
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }
  }, [adaptiveTheme]);

  const activeMatName = useMemo(() => {
    if (backgroundState.type === 'custom') return 'Custom';
    if (!activePreset) return 'Surface';
    return backgroundState.customColor ? `${activePreset.name} · Custom` : activePreset.name;
  }, [backgroundState.type, backgroundState.customColor, activePreset]);

  // Active Theme Accent Color
  const themeAccent = adaptiveTheme.accentHex;

  // Edge connection
  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) {
        return;
      }
      takeSnapshot(nodes, edges, strokes);
      const strokeColor = adaptiveTheme.edgeDefaultStroke;

      const newEdge: CustomEdgeType = {
        ...connection,
        id: `edge-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        type: 'custom',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 11,
          height: 11,
          color: strokeColor,
        },
        style: { stroke: strokeColor, strokeWidth: 1.5 },
      } as CustomEdgeType;
      setEdges((eds) => addEdge(newEdge, eds));
      addToast('info', 'Edge connected');
    },
    [nodes, edges, strokes, takeSnapshot, setEdges, addToast, adaptiveTheme.edgeDefaultStroke]
  );

  // Edge reconnection
  const onReconnect = useCallback(
    (oldEdge: CustomEdgeType, newConnection: Connection) => {
      takeSnapshot(nodes, edges, strokes);
      setEdges((els) => reconnectEdge(oldEdge, newConnection, els));
      addToast('info', 'Edge reconnected');
    },
    [nodes, edges, strokes, takeSnapshot, setEdges, addToast]
  );

  // Edge click selection
  const onEdgeClick = useCallback(
    (_event: React.MouseEvent, edge: CustomEdgeType) => {
      setEdges((eds) =>
        eds.map((e) => ({
          ...e,
          selected: e.id === edge.id,
        }))
      );
    },
    [setEdges]
  );

  // Wall Management Handlers
  const handleSelectWall = useCallback(
    async (targetWallId: string) => {
      if (targetWallId === activeWallId) return;

      setIsWallTransitioning(true);
      await flushPersistNow();
      setWalls((prev) =>
        prev.map((w) =>
          w.id === activeWallId
            ? { ...w, name: boardName, nodes, edges, strokes, background: backgroundState, updatedAt: Date.now() }
            : w
        )
      );
      const targetWall = await switchActiveWall(targetWallId);

      setActiveWallId(targetWall.id);
      setBoardName(targetWall.name);
      setNodes(targetWall.nodes || []);
      setEdges(targetWall.edges || []);
      setStrokes(targetWall.strokes || []);
      setSelectedStrokeIds(new Set());
      if (targetWall.background) setBackgroundState(targetWall.background);

      setTimeout(() => {
        fitView({
          padding: { top: '116px', right: '48px', bottom: '96px', left: '48px' },
          maxZoom: 0.9,
          duration: getMotionDuration(340),
        });
        setIsWallTransitioning(false);
      }, 110);

      addToast('info', `Switched to wall: ${targetWall.name}`);
    },
    [activeWallId, nodes, edges, strokes, boardName, backgroundState, flushPersistNow, setNodes, setEdges, fitView, addToast]
  );

  const handleCreateWall = useCallback(
    async (
      name: string,
      category: WallCategory,
      template: 'blank' | 'technical' | 'sprint' | 'moodboard'
    ) => {
      setIsWallTransitioning(true);
      await flushPersistNow();
      const syncedWalls = (w: WallRecord) =>
        w.id === activeWallId
          ? { ...w, name: boardName, nodes, edges, strokes, background: backgroundState, updatedAt: Date.now() }
          : w;
      const newWall = await createNewWall(name, category, undefined, template);

      setWalls((prev) => [...prev.map(syncedWalls), newWall]);
      setActiveWallId(newWall.id);
      setBoardName(newWall.name);
      setNodes(newWall.nodes || []);
      setEdges(newWall.edges || []);
      setStrokes(newWall.strokes || []);
      setSelectedStrokeIds(new Set());
      if (newWall.background) setBackgroundState(newWall.background);

      setTimeout(() => {
        fitView({
          padding: { top: '116px', right: '48px', bottom: '96px', left: '48px' },
          maxZoom: 0.9,
          duration: getMotionDuration(340),
        });
        setIsWallTransitioning(false);
      }, 110);

      addToast('success', `Created wall: ${newWall.name}`);
    },
    [activeWallId, nodes, edges, strokes, boardName, backgroundState, flushPersistNow, setNodes, setEdges, fitView, addToast]
  );

  const handleDuplicateWall = useCallback(
    async (wallId: string) => {
      if (wallId === activeWallId) {
        await flushPersistNow();
      }
      const clone = await duplicateExistingWall(wallId);
      setWalls((prev) => [...prev, clone]);
      addToast('success', `Duplicated wall: ${clone.name}`);
    },
    [activeWallId, flushPersistNow, addToast]
  );

  const handleDeleteWall = useCallback(
    async (wallId: string) => {
      try {
        const { remainingWalls, newActiveWall } = await deleteExistingWall(wallId);
        setWalls(remainingWalls);

        if (wallId === activeWallId) {
          setActiveWallId(newActiveWall.id);
          setBoardName(newActiveWall.name);
          setNodes(newActiveWall.nodes || []);
          setEdges(newActiveWall.edges || []);
          setStrokes(newActiveWall.strokes || []);
          setSelectedStrokeIds(new Set());
          if (newActiveWall.background) setBackgroundState(newActiveWall.background);
          setTimeout(
            () =>
              fitView({
                padding: { top: '116px', right: '48px', bottom: '96px', left: '48px' },
                maxZoom: 0.9,
                duration: getMotionDuration(340),
              }),
            80
          );
        }
        addToast('info', 'Wall deleted');
      } catch (err: any) {
        addToast('error', err.message);
      }
    },
    [activeWallId, setNodes, setEdges, fitView, addToast]
  );

  const handleRenameWall = useCallback(
    async (wallId: string, newName: string) => {
      await renameExistingWall(wallId, newName);
      setWalls((prev) =>
        prev.map((w) => (w.id === wallId ? { ...w, name: newName, updatedAt: Date.now() } : w))
      );
      if (wallId === activeWallId) {
        setBoardName(newName);
      }
      addToast('info', `Renamed wall to "${newName}"`);
    },
    [activeWallId, addToast]
  );

  // Undo / Redo
  const handleUndo = useCallback(() => {
    const succeeded = undo(nodes, edges, strokes, (newNodes, newEdges, newStrokes) => {
      setNodes(newNodes);
      setEdges(newEdges);
      setStrokes(newStrokes);
      setSelectedStrokeIds(new Set());
    });
    if (succeeded) addToast('info', 'Action undone');
  }, [undo, nodes, edges, strokes, setNodes, setEdges, addToast]);

  const handleRedo = useCallback(() => {
    const succeeded = redo(nodes, edges, strokes, (newNodes, newEdges, newStrokes) => {
      setNodes(newNodes);
      setEdges(newEdges);
      setStrokes(newStrokes);
      setSelectedStrokeIds(new Set());
    });
    if (succeeded) addToast('info', 'Action redone');
  }, [redo, nodes, edges, strokes, setNodes, setEdges, addToast]);

  const handleAutoFitView = useCallback(() => {
    if (nodes.length === 0) {
      setCenter(0, 0, { zoom: 1.0, duration: 350 });
      addToast('info', 'Canvas centered at origin');
      return;
    }
    fitView({
      padding: { top: '116px', right: '48px', bottom: '96px', left: '48px' },
      minZoom: 0.08,
      maxZoom: 0.92,
      duration: 350,
    });
    addToast('info', `Framed all ${nodes.length} cards`);
  }, [nodes.length, fitView, setCenter, addToast]);

  const handleResetZoom = useCallback(() => {
    if (nodes.length === 0) {
      setCenter(0, 0, { zoom: 1.0, duration: 350 });
      addToast('info', 'View reset to 100% scale');
      return;
    }
    let sumX = 0;
    let sumY = 0;
    nodes.forEach((n) => {
      const w = (n.style?.width as number) || (n.measured?.width as number) || 320;
      const h = (n.style?.height as number) || (n.measured?.height as number) || 200;
      sumX += n.position.x + w / 2;
      sumY += n.position.y + h / 2;
    });
    const centerX = sumX / nodes.length;
    const centerY = sumY / nodes.length;
    setCenter(centerX, centerY, { zoom: 1.0, duration: 350 });
    addToast('info', 'View centered at 100% scale');
  }, [nodes, setCenter, addToast]);

  const handleToggleRulers = useCallback(() => {
    setBackgroundState((prev) => {
      const nextRulers = prev.showRulers === false;
      addToast('info', nextRulers ? 'Numbered grid rulers enabled' : 'Numbered grid rulers hidden');
      return {
        ...prev,
        showRulers: nextRulers,
      };
    });
  }, [addToast]);

  // Background Selection Handlers
  const syncMonochromeInkForSurface = useCallback((nextIsLight: boolean) => {
    setDrawingPrefs((prev) => {
      const hex = prev.color.toLowerCase();
      if (nextIsLight && hex === '#f4f4f5') {
        return { ...prev, color: '#18181b' };
      }
      if (!nextIsLight && hex === '#18181b') {
        return { ...prev, color: '#f4f4f5' };
      }
      return prev;
    });
  }, []);

  const handleSelectBgPreset = useCallback((presetId: string) => {
    setBackgroundState((prev) => ({
      ...prev,
      type: 'preset',
      presetId,
      customColor: undefined,
    }));
    const p = BACKGROUND_PRESETS.find((b) => b.id === presetId);
    if (p) {
      syncMonochromeInkForSurface(!p.isDark);
      addToast('info', `Surface: ${p.name}`);
    }
  }, [addToast, syncMonochromeInkForSurface]);

  const handleUpdateCustomBgColor = useCallback((customColor: string | undefined) => {
    const targetHex = customColor || activePreset?.bgColor || '#09090b';
    syncMonochromeInkForSurface(buildAdaptiveTheme({ bgColor: targetHex }).isLight);
    setBackgroundState((prev) => ({
      ...prev,
      type: 'preset',
      presetId: prev.presetId || BACKGROUND_PRESETS[0].id,
      customColor,
    }));
  }, [activePreset, syncMonochromeInkForSurface]);

  const handleApplyCustomBg = useCallback((config: CustomBackgroundConfig) => {
    setBackgroundState((prev) => ({
      ...prev,
      type: 'custom',
      customColor: undefined,
      custom: config,
    }));
    addToast('success', 'Custom surface applied');
  }, [addToast]);

  const handleUpdateBgContrast = useCallback((gridContrast: number) => {
    setBackgroundState((prev) => ({
      ...prev,
      gridContrast,
    }));
  }, []);

  // Create node at target coordinates
  const createNode = useCallback(
    (
      type: 'note' | 'checklist' | 'image' | 'link' | 'group' | 'creative',
      position?: { x: number; y: number },
      initialData?: Record<string, any>
    ) => {
      takeSnapshot(nodes, edges, strokes);

      const defaultWidth = type === 'group' ? 440 : type === 'creative' ? 360 : 320;
      const defaultHeight = type === 'group' ? 320 : 220;

      const centerPos = screenToFlowPosition({
        x: window.innerWidth / 2 - defaultWidth / 2,
        y: window.innerHeight / 2 - defaultHeight / 2,
      });

      const pos =
        position ||
        (type === 'group'
          ? { x: Math.round(centerPos.x), y: Math.round(centerPos.y) }
          : findOpenSpawnPosition(nodes, centerPos, defaultWidth, defaultHeight, 24));

      const colors: CardColor[] = ['slate', 'blue', 'emerald', 'amber', 'orange', 'red', 'pink', 'rose', 'purple'];
      const randomColor = colors[Math.floor(Math.random() * colors.length)];
      const id = `${type}-${Date.now()}`;

      const typeLabelMap: Record<typeof type, string> = {
        note: 'Note',
        checklist: 'Tasks',
        creative: 'Specimen',
        image: 'Image',
        link: 'Link',
        group: 'Zone',
      };

      let newNode: CustomNode;

      switch (type) {
        case 'creative':
          newNode = {
            id,
            type: 'creative',
            position: pos,
            data: {
              title: initialData?.title || 'Specimen',
              content: initialData?.content || 'Core aesthetic thesis, architectural constraints, and visual notes.',
              shape: 'rounded',
              layout: 'standard',
              fontFamily: 'sans',
              borderStyle: 'solid',
              borderWidth: 1,
              bgType: 'solid',
              gradientPreset: 'none',
              effect: 'subtle',
              opacity: 1,
              color: 'blue',
              tags: ['design'],
              pinned: false,
              collapsed: false,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              ...initialData,
            },
          };
          break;
        case 'checklist':
          newNode = {
            id,
            type: 'checklist',
            position: pos,
            style: { width: 320 },
            data: {
              title: initialData?.title || 'Tasks',
              items: initialData?.items || [{ id: `item-1`, text: 'Initial item', done: false }],
              color: 'emerald',
              tags: [],
              pinned: false,
              collapsed: false,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              ...initialData,
            },
          };
          break;
        case 'image':
          newNode = {
            id,
            type: 'image',
            position: pos,
            style: { width: 320 },
            data: {
              title: initialData?.title || 'Image',
              imageData: initialData?.imageData || '',
              caption: initialData?.caption || '',
              color: 'purple',
              tags: [],
              pinned: false,
              collapsed: false,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              ...initialData,
            },
          };
          break;
        case 'link':
          newNode = {
            id,
            type: 'link',
            position: pos,
            style: { width: 320 },
            data: {
              title: initialData?.title || 'Link',
              url: initialData?.url || '',
              description: initialData?.description || '',
              color: 'blue',
              tags: [],
              pinned: false,
              collapsed: false,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              ...initialData,
            },
          };
          break;
        case 'group':
          newNode = {
            id,
            type: 'group',
            position: pos,
            style: { width: 440, height: 320 },
            data: {
              label: initialData?.label || 'ZONE',
              color: 'slate',
              createdAt: Date.now(),
              ...initialData,
            },
          };
          break;
        case 'note':
        default:
          newNode = {
            id,
            type: 'note',
            position: pos,
            style: { width: 320 },
            data: {
              title: initialData?.title || 'Untitled Note',
              content: initialData?.content || '',
              color: randomColor,
              tags: [],
              pinned: false,
              collapsed: false,
              isMarkdownPreview: false,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              ...initialData,
            },
          };
          break;
      }

      setNodes((nds) => [...nds, newNode]);
      addToast('success', `Created ${typeLabelMap[type]}`);
    },
    [nodes, edges, strokes, screenToFlowPosition, setNodes, takeSnapshot, addToast]
  );

  // Create handwritten text object at target world coordinates and immediately enter keyboard editing
  const createHandwritingAt = useCallback(
    (flowPos: { x: number; y: number }) => {
      takeSnapshot(nodes, edges, strokes);
      const id = `handwriting-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const now = Date.now();
      const defaultColor = adaptiveTheme.isLight ? '#18181b' : '#f4f4f5';
      const newNode: CustomNode = {
        id,
        type: 'handwriting',
        position: {
          x: Math.round(flowPos.x),
          y: Math.round(flowPos.y),
        },
        initialWidth: 260,
        initialHeight: 64,
        style: { width: 260, minHeight: 64 },
        selected: true,
        data: {
          text: '',
          fontStyle: handwritingPrefs.fontStyle,
          fontSize: handwritingPrefs.fontSize,
          color: defaultColor,
          letterSpacing: handwritingPrefs.letterSpacing,
          lineHeight: handwritingPrefs.lineHeight,
          textAlign: handwritingPrefs.textAlign,
          opacity: handwritingPrefs.opacity,
          rotation: 0,
          autoFocus: true,
          createdAt: now,
          updatedAt: now,
        } satisfies HandwritingNodeData,
      };
      setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), newNode]);
      setIsHandwritingToolActive(false);
    },
    [nodes, edges, strokes, takeSnapshot, adaptiveTheme.isLight, handwritingPrefs, setNodes]
  );

  // Double click on canvas to spawn note (or single-click to place Handwritten Text when tool active)
  const onPaneClick = useCallback(
    (event: MouseEvent | React.MouseEvent) => {
      setContextMenu(null);
      if (isHandwritingToolActive) {
        const pos = screenToFlowPosition({ x: event.clientX - 16, y: event.clientY - 22 });
        createHandwritingAt(pos);
        return;
      }
      if (event.detail === 2) {
        const pos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        createNode('note', pos);
      }
    },
    [isHandwritingToolActive, screenToFlowPosition, createHandwritingAt, createNode]
  );

  // Right-click context menu on empty canvas
  const onPaneContextMenu = useCallback(
    (event: MouseEvent | React.MouseEvent) => {
      event.preventDefault();
      const flowPos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      setContextMenu({
        x: event.clientX,
        y: event.clientY,
        flowX: flowPos.x,
        flowY: flowPos.y,
        isDrawMode,
      });
    },
    [screenToFlowPosition, isDrawMode]
  );

  // Global Clipboard Paste
  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl && ['INPUT', 'TEXTAREA'].includes(activeEl.tagName)) {
        return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                createNode('image', undefined, {
                  imageData: reader.result,
                  title: 'Pasted Image',
                });
              }
            };
            reader.readAsDataURL(file);
            return;
          }
        }
      }

      const text = e.clipboardData.getData('text');
      if (text) {
        if (text.startsWith('http://') || text.startsWith('https://')) {
          createNode('link', undefined, { url: text, title: 'Reference Link' });
        } else {
          createNode('note', undefined, {
            title: text.slice(0, 28) || 'Pasted Note',
            content: text,
          });
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [createNode]);

  // Jump to card from search
  const handleSelectNode = useCallback(
    (nodeId: string, position: { x: number; y: number }) => {
      setCenter(position.x + 160, position.y + 110, { zoom: 1.0, duration: 400 });
      setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          selected: n.id === nodeId,
        }))
      );
    },
    [setCenter, setNodes]
  );

  // Auto-arrange cards into clean non-overlapping grid using real card dimensions
  const handleAutoArrange = () => {
    takeSnapshot(nodes, edges, strokes);
    setNodes((nds) => arrangeNodesInCleanGrid(nds, 32, 32));
    setTimeout(() => {
      fitView({ padding: 0.26, maxZoom: 1.0, minZoom: 0.08, duration: 400 });
    }, 50);
    addToast('info', 'Workspace arranged cleanly');
  };

  // Export JSON
  const handleExportBackup = async () => {
    try {
      await flushPersistNow();
      const json = await exportBackup(boardName, backgroundState);
      const cleanName =
        boardName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || 'studio-board';
      const result = await saveExportFile({
        filename: `${cleanName}-${new Date().toISOString().slice(0, 10)}.json`,
        mimeType: 'application/json;charset=utf-8',
        textContent: json,
        dialogTitle: 'Export Wall Backup (JSON)',
        filters: [{ name: 'Atelier Wall Backup (JSON)', extensions: ['json'] }],
      });
      if (result.cancelled) return;
      if (result.saved) {
        addToast('success', formatSavedToastLabel(result, 'Backup exported'));
      }
    } catch {
      addToast('error', 'Failed to export JSON backup');
    }
  };

  // Export Studio Blueprint (SVG)
  const handleExportSvg = async () => {
    try {
      const result = await exportCanvasToSvg(
        nodes,
        edges,
        boardName,
        activePreset,
        strokes,
        drawingPrefs.strokesBehindCards
      );
      if (!result) {
        addToast('warning', 'Add at least one card or drawing before exporting a blueprint.');
        return;
      }
      if (result.cancelled) return;
      if (result.saved) {
        addToast('success', formatSavedToastLabel(result, 'Studio Blueprint (SVG) exported'));
      }
    } catch {
      addToast('error', 'Failed to export SVG blueprint');
    }
  };

  // Export High-DPI Image (PNG)
  const handleExportPng = async () => {
    try {
      const result = await exportCanvasToPng(
        nodes,
        edges,
        boardName,
        activePreset,
        strokes,
        drawingPrefs.strokesBehindCards
      );
      if (!result) {
        addToast('warning', 'Add at least one card or drawing before exporting an image.');
        return;
      }
      if (result.cancelled) return;
      if (result.saved) {
        addToast('success', formatSavedToastLabel(result, 'High-DPI Image (PNG) exported'));
      }
    } catch {
      addToast('error', 'Failed to export PNG image');
    }
  };

  // Import JSON
  const handleImportBackup = async (jsonString: string) => {
    try {
      takeSnapshot(nodes, edges, strokes);
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      hasPendingSaveRef.current = false;
      const backup = await importBackup(jsonString);
      saveGenerationRef.current += 1;
      hasPendingSaveRef.current = false;
      clearSyncRecoverySnapshot();
      if (backup.walls) setWalls(backup.walls);
      if (backup.activeWallId) setActiveWallId(backup.activeWallId);
      if (backup.boardName) setBoardName(backup.boardName);
      if (backup.background) setBackgroundState(backup.background);
      setNodes(backup.nodes);
      setEdges(backup.edges || []);
      setStrokes(backup.strokes || []);
      setSelectedStrokeIds(new Set());
      setTimeout(() => fitView({ padding: 0.22, maxZoom: 1.0, duration: 300 }), 200);
      addToast('success', `Loaded ${backup.nodes.length} nodes`);
    } catch (err: any) {
      addToast('error', `Import Error: ${err.message}`);
    }
  };

  // Clear Board (confirmed inline inside Board menu; undoable with Ctrl + Z)
  const handleClearBoard = async () => {
    takeSnapshot(nodes, edges, strokes);
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    saveGenerationRef.current += 1;
    hasPendingSaveRef.current = false;
    await clearAllData();
    setNodes([]);
    setEdges([]);
    setStrokes([]);
    setSelectedStrokeIds(new Set());
    addToast('info', `Wall cleared. Press ${formatShortcut('Z')} to undo.`);
  };

  // Node Dragging & Spatial Magnetism
  const enclosedNodesRef = useRef<{ id: string; offsetX: number; offsetY: number }[]>([]);
  const enclosedStrokesRef = useRef<Map<string, DrawingStroke>>(new Map());
  const dragStartGroupPosRef = useRef<{ x: number; y: number } | null>(null);
  const [alignmentGuides, setAlignmentGuides] = useState<AlignmentGuideSet>({
    vertical: null,
    horizontal: null,
  });

  const handleNodeDragStart = useCallback(
    (event: MouseEvent | TouchEvent, node: CustomNode) => {
      takeSnapshot(nodes, edges, strokes);

      // Alt + Drag Fast Duplication
      if ('altKey' in event && event.altKey && node.type !== 'group') {
        const cloneId = `${node.type}-${Date.now()}`;
        const cloneNode: CustomNode = {
          ...node,
          id: cloneId,
          position: { ...node.position },
          selected: false,
        };
        setNodes((nds) => [...nds, cloneNode]);
        addToast('info', 'Cloned via Alt + Drag');
      }

      // Spatial Zone Magnetism: calculate enclosed cards & strokes if dragging a group node
      if (node.type === 'group') {
        const gx = node.position.x;
        const gy = node.position.y;
        const gw = (node.style?.width as number) || (node.measured?.width as number) || 440;
        const gh = (node.style?.height as number) || (node.measured?.height as number) || 320;

        const enclosed = nodes.filter(
          (n) =>
            n.id !== node.id &&
            n.type !== 'group' &&
            n.position.x >= gx &&
            n.position.x <= gx + gw &&
            n.position.y >= gy &&
            n.position.y <= gy + gh
        );

        enclosedNodesRef.current = enclosed.map((n) => ({
          id: n.id,
          offsetX: n.position.x - gx,
          offsetY: n.position.y - gy,
        }));

        const strokeMap = new Map<string, DrawingStroke>();
        strokes.forEach((s) => {
          const b = getStrokeBounds(s);
          const cx = b.minX + b.width / 2;
          const cy = b.minY + b.height / 2;
          if (cx >= gx && cx <= gx + gw && cy >= gy && cy <= gy + gh) {
            strokeMap.set(s.id, s);
          }
        });
        enclosedStrokesRef.current = strokeMap;
        dragStartGroupPosRef.current = { x: gx, y: gy };
      } else {
        enclosedNodesRef.current = [];
        enclosedStrokesRef.current.clear();
        dragStartGroupPosRef.current = null;
      }
    },
    [nodes, edges, strokes, takeSnapshot, setNodes, addToast]
  );

  const handleNodeDrag = useCallback(
    (_event: MouseEvent | TouchEvent, node: CustomNode) => {
      setAlignmentGuides(computeAlignmentGuides(node, nodes, 6));
      if (node.type === 'group') {
        if (enclosedNodesRef.current.length > 0) {
          const enclosedMap = new Map(enclosedNodesRef.current.map((item) => [item.id, item]));
          setNodes((nds) =>
            nds.map((n) => {
              const item = enclosedMap.get(n.id);
              if (item) {
                return {
                  ...n,
                  position: {
                    x: Math.round(node.position.x + item.offsetX),
                    y: Math.round(node.position.y + item.offsetY),
                  },
                };
              }
              return n;
            })
          );
        }
        if (enclosedStrokesRef.current.size > 0 && dragStartGroupPosRef.current) {
          const dx = node.position.x - dragStartGroupPosRef.current.x;
          const dy = node.position.y - dragStartGroupPosRef.current.y;
          setStrokes((prev) =>
            prev.map((s) => {
              const orig = enclosedStrokesRef.current.get(s.id);
              return orig ? translateStroke(orig, dx, dy) : s;
            })
          );
        }
      }
    },
    [nodes, setNodes]
  );

  const handleNodeDragStop = useCallback(() => {
    enclosedNodesRef.current = [];
    enclosedStrokesRef.current.clear();
    dragStartGroupPosRef.current = null;
    setAlignmentGuides({ vertical: null, horizontal: null });
  }, []);

  // Batch Operations on Multi-Selection
  const selectedNodes = useMemo(() => nodes.filter((n) => n.selected), [nodes]);

  const handleBatchColor = useCallback(
    (color: CardColor) => {
      takeSnapshot(nodes, edges, strokes);
      const resolvedInkHex = resolveInkHexForCardColor(color, adaptiveTheme.isLight);
      setNodes((nds) =>
        nds.map((n) => {
          if (!n.selected) return n;
          if (n.type === 'handwriting') {
            return {
              ...n,
              data: {
                ...n.data,
                color: resolvedInkHex,
                updatedAt: Date.now(),
              },
            };
          }
          return {
            ...n,
            data: {
              ...n.data,
              color,
              updatedAt: Date.now(),
            },
          };
        })
      );
      addToast('info', `Updated color for ${selectedNodes.length} items`);
    },
    [nodes, edges, strokes, adaptiveTheme.isLight, takeSnapshot, setNodes, addToast, selectedNodes.length]
  );

  const handleBatchInkColor = useCallback(
    (inkHex: string, takeHistory = true) => {
      if (takeHistory) {
        takeSnapshot(nodes, edges, strokes);
      }
      setNodes((nds) =>
        nds.map((n) =>
          n.selected && n.type === 'handwriting'
            ? {
                ...n,
                data: {
                  ...n.data,
                  color: inkHex,
                  updatedAt: Date.now(),
                },
              }
            : n
        )
      );
      if (takeHistory) {
        addToast('info', `Updated ink color for ${selectedNodes.length} items`);
      }
    },
    [nodes, edges, strokes, takeSnapshot, setNodes, addToast, selectedNodes.length]
  );

  // Overlap Resolution, Alignment & Layering Engine
  const handleResolveOverlaps = useCallback(
    (targetIds?: string[]) => {
      takeSnapshot(nodes, edges, strokes);
      const targetSet =
        targetIds && targetIds.length > 0
          ? new Set(targetIds)
          : selectedNodes.length > 0
          ? new Set(selectedNodes.map((n) => n.id))
          : undefined;

      setNodes((nds) => resolveCardOverlaps(nds, targetSet, 24));
      addToast(
        'success',
        targetSet ? 'Separated overlapping cards' : 'Resolved all canvas card overlaps'
      );
    },
    [nodes, edges, strokes, selectedNodes, takeSnapshot, setNodes, addToast]
  );

  const handleDistributeHorizontal = useCallback(() => {
    if (selectedNodes.length < 2) return;
    takeSnapshot(nodes, edges, strokes);
    setNodes((nds) => distributeNodesHorizontally(selectedNodes, nds, 24));
    addToast('info', 'Distributed horizontally with 24px spacing');
  }, [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]);

  const handleDistributeVertical = useCallback(() => {
    if (selectedNodes.length < 2) return;
    takeSnapshot(nodes, edges, strokes);
    setNodes((nds) => distributeNodesVertically(selectedNodes, nds, 24));
    addToast('info', 'Distributed vertically with 24px spacing');
  }, [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]);

  const handleAlign = useCallback(
    (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
      if (selectedNodes.length < 2) return;
      takeSnapshot(nodes, edges, strokes);
      setNodes((nds) => alignNodes(selectedNodes, nds, alignment));
      addToast('info', `Aligned cards (${alignment})`);
    },
    [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]
  );

  const handleBringToFront = useCallback(
    (targetIds?: string[]) => {
      takeSnapshot(nodes, edges, strokes);
      const ids =
        targetIds && targetIds.length > 0
          ? new Set(targetIds)
          : new Set(selectedNodes.map((n) => n.id));
      if (ids.size === 0) return;
      setNodes((nds) => bringToFront(nds, ids));
      addToast('info', 'Brought to front (highest layer)');
    },
    [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]
  );

  const handleSendToBack = useCallback(
    (targetIds?: string[]) => {
      takeSnapshot(nodes, edges, strokes);
      const ids =
        targetIds && targetIds.length > 0
          ? new Set(targetIds)
          : new Set(selectedNodes.map((n) => n.id));
      if (ids.size === 0) return;
      setNodes((nds) => sendToBack(nds, ids));
      addToast('info', 'Sent to back (bottom layer)');
    },
    [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]
  );

  const handleBringForward = useCallback(
    (targetIds?: string[]) => {
      takeSnapshot(nodes, edges, strokes);
      const ids =
        targetIds && targetIds.length > 0
          ? new Set(targetIds)
          : new Set(selectedNodes.map((n) => n.id));
      if (ids.size === 0) return;
      setNodes((nds) => bringForward(nds, ids));
      addToast('info', 'Moved layer forward');
    },
    [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]
  );

  const handleSendBackward = useCallback(
    (targetIds?: string[]) => {
      takeSnapshot(nodes, edges, strokes);
      const ids =
        targetIds && targetIds.length > 0
          ? new Set(targetIds)
          : new Set(selectedNodes.map((n) => n.id));
      if (ids.size === 0) return;
      setNodes((nds) => sendBackward(nds, ids));
      addToast('info', 'Moved layer backward');
    },
    [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]
  );

  const overlappingNodeIds = useMemo(() => {
    const overlapMap = detectOverlaps(nodes);
    const ids = new Set<string>();
    for (const [id, overlapping] of overlapMap) {
      if (overlapping.length > 0) ids.add(id);
    }
    return ids;
  }, [nodes]);

  const hasSelectedOverlaps = useMemo(() => {
    if (selectedNodes.length < 2) return false;
    return selectedNodes.some((n) => overlappingNodeIds.has(n.id));
  }, [selectedNodes, overlappingNodeIds]);

  const handleDuplicateSingleNode = useCallback(
    (nodeId: string) => {
      const target = nodes.find((n) => n.id === nodeId);
      if (!target) return;
      takeSnapshot(nodes, edges, strokes);
      const newClone: CustomNode = {
        ...target,
        id: `${target.type}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        position: { x: target.position.x + 28, y: target.position.y + 28 },
        selected: true,
        data: {
          ...target.data,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      };
      setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), newClone]);
      addToast('success', 'Duplicated card');
    },
    [nodes, edges, strokes, takeSnapshot, setNodes, addToast]
  );

  const handleDeleteSingleNode = useCallback(
    (nodeId: string) => {
      takeSnapshot(nodes, edges, strokes);
      setNodes((nds) => nds.filter((n) => n.id !== nodeId));
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
      addToast('info', 'Deleted card');
    },
    [nodes, edges, strokes, takeSnapshot, setNodes, setEdges, addToast]
  );

  const handleBatchAlignHorizontal = useCallback(() => {
    if (selectedNodes.length < 2) return;
    takeSnapshot(nodes, edges, strokes);
    const avgY = Math.round(
      selectedNodes.reduce((sum, n) => sum + n.position.y, 0) / selectedNodes.length
    );
    setNodes((nds) =>
      nds.map((n) => (n.selected ? { ...n, position: { ...n.position, y: avgY } } : n))
    );
    addToast('info', 'Aligned selection horizontally');
  }, [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]);

  const handleBatchAlignVertical = useCallback(() => {
    if (selectedNodes.length < 2) return;
    takeSnapshot(nodes, edges, strokes);
    const avgX = Math.round(
      selectedNodes.reduce((sum, n) => sum + n.position.x, 0) / selectedNodes.length
    );
    setNodes((nds) =>
      nds.map((n) => (n.selected ? { ...n, position: { ...n.position, x: avgX } } : n))
    );
    addToast('info', 'Aligned selection vertically');
  }, [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]);

  const handleBatchDuplicate = useCallback(() => {
    if (selectedNodes.length === 0) return;
    takeSnapshot(nodes, edges, strokes);
    const newClones: CustomNode[] = selectedNodes.map((n) => ({
      ...n,
      id: `${n.type}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      position: { x: n.position.x + 32, y: n.position.y + 32 },
      selected: true,
      data: {
        ...n.data,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    }));

    setNodes((nds) => [
      ...nds.map((n) => ({ ...n, selected: false })),
      ...newClones,
    ]);
    addToast('success', `Duplicated ${selectedNodes.length} cards`);
  }, [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]);

  const handleBatchDelete = useCallback(() => {
    if (selectedNodes.length === 0) return;
    takeSnapshot(nodes, edges, strokes);
    const selIds = new Set(selectedNodes.map((n) => n.id));
    setNodes((nds) => nds.filter((n) => !selIds.has(n.id)));
    setEdges((eds) => eds.filter((e) => !selIds.has(e.source) && !selIds.has(e.target)));
    addToast('info', `Deleted ${selectedNodes.length} cards`);
  }, [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, setEdges, addToast]);

  const handleBatchGroup = useCallback(() => {
    if (selectedNodes.length < 2) return;
    takeSnapshot(nodes, edges, strokes);

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    selectedNodes.forEach((n) => {
      const w = (n.style?.width as number) || (n.measured?.width as number) || 320;
      const h = (n.style?.height as number) || (n.measured?.height as number) || 200;
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + w);
      maxY = Math.max(maxY, n.position.y + h);
    });

    const padding = 36;
    const groupWidth = Math.max(340, maxX - minX + padding * 2);
    const groupHeight = Math.max(220, maxY - minY + padding * 2);

    const newGroupId = `group-${Date.now()}`;
    const newGroupNode: CustomNode = {
      id: newGroupId,
      type: 'group',
      position: {
        x: Math.round(minX - padding),
        y: Math.round(minY - padding),
      },
      style: { width: groupWidth, height: groupHeight },
      data: {
        label: 'ZONE: CLUSTER',
        color: 'slate',
        createdAt: Date.now(),
      },
    };

    setNodes((nds) => [newGroupNode, ...nds]);
    addToast('success', `Enclosed ${selectedNodes.length} cards in new Zone Cluster`);
  }, [selectedNodes, nodes, edges, strokes, takeSnapshot, setNodes, addToast]);

  const handleDeselectAll = useCallback(() => {
    setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
  }, [setNodes]);

  // Freehand Drawing & Handwriting Handlers
  const activeInkTool: DrawingInkTool =
    drawingPrefs.tool === 'eraser' || drawingPrefs.tool === 'select'
      ? 'pen'
      : drawingPrefs.tool;
  const activeDrawWidth = drawingPrefs.widths[activeInkTool];
  const activeDrawOpacity = drawingPrefs.opacities[activeInkTool];

  const handleToggleDrawMode = useCallback(() => {
    setIsDrawMode((prev) => {
      const next = !prev;
      if (next) {
        syncMonochromeInkForSurface(adaptiveTheme.isLight);
        setIsHandwritingToolActive(false);
        handleDeselectAll();
        setContextMenu(null);
      } else {
        setSelectedStrokeIds(new Set());
        setLassoPoints([]);
      }
      return next;
    });
  }, [adaptiveTheme.isLight, handleDeselectAll, syncMonochromeInkForSurface]);

  const handleToggleHandwritingTool = useCallback(() => {
    setIsHandwritingToolActive((prev) => {
      const next = !prev;
      if (next) {
        setIsDrawMode(false);
        setSelectedStrokeIds(new Set());
        handleDeselectAll();
        setContextMenu(null);
      }
      return next;
    });
  }, [handleDeselectAll]);

  const selectedHandwritingNode = useMemo(() => {
    if (selectedNodes.length !== 1) return null;
    return selectedNodes[0].type === 'handwriting' ? selectedNodes[0] : null;
  }, [selectedNodes]);

  const handleUpdateSelectedHandwriting = useCallback(
    (updates: Partial<HandwritingNodeData>, takeHistory = false) => {
      if (!selectedHandwritingNode) return;
      if (takeHistory) {
        takeSnapshot(nodes, edges, strokes);
      }
      const targetId = selectedHandwritingNode.id;
      setNodes((nds) =>
        nds.map((n) =>
          n.id === targetId
            ? {
                ...n,
                data: {
                  ...n.data,
                  ...updates,
                  updatedAt: Date.now(),
                },
              }
            : n
        )
      );

      // Persist formatting preferences for subsequent handwritten blocks
      setHandwritingPrefs((prev) => {
        const next: HandwritingDefaultsPrefs = {
          fontStyle: updates.fontStyle ?? prev.fontStyle,
          fontSize: updates.fontSize ?? prev.fontSize,
          letterSpacing: updates.letterSpacing ?? prev.letterSpacing,
          lineHeight: updates.lineHeight ?? prev.lineHeight,
          textAlign: updates.textAlign ?? prev.textAlign,
          opacity: updates.opacity ?? prev.opacity,
        };
        try {
          localStorage.setItem(HANDWRITING_PREFS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [selectedHandwritingNode, nodes, edges, strokes, takeSnapshot, setNodes]
  );

  const handleBeginStrokeHistory = useCallback(() => {
    takeSnapshot(nodes, edges, strokes);
  }, [nodes, edges, strokes, takeSnapshot]);

  const handleCommitStrokes = useCallback(
    (nextStrokes: DrawingStroke[], takeHistoryBefore = false) => {
      if (takeHistoryBefore) {
        takeSnapshot(nodes, edges, strokes);
      }
      setStrokes(nextStrokes);
    },
    [nodes, edges, strokes, takeSnapshot]
  );

  const handleDuplicateSelectedStrokes = useCallback(() => {
    if (selectedStrokeIds.size === 0) return;
    takeSnapshot(nodes, edges, strokes);
    const now = Date.now();
    const cloned: DrawingStroke[] = [];
    const nextIds = new Set<string>();
    strokes.forEach((s) => {
      if (!selectedStrokeIds.has(s.id)) return;
      const moved = translateStroke(s, 28, 28);
      const copyId = `stroke-${now}-${Math.random().toString(36).slice(2, 6)}`;
      cloned.push({ ...moved, id: copyId, createdAt: now, updatedAt: now });
      nextIds.add(copyId);
    });
    setStrokes((prev) => [...prev, ...cloned]);
    setSelectedStrokeIds(nextIds);
    addToast('success', `Duplicated ${cloned.length} ${cloned.length === 1 ? 'stroke' : 'strokes'}`);
  }, [selectedStrokeIds, strokes, nodes, edges, takeSnapshot, addToast]);

  const handleDeleteSelectedStrokes = useCallback(() => {
    if (selectedStrokeIds.size === 0) return;
    takeSnapshot(nodes, edges, strokes);
    const count = selectedStrokeIds.size;
    setStrokes((prev) => prev.filter((s) => !selectedStrokeIds.has(s.id)));
    setSelectedStrokeIds(new Set());
    addToast('info', `Deleted ${count} ${count === 1 ? 'stroke' : 'strokes'}`);
  }, [selectedStrokeIds, strokes, nodes, edges, takeSnapshot, addToast]);

  const handleSaveFavoritePen = useCallback(() => {
    if (drawingPrefs.tool === 'eraser' || drawingPrefs.tool === 'select') return;
    const toolId = drawingPrefs.tool as DrawingInkTool;
    const preset: FavoritePenPreset = {
      id: `fav-${Date.now()}`,
      name: `${DRAW_TOOL_DEFAULTS[toolId].label} ${activeDrawWidth}px`,
      tool: toolId,
      color: drawingPrefs.color,
      width: activeDrawWidth,
      opacity: activeDrawOpacity,
    };
    setFavoritePens((prev) => [...prev.slice(0, 4), preset]);
    addToast('success', `Saved "${preset.name}" favorite`);
  }, [drawingPrefs.tool, drawingPrefs.color, activeDrawWidth, activeDrawOpacity, addToast]);

  const handleApplyFavoritePen = useCallback(
    (preset: FavoritePenPreset) => {
      setDrawingPrefs((prev) => ({
        ...prev,
        tool: preset.tool,
        color: preset.color,
        widths: { ...prev.widths, [preset.tool]: preset.width },
        opacities: { ...prev.opacities, [preset.tool]: preset.opacity },
      }));
    },
    []
  );

  const handleDeleteFavoritePen = useCallback((id: string) => {
    setFavoritePens((prev) => (prev.length > 1 ? prev.filter((f) => f.id !== id) : prev));
  }, []);

  const dismissTopOverlay = useCallback(
    (clearRootSelection = false): boolean => {
      if (contextMenu) {
        setContextMenu(null);
        return true;
      }
      if (isHelpOpen) {
        setIsHelpOpen(false);
        return true;
      }
      if (isAppearanceOpen) {
        setIsAppearanceOpen(false);
        return true;
      }
      if (isBgPickerOpen) {
        setIsBgPickerOpen(false);
        return true;
      }
      if (isWallManagerOpen) {
        setIsWallManagerOpen(false);
        return true;
      }
      if (isSearchOpen) {
        setIsSearchOpen(false);
        return true;
      }
      if (isHandwritingToolActive) {
        setIsHandwritingToolActive(false);
        return true;
      }
      if (isDrawMode) {
        if (selectedStrokeIds.size > 0) {
          setSelectedStrokeIds(new Set());
        } else {
          handleToggleDrawMode();
        }
        return true;
      }
      if (clearRootSelection) {
        if (toasts.length > 0) clearAllToasts();
        handleDeselectAll();
      }
      return false;
    },
    [
      contextMenu,
      isHelpOpen,
      isAppearanceOpen,
      isBgPickerOpen,
      isWallManagerOpen,
      isSearchOpen,
      isHandwritingToolActive,
      isDrawMode,
      selectedStrokeIds.size,
      handleToggleDrawMode,
      toasts.length,
      clearAllToasts,
      handleDeselectAll,
    ]
  );

  useLayoutEffect(() => {
    handleAndroidBackRef.current = () => dismissTopOverlay(false);
  });

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInput = ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName);
      const isModifierActive = e.metaKey || e.ctrlKey;

      // Let unhandled browser Ctrl/Cmd shortcuts (Ctrl+R, Ctrl+F, Ctrl+W, etc.) pass through
      if (isModifierActive) {
        if (e.key.toLowerCase() === 'k') {
          e.preventDefault();
          setIsSearchOpen((prev) => !prev);
        } else if (e.key.toLowerCase() === 'a' && !isInput) {
          e.preventDefault();
          setNodes((nds) => nds.map((n) => ({ ...n, selected: true })));
          addToast('info', `Selected all ${nodes.length} cards`);
        } else if (e.key.toLowerCase() === 'd' && !isInput) {
          e.preventDefault();
          if (isDrawMode && selectedStrokeIds.size > 0) {
            handleDuplicateSelectedStrokes();
          } else {
            handleBatchDuplicate();
          }
        } else if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) {
            handleRedo();
          } else {
            handleUndo();
          }
        } else if (e.key.toLowerCase() === 'y') {
          e.preventDefault();
          handleRedo();
        } else if (e.key === '0') {
          e.preventDefault();
          handleResetZoom();
        } else if (e.key === ']' && !isInput) {
          e.preventDefault();
          handleBringToFront();
        } else if (e.key === '[' && !isInput) {
          e.preventDefault();
          handleSendToBack();
        }
        return;
      }

      if (e.altKey) {
        if (!isInput) {
          if (e.key === ']') {
            e.preventDefault();
            handleBringForward();
          } else if (e.key === '[') {
            e.preventDefault();
            handleSendBackward();
          }
        }
        return;
      }

      // 3. Non-modifier canvas and tool shortcuts (only active when not typing inside an input/textarea)
      if (!isInput) {
        if (e.key === 'Escape') {
          dismissTopOverlay(true);
        } else if ((e.key === 'Backspace' || e.key === 'Delete') && isDrawMode && selectedStrokeIds.size > 0) {
          e.preventDefault();
          handleDeleteSelectedStrokes();
        } else if (e.shiftKey && e.key.toLowerCase() === 'o') {
          e.preventDefault();
          handleResolveOverlaps();
        } else if (e.key === ']' && !e.shiftKey) {
          e.preventDefault();
          handleBringToFront();
        } else if (e.key === '[' && !e.shiftKey) {
          e.preventDefault();
          handleSendToBack();
        } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedNodes.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 16 : 1;
          let dx = 0;
          let dy = 0;
          if (e.key === 'ArrowUp') dy = -step;
          if (e.key === 'ArrowDown') dy = step;
          if (e.key === 'ArrowLeft') dx = -step;
          if (e.key === 'ArrowRight') dx = step;

          setNodes((nds) =>
            nds.map((n) =>
              n.selected
                ? {
                    ...n,
                    position: {
                      x: Math.round(n.position.x + dx),
                      y: Math.round(n.position.y + dy),
                    },
                  }
                : n
            )
          );
        } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
          e.preventDefault();
          setIsHelpOpen((prev) => !prev);
        } else if (!e.shiftKey) {
          // Pure single-letter shortcuts without Shift/Ctrl/Alt/Cmd
          const lowerKey = e.key.toLowerCase();
          if (lowerKey === 'w') {
            e.preventDefault();
            setIsWallManagerOpen((prev) => !prev);
          } else if (lowerKey === 'm') {
            e.preventDefault();
            setIsBgPickerOpen((prev) => !prev);
          } else if (lowerKey === 'x') {
            e.preventDefault();
            createNode('creative');
          } else if (lowerKey === 'f') {
            e.preventDefault();
            handleAutoFitView();
          } else if (lowerKey === 'r') {
            e.preventDefault();
            handleToggleRulers();
          } else if (lowerKey === 'n') {
            e.preventDefault();
            createNode('note');
          } else if (lowerKey === 'c') {
            e.preventDefault();
            createNode('checklist');
          } else if (lowerKey === 'i') {
            e.preventDefault();
            createNode('image');
          } else if (lowerKey === 'b') {
            e.preventDefault();
            createNode('link');
          } else if (lowerKey === 's') {
            e.preventDefault();
            createNode('group');
          } else if (lowerKey === 'd') {
            e.preventDefault();
            handleToggleDrawMode();
          } else if (lowerKey === 't') {
            e.preventDefault();
            handleToggleHandwritingTool();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    createNode,
    handleUndo,
    handleRedo,
    handleResetZoom,
    handleAutoFitView,
    handleToggleRulers,
    handleBatchDuplicate,
    handleDuplicateSelectedStrokes,
    handleDeleteSelectedStrokes,
    handleToggleDrawMode,
    handleToggleHandwritingTool,
    isDrawMode,
    isHandwritingToolActive,
    selectedStrokeIds,
    selectedNodes,
    nodes.length,
    setNodes,
    addToast,
    handleResolveOverlaps,
    handleBringToFront,
    handleSendToBack,
    handleBringForward,
    handleSendBackward,
    dismissTopOverlay,
  ]);

  // Unique tags
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    nodes.forEach((node) => {
      const nodeTags = (node.data as any)?.tags;
      if (Array.isArray(nodeTags)) {
        nodeTags.forEach((t) => tagSet.add(t));
      }
    });
    return Array.from(tagSet);
  }, [nodes]);

  // Tag dimming
  const filteredNodes = useMemo(() => {
    if (!activeTagFilter) return nodes;

    return nodes.map((n) => {
      const nodeTags = (n.data as any)?.tags || [];
      const matches = nodeTags.includes(activeTagFilter);
      return {
        ...n,
        style: {
          ...n.style,
          opacity: matches ? 1 : 0.2,
          transition: 'opacity 0.2s ease',
        },
      };
    });
  }, [nodes, activeTagFilter]);

  // Metrics
  const { totalCards, totalHandwriting, totalZones, totalTasks, completedTasks } = useMemo(() => {
    let cards = 0;
    let handwriting = 0;
    let zones = 0;
    let total = 0;
    let completed = 0;
    nodes.forEach((n) => {
      if (n.type === 'group') {
        zones += 1;
      } else if (n.type === 'handwriting') {
        handwriting += 1;
      } else {
        cards += 1;
      }
      if (n.type === 'checklist') {
        const items = (n.data as any)?.items || [];
        total += items.length;
        completed += items.filter((i: any) => i.done).length;
      }
    });
    return {
      totalCards: cards,
      totalHandwriting: handwriting,
      totalZones: zones,
      totalTasks: total,
      completedTasks: completed,
    };
  }, [nodes]);

  const wallsForManager = useMemo(() => {
    if (!isWallManagerOpen) return walls;
    return walls.map((w) =>
      w.id === activeWallId ? { ...w, name: boardName, nodes, edges, strokes } : w
    );
  }, [isWallManagerOpen, walls, activeWallId, boardName, nodes, edges, strokes]);

  // Canvas background styling
  const canvasBgColor = activePreset ? activePreset.bgColor : '#09090b';
  const showRulersEnabled = backgroundState.showRulers !== false;
  const hasVisibleMobileTagBar = allTags.length > 0 && isMobileTagsOpen;
  const floatingToolbarTopClass = hasVisibleMobileTagBar
    ? showRulersEnabled
      ? 'top-[104px] md:top-[76px]'
      : 'top-[90px] md:top-16'
    : showRulersEnabled
    ? 'top-[68px] md:top-[76px]'
    : 'top-[54px] md:top-16';

  return (
    <AdaptiveThemeProvider palette={adaptiveTheme}>
    <LiquidGlassProvider>
    <LiquidGlassFilterDefs />
    <div
      className={`w-full h-full relative overflow-hidden select-none transition-colors duration-300 ${
        adaptiveTheme.isLight ? 'light-surface-mode' : ''
      }`}
      style={{
        backgroundColor: canvasBgColor,
        ...(adaptiveTheme.cssVars as React.CSSProperties),
      }}
    >
      {/* Studio Loading Overlay (Cross-dissolves smoothly once ready) */}
      {showSplash && (
        <div
          className={`absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0C0F] text-[#F4F1EA] select-none font-mono transition-all duration-200 ease-[var(--ease-expo-out)] ${
            isSplashExiting ? 'opacity-0 scale-[1.012] pointer-events-none' : 'opacity-100 scale-100'
          }`}
        >
          <div className="flex flex-col items-center gap-4 max-w-xs text-center">
            <AtelierMark size={40} isDarkSurface accentColor="#3B82F6" />

            <div className="flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-2 text-[#F4F1EA]">
                <AtelierWordmark height={11} />
                <span className="h-3 w-[1px] bg-white/20" />
                <AtelierWallDescriptor height={7} className="text-[#3B82F6]" />
              </div>
              <div className="text-[10px] text-zinc-500 tracking-[0.16em] uppercase">
                Preparing Spatial Canvas
              </div>
            </div>

            <div className="relative w-40 h-[2px] rounded-full bg-zinc-900 overflow-hidden">
              <div className="h-full w-2/5 rounded-full bg-[#3B82F6] loading-sweep" />
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <Navbar
        boardName={boardName}
        onBoardNameChange={setBoardName}
        onOpenWallManager={() => setIsWallManagerOpen(true)}
        wallsCount={walls.length}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
        onExportBackup={handleExportBackup}
        onExportSvg={handleExportSvg}
        onExportPng={handleExportPng}
        onImportBackup={handleImportBackup}
        onClearBoard={handleClearBoard}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
        totalCards={totalCards}
        totalHandwriting={totalHandwriting}
        totalZones={totalZones}
        totalStrokes={strokes.length}
        completedTasks={completedTasks}
        totalTasks={totalTasks}
        allTags={allTags}
        activeTagFilter={activeTagFilter}
        onSelectTagFilter={setActiveTagFilter}
        showRulers={backgroundState.showRulers !== false}
        onOpenAppearance={() => setIsAppearanceOpen((prev) => !prev)}
        isAppearanceOpen={isAppearanceOpen}
        isMobileTagsOpen={isMobileTagsOpen}
        onToggleMobileTags={() => setIsMobileTagsOpen((prev) => !prev)}
      />

      {/* Freehand Drawing Floating Liquid Glass Panel */}
      <DrawingToolbar
        isOpen={isDrawMode}
        topClassName={floatingToolbarTopClass}
        activeTool={drawingPrefs.tool}
        onSelectTool={(tool) => setDrawingPrefs((prev) => ({ ...prev, tool }))}
        color={drawingPrefs.color}
        onChangeColor={(hex) => setDrawingPrefs((prev) => ({ ...prev, color: hex }))}
        strokeWidth={activeDrawWidth}
        onChangeWidth={(width) =>
          setDrawingPrefs((prev) => ({
            ...prev,
            widths: { ...prev.widths, [activeInkTool]: width },
          }))
        }
        opacity={activeDrawOpacity}
        onChangeOpacity={(opacity) =>
          setDrawingPrefs((prev) => ({
            ...prev,
            opacities: { ...prev.opacities, [activeInkTool]: opacity },
          }))
        }
        eraserMode={drawingPrefs.eraserMode}
        onChangeEraserMode={(eraserMode) => setDrawingPrefs((prev) => ({ ...prev, eraserMode }))}
        eraserSize={drawingPrefs.eraserSize}
        onChangeEraserSize={(eraserSize) => setDrawingPrefs((prev) => ({ ...prev, eraserSize }))}
        palmRejection={drawingPrefs.palmRejection}
        onTogglePalmRejection={() =>
          setDrawingPrefs((prev) => ({ ...prev, palmRejection: !prev.palmRejection }))
        }
        strokesBehindCards={drawingPrefs.strokesBehindCards}
        onToggleStrokesLayer={() =>
          setDrawingPrefs((prev) => ({
            ...prev,
            strokesBehindCards: !prev.strokesBehindCards,
          }))
        }
        favoritePens={favoritePens}
        onApplyFavorite={handleApplyFavoritePen}
        onSaveFavorite={handleSaveFavoritePen}
        onDeleteFavorite={handleDeleteFavoritePen}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        selectedStrokeCount={selectedStrokeIds.size}
        onDuplicateSelected={handleDuplicateSelectedStrokes}
        onDeleteSelected={handleDeleteSelectedStrokes}
        onClearSelection={() => setSelectedStrokeIds(new Set())}
        onClose={handleToggleDrawMode}
      />

      {/* Contextual Handwritten Text Customization Panel */}
      <HandwritingToolbar
        nodeId={selectedHandwritingNode?.id || null}
        data={
          selectedHandwritingNode
            ? (selectedHandwritingNode.data as unknown as HandwritingNodeData)
            : null
        }
        isVisible={Boolean(selectedHandwritingNode) && !isDrawMode && !isHandwritingToolActive}
        topClassName={floatingToolbarTopClass}
        onUpdate={handleUpdateSelectedHandwriting}
        onDuplicate={() =>
          selectedHandwritingNode && handleDuplicateSingleNode(selectedHandwritingNode.id)
        }
        onDelete={() =>
          selectedHandwritingNode && handleDeleteSingleNode(selectedHandwritingNode.id)
        }
        onEditText={() =>
          selectedHandwritingNode &&
          window.dispatchEvent(
            new CustomEvent('edit-handwriting-node', {
              detail: { id: selectedHandwritingNode.id },
            })
          )
        }
      />

      {/* Handwritten Text Placement Prompt Pill */}
      {isHandwritingToolActive && (
        <div
          data-testid="handwriting-placement-hint"
          className={`fixed ${floatingToolbarTopClass} left-1/2 -translate-x-1/2 z-40 pointer-events-none ui-elevated ui-glass-radius border px-3 py-1.5 text-[11px] font-mono text-[var(--ui-text-primary)] shadow-md modal-card-animate whitespace-nowrap transition-[top] duration-200 ease-out`}
        >
          Click anywhere on canvas to write · Press Esc to cancel
        </div>
      )}

      {/* Multi-Card Batch Action Bar (suppressed during Draw / Handwriting placement modes) */}
      {!isDrawMode && !isHandwritingToolActive && (
        <BatchActionBar
          selectedNodes={selectedNodes}
          topClassName={floatingToolbarTopClass}
        onBatchColor={handleBatchColor}
        onBatchInkColor={handleBatchInkColor}
        onBatchAlignHorizontal={handleBatchAlignHorizontal}
        onBatchAlignVertical={handleBatchAlignVertical}
        onBatchGroup={handleBatchGroup}
        onBatchDuplicate={handleBatchDuplicate}
        onBatchDelete={handleBatchDelete}
        onDeselectAll={handleDeselectAll}
        showRulers={backgroundState.showRulers !== false}
        hasOverlaps={hasSelectedOverlaps}
        onResolveOverlaps={() => handleResolveOverlaps()}
        onDistributeHorizontal={handleDistributeHorizontal}
        onDistributeVertical={handleDistributeVertical}
        onAlign={handleAlign}
          onBringToFront={() => handleBringToFront()}
          onSendToBack={() => handleSendToBack()}
        />
      )}

      {/* React Flow Infinite Canvas with calibrated human scale */}
      <OverlapProvider
        overlappingIds={overlappingNodeIds}
        singleSelectedId={selectedNodes.length === 1 ? selectedNodes[0].id : null}
      >
      <ReactFlow
        nodes={filteredNodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onReconnect={onReconnect}
        onEdgeClick={onEdgeClick}
        onNodeClick={(event, node) => {
          if (isHandwritingToolActive) {
            const pos = screenToFlowPosition({ x: event.clientX - 16, y: event.clientY - 22 });
            createHandwritingAt(pos);
            return;
          }
          setNodes((nds) => {
            const maxZ = nds.reduce((max, n) => Math.max(max, n.zIndex || 0), 0);
            if ((node.zIndex || 0) > maxZ) return nds;
            return nds.map((n) => (n.id === node.id ? { ...n, zIndex: maxZ + 1 } : n));
          });
        }}
        onNodeContextMenu={(event, node) => {
          event.preventDefault();
          event.stopPropagation();
          if (isDrawMode) {
            const flowPos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
            setContextMenu({
              x: event.clientX,
              y: event.clientY,
              flowX: flowPos.x,
              flowY: flowPos.y,
              isDrawMode: true,
            });
            return;
          }
          const overlapMap = detectOverlaps(nodes);
          const overlapping = overlapMap.get(node.id) || [];
          const selNodes = selectedNodes.some((n) => n.id === node.id)
            ? selectedNodes
            : [node];
          setContextMenu({
            x: event.clientX,
            y: event.clientY,
            flowX: node.position.x,
            flowY: node.position.y,
            nodeId: node.id,
            selectedNodeIds: selNodes.map((n) => n.id),
            overlappingNodeIds: overlapping,
          });
        }}
        edgesFocusable={true}
        edgesReconnectable={true}
        reconnectRadius={25}
        connectionMode={ConnectionMode.Loose}
        onNodeDragStart={handleNodeDragStart}
        onNodeDrag={handleNodeDrag}
        onNodeDragStop={handleNodeDragStop}
        onNodesDelete={() => takeSnapshot(nodes, edges, strokes)}
        onEdgesDelete={() => takeSnapshot(nodes, edges, strokes)}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onPaneClick={onPaneClick}
        onPaneContextMenu={onPaneContextMenu}
        defaultEdgeOptions={{
          type: 'custom',
        }}
        snapToGrid={snapToGrid}
        snapGrid={[16, 16]}
        minZoom={0.08}
        maxZoom={2.5}
        fitView
        fitViewOptions={{
          padding: { top: '116px', right: '48px', bottom: '96px', left: '48px' },
          maxZoom: 0.85,
          minZoom: 0.08,
          duration: 300,
        }}
        deleteKeyCode={isDrawMode ? null : ['Backspace', 'Delete']}
        selectionKeyCode={['Shift']}
        multiSelectionKeyCode={['Meta', 'Control']}
        className={`touch-none transition-all duration-200 ease-[var(--ease-expo-out)] ${
          isDrawMode ? 'select-none [&_*]:select-none' : ''
        } ${
          isHandwritingToolActive ? 'handwriting-placement-active' : ''
        } ${
          isWallTransitioning ? 'opacity-45 scale-[0.992] blur-[1px]' : 'opacity-100 scale-100 blur-0'
        }`}
      >
        <WorkspaceSurface
          preset={activePreset}
          custom={backgroundState.custom}
          contrast={backgroundState.gridContrast}
          showRulers={backgroundState.showRulers !== false}
          customIsDark={customSurfaceSample.isDark}
        />

        {/* Alignment Snap Guide Lines during Drag */}
        {(alignmentGuides.vertical || alignmentGuides.horizontal) && (
          <ViewportPortal>
            <svg
              aria-hidden="true"
              className="overflow-visible pointer-events-none"
              style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1, zIndex: 1000 }}
            >
              {alignmentGuides.vertical && (
                <line
                  x1={alignmentGuides.vertical.pos}
                  y1={alignmentGuides.vertical.start}
                  x2={alignmentGuides.vertical.pos}
                  y2={alignmentGuides.vertical.end}
                  stroke={adaptiveTheme.accentHex}
                  strokeOpacity={0.78}
                  strokeWidth={1.25}
                  strokeDasharray="4 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {alignmentGuides.horizontal && (
                <line
                  x1={alignmentGuides.horizontal.start}
                  y1={alignmentGuides.horizontal.pos}
                  x2={alignmentGuides.horizontal.end}
                  y2={alignmentGuides.horizontal.pos}
                  stroke={adaptiveTheme.accentHex}
                  strokeOpacity={0.78}
                  strokeWidth={1.25}
                  strokeDasharray="4 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>
          </ViewportPortal>
        )}

        {/* Freehand Vector Strokes & Annotations Layer (always crisp in world coordinates) */}
        <FreehandStrokeLayer
          strokes={strokes}
          selectedStrokeIds={selectedStrokeIds}
          isDrawMode={isDrawMode}
          isLightSurface={adaptiveTheme.isLight}
          strokesBehindCards={drawingPrefs.strokesBehindCards}
          liveStrokeSvgRef={liveStrokeSvgRef}
          liveStrokeMeta={{
            mode:
              activeInkTool === 'highlighter' || activeInkTool === 'marker' ? 'stroke' : 'fill',
            color: drawingPrefs.color,
            width: activeDrawWidth,
            opacity: activeDrawOpacity,
            isPencil: activeInkTool === 'pencil',
            isHighlighter: activeInkTool === 'highlighter',
          }}
          lassoPoints={lassoPoints}
        />

        {/* High-Frequency Pointer Capture Overlay (active only in Draw Mode) */}
        <DrawingOverlay
          isDrawMode={isDrawMode}
          activeTool={drawingPrefs.tool}
          color={drawingPrefs.color}
          strokeWidth={activeDrawWidth}
          opacity={activeDrawOpacity}
          eraserMode={drawingPrefs.eraserMode}
          eraserSize={drawingPrefs.eraserSize}
          palmRejection={drawingPrefs.palmRejection}
          isLightSurface={adaptiveTheme.isLight}
          strokes={strokes}
          selectedStrokeIds={selectedStrokeIds}
          onSelectStrokes={setSelectedStrokeIds}
          onBeginStrokeHistory={handleBeginStrokeHistory}
          onCommitStrokes={handleCommitStrokes}
          onUpdateStrokesLive={setStrokes}
          liveStrokeSvgRef={liveStrokeSvgRef}
          lassoPoints={lassoPoints}
          onLassoChange={setLassoPoints}
          onDrawContextMenu={(clientX, clientY) => {
            const flowPos = screenToFlowPosition({ x: clientX, y: clientY });
            setContextMenu({
              x: clientX,
              y: clientY,
              flowX: flowPos.x,
              flowY: flowPos.y,
              isDrawMode: true,
            });
          }}
        />

        {/* Unified Bottom-Right Viewport Controls & Optional Minimap */}
        <Panel
          position="bottom-right"
          className="!m-0 !bottom-16 sm:!bottom-[68px] 2xl:!bottom-4 !right-2.5 sm:!right-4 flex flex-col items-end gap-2 pointer-events-none !z-30"
        >
          {showMinimap && (
            <MinimapGlassShell>
              <MiniMap
                pannable={true}
                zoomable={true}
                onClick={(_event, pos) => {
                  setCenter(pos.x, pos.y, { duration: getMotionDuration(280) });
                }}
                onNodeClick={(_event, node) => {
                  setCenter(node.position.x + 160, node.position.y + 110, {
                    duration: getMotionDuration(320),
                  });
                }}
                nodeStrokeColor={(n) =>
                  n.type === 'group'
                    ? adaptiveTheme.isLight
                      ? '#94a3b8'
                      : '#52525b'
                    : adaptiveTheme.isLight
                    ? '#cbd5e1'
                    : '#27272a'
                }
                nodeColor={(n) => {
                  if (n.type === 'group') {
                    return adaptiveTheme.isLight
                      ? 'rgba(148, 163, 184, 0.28)'
                      : 'rgba(39, 39, 42, 0.4)';
                  }
                  const color = (n.data as any)?.color;
                  const ARCHIVE_DOTS: Record<string, string> = {
                    emerald: '#10b981',
                    amber: '#f59e0b',
                    orange: '#f97316',
                    red: '#ef4444',
                    pink: '#ec4899',
                    rose: '#f43f5e',
                    blue: '#3b82f6',
                    purple: '#8b5cf6',
                    teal: '#14b8a6',
                    zinc: '#71717a',
                  };
                  return (
                    (color && ARCHIVE_DOTS[color]) ||
                    (adaptiveTheme.isLight ? '#94a3b8' : '#3f3f46')
                  );
                }}
                nodeBorderRadius={2}
                maskColor={adaptiveTheme.minimapMask}
                maskStrokeColor={adaptiveTheme.accentHex}
                maskStrokeWidth={1}
                style={{
                  position: 'relative',
                  backgroundColor: adaptiveTheme.minimapBg,
                }}
                className="!w-[136px] !h-[84px] sm:!w-[170px] sm:!h-[105px]"
              />
            </MinimapGlassShell>
          )}

          <ViewportControls
            onZoomIn={() => zoomIn({ duration: getMotionDuration(180) })}
            onZoomOut={() => zoomOut({ duration: getMotionDuration(180) })}
            onResetZoom={handleResetZoom}
            onFitView={handleAutoFitView}
            showRulers={backgroundState.showRulers !== false}
            onToggleRulers={handleToggleRulers}
            snapToGrid={snapToGrid}
            onToggleSnap={() => {
              setSnapToGrid(!snapToGrid);
              addToast('info', snapToGrid ? 'Grid snap off' : 'Grid snap on (16px)');
            }}
            showMinimap={showMinimap}
            onToggleMinimap={() => setShowMinimap(!showMinimap)}
          />
        </Panel>
      </ReactFlow>
      </OverlapProvider>

      {/* Empty Canvas Welcome Guide */}
      {isReady &&
        nodes.length === 0 &&
        strokes.length === 0 &&
        !isDrawMode &&
        !isHandwritingToolActive &&
        !isBgPickerOpen && (
        <EmptyCanvasGuide
          isDarkSurface={!adaptiveTheme.isLight}
          onAddNote={() => createNode('note')}
          onAddChecklist={() => createNode('checklist')}
          onAddCreative={() => createNode('creative')}
          onStartHandwriting={handleToggleHandwritingTool}
          onStartDraw={handleToggleDrawMode}
        />
      )}

      {/* Floating Creation Dock */}
      <CreationDock
        onAddNote={() => createNode('note')}
        onAddChecklist={() => createNode('checklist')}
        onAddCreative={() => createNode('creative')}
        onAddImage={() => createNode('image')}
        onAddLink={() => createNode('link')}
        onAddGroup={() => createNode('group')}
        onAutoArrange={handleAutoArrange}
        onOpenBackgroundPicker={() => setIsBgPickerOpen(true)}
        activeMatName={activeMatName}
        isDrawMode={isDrawMode}
        onToggleDrawMode={handleToggleDrawMode}
        isHandwritingToolActive={isHandwritingToolActive}
        onToggleHandwritingTool={handleToggleHandwritingTool}
      />

      {/* Cutting Mat Collection / Background Picker Modal */}
      <BackgroundPicker
        isOpen={isBgPickerOpen}
        onClose={() => setIsBgPickerOpen(false)}
        currentBackground={backgroundState}
        onSelectPreset={handleSelectBgPreset}
        onApplyCustom={handleApplyCustomBg}
        onUpdateContrast={handleUpdateBgContrast}
        onUpdateCustomColor={handleUpdateCustomBgColor}
      />

      {/* Canvas & Node Context Menu */}
      <ContextMenu
        menu={contextMenu}
        onClose={() => setContextMenu(null)}
        onAddNote={(pos) => createNode('note', pos)}
        onAddChecklist={(pos) => createNode('checklist', pos)}
        onAddCreative={(pos) => createNode('creative', pos)}
        onAddImage={(pos) => createNode('image', pos)}
        onAddLink={(pos) => createNode('link', pos)}
        onAddGroup={(pos) => createNode('group', pos)}
        onAddHandwriting={(pos) => createHandwritingAt(pos)}
        onAutoArrange={handleAutoArrange}
        onFitView={handleAutoFitView}
        themeAccent={themeAccent}
        targetNode={
          contextMenu?.nodeId
            ? nodes.find((n) => n.id === contextMenu.nodeId) || null
            : null
        }
        onEditHandwritingNode={(nodeId) =>
          window.dispatchEvent(
            new CustomEvent('edit-handwriting-node', { detail: { id: nodeId } })
          )
        }
        onResolveOverlaps={handleResolveOverlaps}
        onBringToFront={handleBringToFront}
        onSendToBack={handleSendToBack}
        onBringForward={handleBringForward}
        onSendBackward={handleSendBackward}
        onDistributeHorizontal={handleDistributeHorizontal}
        onDistributeVertical={handleDistributeVertical}
        onDuplicateNode={handleDuplicateSingleNode}
        onDeleteNode={handleDeleteSingleNode}
        activeDrawTool={drawingPrefs.tool}
        onSelectDrawTool={(tool) => setDrawingPrefs((prev) => ({ ...prev, tool }))}
        selectedStrokeCount={selectedStrokeIds.size}
        onDuplicateSelectedStrokes={handleDuplicateSelectedStrokes}
        onDeleteSelectedStrokes={handleDeleteSelectedStrokes}
        onClearStrokeSelection={() => setSelectedStrokeIds(new Set())}
        canUndo={canUndo}
        onUndo={handleUndo}
        onExitDrawMode={() => setIsDrawMode(false)}
      />

      {/* Global Command & Search Palette */}
      <CommandMenu
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        nodes={nodes}
        onSelectNode={handleSelectNode}
      />

      {/* Keyboard Shortcuts */}
      <ShortcutModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
      />

      {/* Workspace Walls Manager Modal */}
      <WallManagerModal
        isOpen={isWallManagerOpen}
        onClose={() => setIsWallManagerOpen(false)}
        walls={wallsForManager}
        activeWallId={activeWallId}
        onSelectWall={handleSelectWall}
        onCreateWall={handleCreateWall}
        onDuplicateWall={handleDuplicateWall}
        onDeleteWall={handleDeleteWall}
        onRenameWall={handleRenameWall}
      />

      {/* Appearance Studio Modal (Liquid Glass Customization) */}
      <AppearanceStudioModal
        isOpen={isAppearanceOpen}
        onClose={() => setIsAppearanceOpen(false)}
      />

      {/* Toast Badges with Spam Coalescing and Hover Pause */}
      <ToastContainer
        toasts={toasts}
        onDismiss={removeToast}
        onClearAll={clearAllToasts}
        onMouseEnter={pauseToasts}
        onMouseLeave={resumeToasts}
      />
    </div>
    </LiquidGlassProvider>
    </AdaptiveThemeProvider>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <IdeaWallCanvas />
    </ReactFlowProvider>
  );
}
