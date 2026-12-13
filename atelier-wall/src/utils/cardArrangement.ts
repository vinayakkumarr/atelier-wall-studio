import type { CustomNode } from '../types';

interface RectBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

function getNodeBounds(node: CustomNode): RectBounds {
  const x = Math.round(node.position.x);
  const y = Math.round(node.position.y);

  const data = (node.data || {}) as Record<string, any>;

  let width = 320;
  if (typeof node.measured?.width === 'number' && node.measured.width > 0) {
    width = node.measured.width;
  } else if (typeof data.customWidth === 'number' && data.customWidth > 0) {
    width = data.customWidth;
  } else if (typeof node.width === 'number' && node.width > 0) {
    width = node.width;
  } else if (data.sizePreset === 'S') {
    width = 260;
  } else if (data.sizePreset === 'L') {
    width = 440;
  } else if (data.sizePreset === 'XL') {
    width = 600;
  } else if (node.type === 'group') {
    width = 420;
  } else if (node.type === 'creative') {
    width = 360;
  }

  let height = 220;
  if (typeof node.measured?.height === 'number' && node.measured.height > 0) {
    height = node.measured.height;
  } else if (typeof data.customHeight === 'number' && data.customHeight > 0) {
    height = data.customHeight;
  } else if (typeof node.height === 'number' && node.height > 0) {
    height = node.height;
  } else if (data.collapsed) {
    height = 46;
  } else if (node.type === 'group') {
    height = 300;
  } else if (node.type === 'creative') {
    height = 200;
  }

  return {
    x,
    y,
    width,
    height,
    right: x + width,
    bottom: y + height,
    centerX: x + width / 2,
    centerY: y + height / 2,
  };
}

function checkRectOverlap(a: RectBounds, b: RectBounds, margin = 0): boolean {
  return (
    a.x < b.right + margin &&
    a.right > b.x - margin &&
    a.y < b.bottom + margin &&
    a.bottom > b.y - margin
  );
}

export function detectOverlaps(nodes: CustomNode[], margin = 0): Map<string, string[]> {
  const overlapMap = new Map<string, string[]>();
  nodes.forEach((n) => overlapMap.set(n.id, []));

  const bounds = nodes.map((n) => ({
    id: n.id,
    type: n.type,
    rect: getNodeBounds(n),
  }));

  for (let i = 0; i < bounds.length; i++) {
    // Zones encapsulate cards and should not trigger card collision warnings
    if (bounds[i].type === 'group') continue;

    for (let j = i + 1; j < bounds.length; j++) {
      if (bounds[j].type === 'group') continue;

      if (checkRectOverlap(bounds[i].rect, bounds[j].rect, margin)) {
        overlapMap.get(bounds[i].id)?.push(bounds[j].id);
        overlapMap.get(bounds[j].id)?.push(bounds[i].id);
      }
    }
  }

  return overlapMap;
}

