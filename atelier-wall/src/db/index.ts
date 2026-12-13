import Dexie, { type Table } from 'dexie';
import type {
  CustomNode,
  CustomEdge,
  DrawingStroke,
  IdeaWallBackup,
  WallRecord,
  WallCategory,
  WorkspaceBackgroundState,
} from '../types';
import { DEFAULT_BACKGROUND_STATE } from '../constants/backgrounds';

interface MetaRecord {
  key: string;
  value: any;
}

class IdeaWallDatabase extends Dexie {
  nodes!: Table<CustomNode, string>;
  edges!: Table<CustomEdge, string>;
  meta!: Table<MetaRecord, string>;
  boards!: Table<WallRecord, string>;

  constructor() {
    super('IdeaWallDatabase');
    this.version(2).stores({
      nodes: 'id, type, createdAt, boardId',
      edges: 'id, source, target, boardId',
      meta: 'key',
      boards: 'id, createdAt',
    });
  }
}

export const db = new IdeaWallDatabase();

const CARD_TYPES_WITH_DEFAULT_WIDTH = new Set(['note', 'checklist', 'link', 'image']);

function normalizeNodeWidths(nodes: CustomNode[]): CustomNode[] {
  return nodes.map((n) => {
    if (!CARD_TYPES_WITH_DEFAULT_WIDTH.has(n.type || '')) return n;
    const width = (n.style?.width as number | undefined) || (n.data as any)?.customWidth || 320;
    if (n.style?.width === width) return n;
    return {
      ...n,
      style: {
        ...n.style,
        width,
      },
    };
  });
}