/** Resolves overlapping cards along the minimum translation axis while honoring pinned nodes. */
export function resolveCardOverlaps(
  allNodes: CustomNode[],
  targetNodeIds?: Set<string>,
  gap = 24,
  maxIterations = 6
): CustomNode[] {
  if (allNodes.length < 2) return allNodes;

  const nodes = allNodes.map((n) => ({
    ...n,
    position: { ...n.position },
  }));

  const isTarget = (id: string) => (!targetNodeIds || targetNodeIds.has(id));

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    let hasMovement = false;

    const bounds = nodes.map((n) => ({
      id: n.id,
      node: n,
      isPinned: !!(n.data as any)?.pinned,
      rect: getNodeBounds(n),
    }));

    for (let i = 0; i < bounds.length; i++) {
      const a = bounds[i];
      if (a.node.type === 'group') continue;

      for (let j = i + 1; j < bounds.length; j++) {
        const b = bounds[j];
        if (b.node.type === 'group') continue;

        if (targetNodeIds && !isTarget(a.id) && !isTarget(b.id)) continue;

        if (checkRectOverlap(a.rect, b.rect, gap)) {
          const overlapX = Math.min(a.rect.right - b.rect.x, b.rect.right - a.rect.x) + gap;
          const overlapY = Math.min(a.rect.bottom - b.rect.y, b.rect.bottom - a.rect.y) + gap;

          if (overlapX < overlapY) {
            const pushDir = a.rect.centerX <= b.rect.centerX ? 1 : -1;
            const shiftA = a.isPinned ? 0 : (b.isPinned ? -pushDir * overlapX : -pushDir * (overlapX / 2));
            const shiftB = b.isPinned ? 0 : (a.isPinned ? pushDir * overlapX : pushDir * (overlapX / 2));

            if (shiftA !== 0) {
              a.node.position.x = Math.round(a.node.position.x + shiftA);
              a.rect = getNodeBounds(a.node);
              hasMovement = true;
            }
            if (shiftB !== 0) {
              b.node.position.x = Math.round(b.node.position.x + shiftB);
              b.rect = getNodeBounds(b.node);
              hasMovement = true;
            }
          } else {
            const pushDir = a.rect.centerY <= b.rect.centerY ? 1 : -1;
            const shiftA = a.isPinned ? 0 : (b.isPinned ? -pushDir * overlapY : -pushDir * (overlapY / 2));
            const shiftB = b.isPinned ? 0 : (a.isPinned ? pushDir * overlapY : pushDir * (overlapY / 2));

            if (shiftA !== 0) {
              a.node.position.y = Math.round(a.node.position.y + shiftA);
              a.rect = getNodeBounds(a.node);
              hasMovement = true;
            }
            if (shiftB !== 0) {
              b.node.position.y = Math.round(b.node.position.y + shiftB);
              b.rect = getNodeBounds(b.node);
              hasMovement = true;
            }
          }
        }
      }
    }

    if (!hasMovement) break;
  }

  return nodes;
}

/**
 * Distributes selected cards horizontally with uniform gap, avoiding all overlaps.
 */
export function distributeNodesHorizontally(
  selectedNodes: CustomNode[],
  allNodes: CustomNode[],
  gap = 24
): CustomNode[] {
  if (selectedNodes.length < 2) return allNodes;

  const selIds = new Set(selectedNodes.map((n) => n.id));
  const sorted = [...selectedNodes].sort((a, b) => a.position.x - b.position.x);

  const newPositions = new Map<string, { x: number; y: number }>();
  let currentX = sorted[0].position.x;

  sorted.forEach((node, idx) => {
    const bounds = getNodeBounds(node);
    if (idx === 0) {
      newPositions.set(node.id, { x: currentX, y: node.position.y });
      currentX += bounds.width + gap;
    } else {
      newPositions.set(node.id, { x: Math.round(currentX), y: node.position.y });
      currentX += bounds.width + gap;
    }
  });

  return allNodes.map((n) => {
    if (selIds.has(n.id)) {
      const pos = newPositions.get(n.id);
      return pos ? { ...n, position: pos } : n;
    }
    return n;
  });
}

/**
 * Distributes selected cards vertically with uniform gap, avoiding all overlaps.
 */
export function distributeNodesVertically(
  selectedNodes: CustomNode[],
  allNodes: CustomNode[],
  gap = 24
): CustomNode[] {
  if (selectedNodes.length < 2) return allNodes;

  const selIds = new Set(selectedNodes.map((n) => n.id));
  const sorted = [...selectedNodes].sort((a, b) => a.position.y - b.position.y);

  const newPositions = new Map<string, { x: number; y: number }>();
  let currentY = sorted[0].position.y;

  sorted.forEach((node, idx) => {
    const bounds = getNodeBounds(node);
    if (idx === 0) {
      newPositions.set(node.id, { x: node.position.x, y: currentY });
      currentY += bounds.height + gap;
    } else {
      newPositions.set(node.id, { x: node.position.x, y: Math.round(currentY) });
      currentY += bounds.height + gap;
    }
  });

  return allNodes.map((n) => {
    if (selIds.has(n.id)) {
      const pos = newPositions.get(n.id);
      return pos ? { ...n, position: pos } : n;
    }
    return n;
  });
}

/**
 * Aligns selected cards along Left, Center, Right, Top, Middle, or Bottom edge.
 */
export function alignNodes(
  selectedNodes: CustomNode[],
  allNodes: CustomNode[],
  alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'
): CustomNode[] {
  if (selectedNodes.length < 2) return allNodes;

  const selIds = new Set(selectedNodes.map((n) => n.id));
  const bounds = selectedNodes.map((n) => ({ node: n, rect: getNodeBounds(n) }));

  let targetCoord = 0;
  switch (alignment) {
    case 'left':
      targetCoord = Math.min(...bounds.map((b) => b.rect.x));
      break;
    case 'center':
      targetCoord = Math.round(
        bounds.reduce((sum, b) => sum + b.rect.centerX, 0) / bounds.length
      );
      break;
    case 'right':
      targetCoord = Math.max(...bounds.map((b) => b.rect.right));
      break;
    case 'top':
      targetCoord = Math.min(...bounds.map((b) => b.rect.y));
      break;
    case 'middle':
      targetCoord = Math.round(
        bounds.reduce((sum, b) => sum + b.rect.centerY, 0) / bounds.length
      );
      break;
    case 'bottom':
      targetCoord = Math.max(...bounds.map((b) => b.rect.bottom));
      break;
  }

  return allNodes.map((n) => {
    if (!selIds.has(n.id)) return n;
    const b = bounds.find((x) => x.node.id === n.id);
    if (!b) return n;

    let newX = n.position.x;
    let newY = n.position.y;

    if (alignment === 'left') newX = targetCoord;
    if (alignment === 'center') newX = Math.round(targetCoord - b.rect.width / 2);
    if (alignment === 'right') newX = Math.round(targetCoord - b.rect.width);
    if (alignment === 'top') newY = targetCoord;
    if (alignment === 'middle') newY = Math.round(targetCoord - b.rect.height / 2);
    if (alignment === 'bottom') newY = Math.round(targetCoord - b.rect.height);

    return {
      ...n,
      position: { x: newX, y: newY },
    };
  });
}

/**
 * Bring nodes to the absolute front of the stack.
 */
export function bringToFront(allNodes: CustomNode[], targetIds: Set<string>): CustomNode[] {
  const currentMaxZ = allNodes.reduce((max, n) => Math.max(max, n.zIndex || 0), 0);
  let nextZ = currentMaxZ + 1;

  return allNodes.map((n) => {
    if (targetIds.has(n.id)) {
      return { ...n, zIndex: nextZ++ };
    }
    return n;
  });
}

/**
 * Send nodes to the absolute back of the stack.
 */
export function sendToBack(allNodes: CustomNode[], targetIds: Set<string>): CustomNode[] {
  const currentMinZ = allNodes.reduce((min, n) => Math.min(min, n.zIndex || 0), 0);
  let nextZ = currentMinZ - targetIds.size;

  return allNodes.map((n) => {
    if (targetIds.has(n.id)) {
      return { ...n, zIndex: nextZ++ };
    }
    return n;
  });
}

/**
 * Bring nodes forward by 1 visual layer.
 */
export function bringForward(allNodes: CustomNode[], targetIds: Set<string>): CustomNode[] {
  return allNodes.map((n) => {
    if (targetIds.has(n.id)) {
      return { ...n, zIndex: (n.zIndex || 0) + 1 };
    }
    return n;
  });
}

/**
 * Send nodes backward by 1 visual layer.
 */
export function sendBackward(allNodes: CustomNode[], targetIds: Set<string>): CustomNode[] {
  return allNodes.map((n) => {
    if (targetIds.has(n.id)) {
      return { ...n, zIndex: Math.max(0, (n.zIndex || 0) - 1) };
    }
    return n;
  });
}

/**
 * Arranges all cards into a clean grid using each card's real width and height
 * so wide Specimen cards and tall Checklists never overlap neighbors.
 */
export function arrangeNodesInCleanGrid(
  allNodes: CustomNode[],
  gapX = 32,
  gapY = 32
): CustomNode[] {
  if (allNodes.length === 0) return allNodes;

  const cards = allNodes.filter((n) => n.type !== 'group');
  const zones = allNodes.filter((n) => n.type === 'group');

  const positioned = new Map<string, { x: number; y: number }>();

  const cols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(Math.max(1, cards.length) * 1.3))));
  const startX = 80;
  let currentY = 120;

  for (let i = 0; i < cards.length; i += cols) {
    const rowCards = cards.slice(i, i + cols);
    let currentX = startX;
    let rowMaxH = 0;

    rowCards.forEach((node) => {
      const bounds = getNodeBounds(node);
      positioned.set(node.id, { x: Math.round(currentX), y: Math.round(currentY) });
      currentX += bounds.width + gapX;
      rowMaxH = Math.max(rowMaxH, bounds.height);
    });

    currentY += rowMaxH + gapY;
  }

  if (zones.length > 0) {
    let zoneX = startX;
    zones.forEach((zone) => {
      const bounds = getNodeBounds(zone);
      positioned.set(zone.id, { x: Math.round(zoneX), y: Math.round(currentY) });
      zoneX += bounds.width + gapX;
    });
  }

  return allNodes.map((node) => {
    const nextPos = positioned.get(node.id);
    return nextPos ? { ...node, position: nextPos } : node;
  });
}