const DEFAULT_NODES: CustomNode[] = [
  {
    id: 'note-design-principles',
    type: 'note',
    position: { x: 100, y: 140 },
    style: { width: 320 },
    data: {
      title: 'Visual Hierarchy & Balance',
      content: 'Core rules for this board:\n\n• **Clarity over ornament**: Every border, label, and coordinate serves orientation.\n• **High typographic contrast**: Monospace for data; neutral sans for body.\n• **Physical spatial memory**: Group related concepts into distinct clusters.\n• **Double-click** anywhere on the canvas to place a new note.',
      color: 'slate',
      tags: ['principles', 'ux'],
      pinned: false,
      collapsed: false,
      isMarkdownPreview: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  },
  {
    id: 'checklist-sprint',
    type: 'checklist',
    position: { x: 480, y: 140 },
    style: { width: 320 },
    data: {
      title: 'Sprint Deliverables',
      items: [
        { id: '1', text: 'Define archival color tokens', done: true },
        { id: '2', text: 'Implement precision arrow connectors', done: true },
        { id: '3', text: 'Customizable Cutting Mat surfaces', done: true },
        { id: '4', text: 'Calibrate default viewport scale for human eye', done: true },
      ],
      color: 'emerald',
      tags: ['sprint', 'tasks'],
      pinned: false,
      collapsed: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  },
  {
    id: 'link-reference',
    type: 'link',
    position: { x: 860, y: 140 },
    style: { width: 320 },
    data: {
      title: 'Dieter Rams: Ten Principles for Good Design',
      url: 'https://en.wikipedia.org/wiki/Dieter_Rams',
      description: 'Good design is innovative, makes a product useful, is aesthetic, unobtrusive, honest, long-lasting, and as little design as possible.',
      color: 'blue',
      tags: ['reference', 'design'],
      pinned: false,
      collapsed: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  },
];

const DEFAULT_EDGES: CustomEdge[] = [
  {
    id: 'edge-principles-sprint',
    source: 'note-design-principles',
    target: 'checklist-sprint',
    sourceHandle: 'right',
    targetHandle: 'left',
    type: 'custom',
    style: { stroke: '#4a4f5e', strokeWidth: 1.25 },
  },
  {
    id: 'edge-sprint-reference',
    source: 'checklist-sprint',
    target: 'link-reference',
    sourceHandle: 'right',
    targetHandle: 'left',
    type: 'custom',
    style: { stroke: '#4b6b94', strokeWidth: 1.25 },
  },
];

const STARTER_WALLS: WallRecord[] = [
  {
    id: 'wall-studio-default',
    name: 'Studio Board',
    description: 'Master ideation, design principles, and deliverable tracking',
    category: 'general',
    createdAt: Date.now() - 3600000 * 24,
    updatedAt: Date.now(),
    color: 'emerald',
    nodes: DEFAULT_NODES,
    edges: DEFAULT_EDGES,
    viewport: { x: 40, y: 60, zoom: 0.88 },
    background: DEFAULT_BACKGROUND_STATE,
  },
  {
    id: 'wall-system-arch',
    name: 'System Architecture',
    description: 'Client-server topology, offline database, and vector pipeline',
    category: 'technical',
    createdAt: Date.now() - 3600000 * 12,
    updatedAt: Date.now(),
    color: 'blue',
    nodes: [
      {
        id: 'arch-client',
        type: 'note',
        position: { x: 100, y: 140 },
        style: { width: 320 },
        data: {
          title: 'Frontend Client (Vite + React)',
          content: '• **React Flow Canvas**: 60fps hardware-accelerated pan/zoom\n• **Local-First State**: Immediate optimistic UI updates\n• **Zero External Telemetry**: Strict air-gapped data sovereignty',
          color: 'blue',
          tags: ['frontend', 'architecture'],
          pinned: false,
          collapsed: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
      {
        id: 'arch-db',
        type: 'note',
        position: { x: 480, y: 140 },
        style: { width: 320 },
        data: {
          title: 'Dexie.js IndexedDB Engine',
          content: '• **Multi-Wall Schema**: Independent board records with atomic transactions\n• **Zero Cloud Dep**: Works 100% offline with instant persistence\n• **JSON & Vector SVG Backup**: Full data portability',
          color: 'emerald',
          tags: ['database', 'storage'],
          pinned: false,
          collapsed: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
      {
        id: 'arch-checklist',
        type: 'checklist',
        position: { x: 860, y: 140 },
        style: { width: 320 },
        data: {
          title: 'Architecture Verification',
          items: [
            { id: '1', text: 'Air-gapped local database persistence', done: true },
            { id: '2', text: 'Atomic board switching with state isolation', done: true },
            { id: '3', text: 'Fluid card resizing with min/max constraints', done: true },
            { id: '4', text: 'Vector blueprint and JSON backup export', done: true },
          ],
          color: 'amber',
          tags: ['qa', 'milestones'],
          pinned: false,
          collapsed: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
    ],
    edges: [
      {
        id: 'edge-client-db',
        source: 'arch-client',
        target: 'arch-db',
        sourceHandle: 'right',
        targetHandle: 'left',
        type: 'custom',
        style: { stroke: '#3b82f6', strokeWidth: 1.5 },
      },
      {
        id: 'edge-db-check',
        source: 'arch-db',
        target: 'arch-checklist',
        sourceHandle: 'right',
        targetHandle: 'left',
        type: 'custom',
        style: { stroke: '#10b981', strokeWidth: 1.5 },
      },
    ],
    viewport: { x: 40, y: 60, zoom: 1.0 },
    background: { type: 'preset', presetId: 'tech-blueprint' },
  },
  {
    id: 'wall-sprint-roadmap',
    name: 'Sprint & Release Roadmap',
    description: 'Release milestones, UX audits, and product tasks',
    category: 'sprint',
    createdAt: Date.now() - 3600000 * 6,
    updatedAt: Date.now(),
    color: 'amber',
    nodes: [
      {
        id: 'sprint-phase-1',
        type: 'checklist',
        position: { x: 100, y: 140 },
        style: { width: 320 },
        data: {
          title: 'Milestone 1 — Core Ideation',
          items: [
            { id: 'm1-1', text: 'Thought notes with markdown support', done: true },
            { id: 'm1-2', text: 'Interactive task checklists', done: true },
            { id: 'm1-3', text: 'Precision Bézier directional connectors', done: true },
          ],
          color: 'blue',
          tags: ['v1', 'core'],
          pinned: false,
          collapsed: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
      {
        id: 'sprint-phase-2',
        type: 'checklist',
        position: { x: 480, y: 140 },
        style: { width: 320 },
        data: {
          title: 'Milestone 2 — Studio Mats',
          items: [
            { id: 'm2-1', text: 'Self-healing cutting mat with metric rulers', done: true },
            { id: 'm2-2', text: 'Cyanotype engineering blueprints', done: true },
            { id: 'm2-3', text: 'Dynamic contrast calibration slider', done: true },
          ],
          color: 'emerald',
          tags: ['v2', 'surfaces'],
          pinned: false,
          collapsed: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
      {
        id: 'sprint-phase-3',
        type: 'checklist',
        position: { x: 860, y: 140 },
        style: { width: 320 },
        data: {
          title: 'Milestone 3 — Multi-Wall & Sizing',
          items: [
            { id: 'm3-1', text: 'Dedicated walls for different workspaces', done: true },
            { id: 'm3-2', text: 'Dynamic card resizing & presets (S/M/L/XL)', done: true },
            { id: 'm3-3', text: 'React Flow edge reconnection & ergonomics', done: true },
          ],
          color: 'amber',
          tags: ['v3', 'ergonomics'],
          pinned: false,
          collapsed: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
    ],
    edges: [
      {
        id: 'edge-m1-m2',
        source: 'sprint-phase-1',
        target: 'sprint-phase-2',
        sourceHandle: 'right',
        targetHandle: 'left',
        type: 'custom',
        style: { stroke: '#3b82f6', strokeWidth: 1.5 },
      },
      {
        id: 'edge-m2-m3',
        source: 'sprint-phase-2',
        target: 'sprint-phase-3',
        sourceHandle: 'right',
        targetHandle: 'left',
        type: 'custom',
        style: { stroke: '#10b981', strokeWidth: 1.5 },
      },
    ],
    viewport: { x: 40, y: 60, zoom: 1.0 },
    background: { type: 'preset', presetId: 'mat-matte-black' },
  },
];

const PENDING_FLUSH_STORAGE_KEY = 'atelier.pendingFlush.v1';

interface PendingFlushSnapshot {
  activeWallId: string;
  boardName: string;
  nodes: CustomNode[];
  edges: CustomEdge[];
  strokes: DrawingStroke[];
  background: WorkspaceBackgroundState;
  updatedAt: number;
}

export function writeSyncRecoverySnapshot(snapshot: PendingFlushSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PENDING_FLUSH_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or privacy-mode errors cleanly
  }
}

export function clearSyncRecoverySnapshot(expectedWallId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (expectedWallId) {
      const raw = window.localStorage.getItem(PENDING_FLUSH_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PendingFlushSnapshot>;
      if (parsed.activeWallId && parsed.activeWallId !== expectedWallId) return;
    }
    window.localStorage.removeItem(PENDING_FLUSH_STORAGE_KEY);
  } catch {
    // Ignore storage access errors cleanly
  }
}

function readPendingRecoverySnapshot(): PendingFlushSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_FLUSH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingFlushSnapshot>;
    if (
      parsed &&
      typeof parsed === 'object' &&
      !hasForbiddenProtoKeys(parsed) &&
      typeof parsed.activeWallId === 'string' &&
      parsed.activeWallId.trim() !== '' &&
      Array.isArray(parsed.nodes)
    ) {
      return {
        activeWallId: parsed.activeWallId,
        boardName: typeof parsed.boardName === 'string' ? parsed.boardName : 'Studio Board',
        nodes: sanitizeBackupNodes(parsed.nodes),
        edges: sanitizeBackupEdges(parsed.edges),
        strokes: sanitizeBackupStrokes(parsed.strokes),
        background: parsed.background || DEFAULT_BACKGROUND_STATE,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    }
  } catch {
    // Ignore malformed recovery data cleanly
  }
  return null;
}

export async function loadInitialData() {
  try {
    const pendingSnapshot = readPendingRecoverySnapshot();
    const existingWalls = await db.boards.toArray();
    const activeWallIdRecord = await db.meta.get('activeWallId');
    const existingNodes = await db.nodes.toArray();
    const existingEdges = await db.edges.toArray();
    const viewportRecord = await db.meta.get('viewport');
    const boardNameRecord = await db.meta.get('boardName');
    const bgRecord = await db.meta.get('workspaceBackground');

    const background: WorkspaceBackgroundState =
      bgRecord?.value || DEFAULT_BACKGROUND_STATE;

    if (existingWalls.length === 0) {
      // Migrate existing single board or seed starter walls
      const recoveredInitial =
        pendingSnapshot && pendingSnapshot.activeWallId === 'wall-studio-default'
          ? pendingSnapshot
          : null;
      const defaultNodesToUse = recoveredInitial
        ? recoveredInitial.nodes
        : normalizeNodeWidths(existingNodes.length > 0 ? existingNodes : DEFAULT_NODES);
      const defaultEdgesToUse = recoveredInitial
        ? recoveredInitial.edges
        : existingEdges.length > 0
        ? existingEdges
        : DEFAULT_EDGES;
      const defaultName = recoveredInitial?.boardName || boardNameRecord?.value || 'Studio Board';
      const defaultBg = recoveredInitial?.background || background;
      const defaultStrokes = recoveredInitial?.strokes || ([] as DrawingStroke[]);

      const initialWalls: WallRecord[] = [
        {
          id: 'wall-studio-default',
          name: defaultName,
          description: 'Master ideation, design principles, and deliverable tracking',
          category: 'general',
          createdAt: Date.now() - 3600000 * 24,
          updatedAt: Date.now(),
          color: 'emerald',
          nodes: defaultNodesToUse,
          edges: defaultEdgesToUse,
          strokes: defaultStrokes,
          viewport: viewportRecord?.value || { x: 40, y: 60, zoom: 1.0 },
          background: defaultBg,
        },
        STARTER_WALLS[1],
        STARTER_WALLS[2],
      ];

      await db.boards.bulkPut(initialWalls);
      await db.meta.put({ key: 'activeWallId', value: 'wall-studio-default' });
      await db.meta.put({ key: 'boardName', value: defaultName });
      if (recoveredInitial) {
        clearSyncRecoverySnapshot();
      }

      return {
        activeWallId: 'wall-studio-default',
        walls: initialWalls,
        boardName: defaultName,
        nodes: defaultNodesToUse,
        edges: defaultEdgesToUse,
        strokes: defaultStrokes,
        viewport: viewportRecord?.value || { x: 40, y: 60, zoom: 1.0 },
        background: defaultBg,
      };
    }

    if (pendingSnapshot) {
      const targetIndex = existingWalls.findIndex((w) => w.id === pendingSnapshot.activeWallId);
      if (targetIndex !== -1) {
        const recoveredWall: WallRecord = {
          ...existingWalls[targetIndex],
          name: pendingSnapshot.boardName || existingWalls[targetIndex].name,
          nodes: pendingSnapshot.nodes,
          edges: pendingSnapshot.edges,
          strokes: pendingSnapshot.strokes,
          background: pendingSnapshot.background || existingWalls[targetIndex].background,
          updatedAt: Math.max(existingWalls[targetIndex].updatedAt || 0, pendingSnapshot.updatedAt),
        };
        existingWalls[targetIndex] = recoveredWall;
        await db.boards.put(recoveredWall);
        await db.nodes.clear();
        await db.nodes.bulkPut(recoveredWall.nodes);
        await db.edges.clear();
        await db.edges.bulkPut(recoveredWall.edges);
        await db.meta.put({ key: 'activeWallId', value: recoveredWall.id });
        await db.meta.put({ key: 'boardName', value: recoveredWall.name });
        if (recoveredWall.background) {
          await db.meta.put({ key: 'workspaceBackground', value: recoveredWall.background });
        }
      }
      clearSyncRecoverySnapshot();
    }

    const activeId = activeWallIdRecord?.value || existingWalls[0].id;
    const activeWall = existingWalls.find((w) => w.id === activeId) || existingWalls[0];

    return {
      activeWallId: activeWall.id,
      walls: existingWalls,
      boardName: activeWall.name,
      nodes: normalizeNodeWidths(activeWall.nodes || []),
      edges: activeWall.edges || [],
      strokes: activeWall.strokes || [],
      viewport: activeWall.viewport || { x: 40, y: 60, zoom: 0.88 },
      background: activeWall.background || DEFAULT_BACKGROUND_STATE,
    };
  } catch (error) {
    console.error('Failed to load from IndexedDB, using starter defaults:', error);
    return {
      activeWallId: 'wall-studio-default',
      walls: STARTER_WALLS,
      boardName: 'Studio Board',
      nodes: DEFAULT_NODES,
      edges: DEFAULT_EDGES,
      strokes: [] as DrawingStroke[],
      viewport: { x: 40, y: 60, zoom: 1.0 },
      background: DEFAULT_BACKGROUND_STATE,
    };
  }
}

let lastPersistToastAt = 0;

function notifyPersistFailure() {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastPersistToastAt < 10000) return;
  lastPersistToastAt = now;
  window.dispatchEvent(
    new CustomEvent('show-canvas-toast', {
      detail: {
        type: 'error',
        message: 'Failed to save workspace locally. Export a JSON backup if storage is full.',
      },
    })
  );
}

export async function persistCanvas(
  nodes: CustomNode[],
  edges: CustomEdge[],
  boardName?: string,
  viewport?: { x: number; y: number; zoom: number },
  background?: WorkspaceBackgroundState,
  activeWallId?: string,
  strokes?: DrawingStroke[]
) {
  try {
    const targetWallId =
      activeWallId || (await db.meta.get('activeWallId'))?.value || 'wall-studio-default';

    await db.transaction('rw', db.nodes, db.edges, db.meta, db.boards, async () => {
      // 1. Mirror in nodes/edges tables for compatibility
      await db.nodes.clear();
      await db.nodes.bulkPut(nodes);

      await db.edges.clear();
      await db.edges.bulkPut(edges);

      if (boardName) {
        await db.meta.put({ key: 'boardName', value: boardName });
      }
      if (viewport) {
        await db.meta.put({ key: 'viewport', value: viewport });
      }
      if (background) {
        await db.meta.put({ key: 'workspaceBackground', value: background });
      }

      // 2. Persist directly into the active wall record in boards table
      const existingWall = await db.boards.get(targetWallId);
      if (existingWall) {
        const updatedWall: WallRecord = {
          ...existingWall,
          name: boardName || existingWall.name,
          nodes,
          edges,
          strokes: strokes ?? existingWall.strokes ?? [],
          viewport: viewport || existingWall.viewport,
          background: background || existingWall.background,
          updatedAt: Date.now(),
        };
        await db.boards.put(updatedWall);
      }
    });
    clearSyncRecoverySnapshot(targetWallId);
  } catch (error) {
    console.error('Failed to persist canvas to IndexedDB:', error);
    notifyPersistFailure();
  }
}

export async function createNewWall(
  name: string,
  category: WallCategory = 'general',
  description?: string,
  templateType: 'blank' | 'technical' | 'sprint' | 'moodboard' | 'custom' = 'blank'
): Promise<WallRecord> {
  const newWallId = `wall-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;

  let templateNodes: CustomNode[] = [];
  let templateEdges: CustomEdge[] = [];
  let templateBg: WorkspaceBackgroundState = DEFAULT_BACKGROUND_STATE;

  if (templateType === 'technical') {
    templateNodes = [
      {
        id: `note-tech-${Date.now()}`,
        type: 'note',
        position: { x: 120, y: 150 },
        data: {
          title: 'System Component',
          content: '• **Role**: Core architectural subsystem\n• **Protocol**: Offline RPC / Local DB\n• **Specification**: Sub-millisecond response',
          color: 'blue',
          tags: ['architecture'],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
    ];
    templateBg = { type: 'preset', presetId: 'tech-blueprint' };
  } else if (templateType === 'sprint') {
    templateNodes = [
      {
        id: `check-sprint-${Date.now()}`,
        type: 'checklist',
        position: { x: 120, y: 150 },
        data: {
          title: 'Sprint Backlog',
          items: [
            { id: 's1', text: 'Core feature planning', done: false },
            { id: 's2', text: 'Implementation & UI verification', done: false },
            { id: 's3', text: 'QA & Accessibility audit', done: false },
          ],
          color: 'emerald',
          tags: ['sprint'],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
    ];
    templateBg = { type: 'preset', presetId: 'mat-classic-green' };
  } else if (templateType === 'moodboard') {
    templateNodes = [
      {
        id: `img-specimen-${Date.now()}`,
        type: 'image',
        position: { x: 120, y: 150 },
        data: {
          title: 'Specimen Artifact',
          imageData: '',
          caption: 'Visual inspiration specimen mount',
          color: 'purple',
          frameMode: 'matte',
          tags: ['specimen'],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      },
    ];
    templateBg = { type: 'preset', presetId: 'plain-soft-ivory' };
  }

  const newWall: WallRecord = {
    id: newWallId,
    name: name.trim() || 'Untitled Wall',
    description: description || `Dedicated workspace for ${category} tasks`,
    category,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    color: category === 'technical' ? 'blue' : category === 'sprint' ? 'emerald' : 'slate',
    nodes: templateNodes,
    edges: templateEdges,
    strokes: [],
    viewport: { x: 40, y: 60, zoom: 1.0 },
    background: templateBg,
  };

  await db.boards.put(newWall);
  await db.meta.put({ key: 'activeWallId', value: newWallId });
  clearSyncRecoverySnapshot();
  return newWall;
}

export async function duplicateExistingWall(wallId: string): Promise<WallRecord> {
  const source = await db.boards.get(wallId);
  if (!source) throw new Error('Source wall not found.');

  const cloneId = `wall-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
  const clonedNodes = (source.nodes || []).map((node) => ({
    ...node,
    id: `${node.type}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
  }));

  const clonedWall: WallRecord = {
    ...source,
    id: cloneId,
    name: `${source.name} (Copy)`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    nodes: clonedNodes,
    strokes: (source.strokes || []).map((s) => ({
      ...s,
      id: `${s.id}-copy-${Date.now()}`,
      points: s.points.map((p) => ({ ...p })),
    })),
  };

  await db.boards.put(clonedWall);
  return clonedWall;
}

export async function deleteExistingWall(wallId: string): Promise<{ remainingWalls: WallRecord[]; newActiveWall: WallRecord }> {
  const allWalls = await db.boards.toArray();
  if (allWalls.length <= 1) {
    throw new Error('Cannot delete the only existing wall in the workspace.');
  }

  await db.boards.delete(wallId);
  const remaining = await db.boards.toArray();
  const nextActive = remaining[0];

  await db.meta.put({ key: 'activeWallId', value: nextActive.id });
  clearSyncRecoverySnapshot();
  return { remainingWalls: remaining, newActiveWall: nextActive };
}

export async function switchActiveWall(wallId: string): Promise<WallRecord> {
  const targetWall = await db.boards.get(wallId);
  if (!targetWall) throw new Error('Target wall does not exist.');

  await db.meta.put({ key: 'activeWallId', value: wallId });
  await db.meta.put({ key: 'boardName', value: targetWall.name });
  clearSyncRecoverySnapshot();
  return {
    ...targetWall,
    nodes: normalizeNodeWidths(targetWall.nodes || []),
    strokes: targetWall.strokes || [],
  };
}

export async function renameExistingWall(wallId: string, newName: string): Promise<void> {
  const wall = await db.boards.get(wallId);
  if (wall) {
    wall.name = newName.trim() || 'Untitled Wall';
    wall.updatedAt = Date.now();
    await db.boards.put(wall);
    await db.meta.put({ key: 'boardName', value: wall.name });
  }
}

export async function exportBackup(
  boardName: string,
  background?: WorkspaceBackgroundState
): Promise<string> {
  const walls = await db.boards.toArray();
  const activeWallIdRecord = await db.meta.get('activeWallId');
  const activeWallId = activeWallIdRecord?.value || walls[0]?.id || 'wall-studio-default';
  const currentWall = walls.find((w) => w.id === activeWallId);

  const backup: IdeaWallBackup = {
    version: 3,
    timestamp: Date.now(),
    boardName,
    activeWallId,
    walls,
    nodes: currentWall?.nodes || [],
    edges: currentWall?.edges || [],
    strokes: currentWall?.strokes || [],
    viewport: currentWall?.viewport || { x: 40, y: 60, zoom: 1.0 },
    background: background || currentWall?.background || DEFAULT_BACKGROUND_STATE,
  };

  return JSON.stringify(backup, null, 2);
}

function hasForbiddenProtoKeys(obj: unknown): boolean {
  if (!obj || typeof obj !== 'object') return false;
  return (
    Object.prototype.hasOwnProperty.call(obj, '__proto__') ||
    Object.prototype.hasOwnProperty.call(obj, 'constructor')
  );
}

function sanitizeBackupNodes(rawNodes: unknown): CustomNode[] {
  if (!Array.isArray(rawNodes)) return [];
  const filtered = rawNodes.filter(
    (n: any) =>
      n &&
      typeof n === 'object' &&
      !hasForbiddenProtoKeys(n) &&
      typeof n.id === 'string' &&
      n.id.trim() !== '' &&
      n.position &&
      typeof n.position.x === 'number' &&
      Number.isFinite(n.position.x) &&
      typeof n.position.y === 'number' &&
      Number.isFinite(n.position.y)
  );
  return normalizeNodeWidths(filtered);
}

function sanitizeBackupEdges(rawEdges: unknown): CustomEdge[] {
  if (!Array.isArray(rawEdges)) return [];
  return rawEdges.filter(
    (e: any) =>
      e &&
      typeof e === 'object' &&
      !hasForbiddenProtoKeys(e) &&
      typeof e.id === 'string' &&
      typeof e.source === 'string' &&
      typeof e.target === 'string'
  );
}

function sanitizeBackupStrokes(rawStrokes: unknown): DrawingStroke[] {
  if (!Array.isArray(rawStrokes)) return [];
  return rawStrokes.filter(
    (s: any) =>
      s &&
      typeof s === 'object' &&
      !hasForbiddenProtoKeys(s) &&
      typeof s.id === 'string' &&
      Array.isArray(s.points)
  );
}

export async function importBackup(jsonString: string): Promise<IdeaWallBackup> {
  let parsed: any;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('Invalid JSON syntax in backup file.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid Idea Wall backup: root payload must be an object.');
  }

  // Guard against prototype pollution
  if (hasForbiddenProtoKeys(parsed)) {
    throw new Error('Security Error: Backup file contains prohibited prototype keys.');
  }

  // Multi-wall backup format (Version 3)
  if (Array.isArray(parsed.walls) && parsed.walls.length > 0) {
    const validWalls: WallRecord[] = parsed.walls
      .filter(
        (w: any) =>
          w &&
          typeof w === 'object' &&
          !hasForbiddenProtoKeys(w) &&
          typeof w.id === 'string' &&
          w.id.trim() !== '' &&
          typeof w.name === 'string'
      )
      .map((w: any) => ({
        ...w,
        name: w.name.slice(0, 80).trim() || 'Untitled Wall',
        nodes: sanitizeBackupNodes(w.nodes),
        edges: sanitizeBackupEdges(w.edges),
        strokes: sanitizeBackupStrokes(w.strokes),
      }));

    if (validWalls.length > 0) {
      await db.boards.clear();
      await db.boards.bulkPut(validWalls);
      const activeId = parsed.activeWallId || validWalls[0].id;
      const activeWall = validWalls.find((w) => w.id === activeId) || validWalls[0];

      await db.meta.put({ key: 'activeWallId', value: activeWall.id });
      await db.meta.put({ key: 'boardName', value: activeWall.name });
      clearSyncRecoverySnapshot();

      return {
        version: 3,
        timestamp: parsed.timestamp || Date.now(),
        boardName: activeWall.name,
        activeWallId: activeWall.id,
        walls: validWalls,
        nodes: activeWall.nodes || [],
        edges: activeWall.edges || [],
        strokes: activeWall.strokes || [],
        viewport: activeWall.viewport || { x: 40, y: 60, zoom: 1.0 },
        background: activeWall.background || DEFAULT_BACKGROUND_STATE,
      };
    }
  }

  // Single-board backup fallback (Version 2)
  if (!Array.isArray(parsed.nodes)) {
    throw new Error('Invalid Idea Wall backup: "nodes" must be an array.');
  }

  const validNodes = sanitizeBackupNodes(parsed.nodes);
  const validEdges = sanitizeBackupEdges(parsed.edges);
  const validStrokes = sanitizeBackupStrokes(parsed.strokes);

  const boardName =
    typeof parsed.boardName === 'string' && parsed.boardName.trim() !== ''
      ? parsed.boardName.slice(0, 80).trim()
      : 'Studio Board';

  const importedWall: WallRecord = {
    id: `wall-imported-${Date.now()}`,
    name: boardName,
    description: 'Imported workspace',
    category: 'general',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    nodes: validNodes,
    edges: validEdges,
    strokes: validStrokes,
    viewport: parsed.viewport || { x: 40, y: 60, zoom: 1.0 },
    background: parsed.background || DEFAULT_BACKGROUND_STATE,
  };

  await db.boards.put(importedWall);
  await db.meta.put({ key: 'activeWallId', value: importedWall.id });
  await db.meta.put({ key: 'boardName', value: boardName });
  clearSyncRecoverySnapshot();

  const allWalls = await db.boards.toArray();

  return {
    version: 3,
    timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now(),
    boardName,
    activeWallId: importedWall.id,
    walls: allWalls,
    nodes: validNodes,
    edges: validEdges,
    strokes: validStrokes,
    viewport: importedWall.viewport,
    background: importedWall.background,
  };
}

export async function clearAllData() {
  await db.transaction('rw', db.nodes, db.edges, db.meta, db.boards, async () => {
    await db.nodes.clear();
    await db.edges.clear();
    const currentActive = await db.meta.get('activeWallId');
    if (currentActive?.value) {
      const wall = await db.boards.get(currentActive.value);
      if (wall) {
        wall.nodes = [];
        wall.edges = [];
        wall.strokes = [];
        await db.boards.put(wall);
      }
    }
  });
  clearSyncRecoverySnapshot();
}