/**
 * Finds the nearest open canvas spot around a preferred spawn position so new cards
 * do not stack directly on top of existing cards.
 */
export function findOpenSpawnPosition(
  existingNodes: CustomNode[],
  preferredPos: { x: number; y: number },
  width = 320,
  height = 220,
  gap = 24
): { x: number; y: number } {
  const nonGroupBounds = existingNodes
    .filter((n) => n.type !== 'group')
    .map((n) => getNodeBounds(n));

  if (nonGroupBounds.length === 0) {
    return { x: Math.round(preferredPos.x), y: Math.round(preferredPos.y) };
  }

  const candidateOffsets: [number, number][] = [[0, 0]];
  const stepX = 64;
  const stepY = 56;
  for (let ring = 1; ring <= 8; ring++) {
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        if (Math.abs(dx) === ring || Math.abs(dy) === ring) {
          candidateOffsets.push([dx * stepX, dy * stepY]);
        }
      }
    }
  }

  for (const [ox, oy] of candidateOffsets) {
    const cx = Math.round(preferredPos.x + ox);
    const cy = Math.round(preferredPos.y + oy);
    const testRect: RectBounds = {
      x: cx,
      y: cy,
      width,
      height,
      right: cx + width,
      bottom: cy + height,
      centerX: cx + width / 2,
      centerY: cy + height / 2,
    };

    const collides = nonGroupBounds.some((b) => checkRectOverlap(testRect, b, gap));
    if (!collides) {
      return { x: cx, y: cy };
    }
  }

  return { x: Math.round(preferredPos.x + 40), y: Math.round(preferredPos.y + 40) };
}

export interface AlignmentLine {
  pos: number;
  start: number;
  end: number;
}

export interface AlignmentGuideSet {
  vertical: AlignmentLine | null;
  horizontal: AlignmentLine | null;
}

/**
 * Computes faint edge/center alignment snap guide lines between the dragged card
 * and nearby peer cards in flow coordinates.
 */
export function computeAlignmentGuides(
  draggedNode: CustomNode,
  allNodes: CustomNode[],
  threshold = 6
): AlignmentGuideSet {
  const active = getNodeBounds(draggedNode);
  let bestDx = threshold + 1;
  let bestDy = threshold + 1;
  let vertical: AlignmentLine | null = null;
  let horizontal: AlignmentLine | null = null;

  const xPoints = [active.x, active.centerX, active.right];
  const yPoints = [active.y, active.centerY, active.bottom];

  for (const peerNode of allNodes) {
    if (peerNode.id === draggedNode.id) continue;
    if (draggedNode.type !== 'group' && peerNode.type === 'group') continue;

    const peer = getNodeBounds(peerNode);
    const peerXs = [peer.x, peer.centerX, peer.right];
    const peerYs = [peer.y, peer.centerY, peer.bottom];

    for (const ax of xPoints) {
      for (const px of peerXs) {
        const diff = Math.abs(ax - px);
        if (diff <= threshold && diff < bestDx) {
          bestDx = diff;
          vertical = {
            pos: px,
            start: Math.min(active.y, peer.y) - 24,
            end: Math.max(active.bottom, peer.bottom) + 24,
          };
        }
      }
    }

    for (const ay of yPoints) {
      for (const py of peerYs) {
        const diff = Math.abs(ay - py);
        if (diff <= threshold && diff < bestDy) {
          bestDy = diff;
          horizontal = {
            pos: py,
            start: Math.min(active.x, peer.x) - 24,
            end: Math.max(active.right, peer.right) + 24,
          };
        }
      }
    }
  }

  return { vertical, horizontal };
}
