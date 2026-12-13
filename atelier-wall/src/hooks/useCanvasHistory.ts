import { useState, useCallback, useRef } from 'react';
import type { CustomNode, CustomEdge, DrawingStroke } from '../types';

interface HistorySnapshot {
  nodes: CustomNode[];
  edges: CustomEdge[];
  strokes: DrawingStroke[];
}

const MAX_HISTORY = 40;

export function useCanvasHistory() {
  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);
  const isUndoRedoAction = useRef(false);

  const takeSnapshot = useCallback(
    (nodes: CustomNode[], edges: CustomEdge[], strokes: DrawingStroke[] = []) => {
      if (isUndoRedoAction.current) {
        isUndoRedoAction.current = false;
        return;
      }

      setPast((prev) => {
        const cloned: HistorySnapshot = {
          nodes: JSON.parse(JSON.stringify(nodes)),
          edges: JSON.parse(JSON.stringify(edges)),
          strokes: JSON.parse(JSON.stringify(strokes)),
        };
        const updated = [...prev, cloned];
        if (updated.length > MAX_HISTORY) {
          return updated.slice(updated.length - MAX_HISTORY);
        }
        return updated;
      });

      setFuture([]);
    },
    []
  );

  const undo = useCallback(
    (
      currentNodes: CustomNode[],
      currentEdges: CustomEdge[],
      currentStrokes: DrawingStroke[],
      applyState: (nodes: CustomNode[], edges: CustomEdge[], strokes: DrawingStroke[]) => void
    ) => {
      if (past.length === 0) return false;

      const previous = past[past.length - 1];
      const newPast = past.slice(0, past.length - 1);

      isUndoRedoAction.current = true;
      setFuture((prev) => [
        {
          nodes: JSON.parse(JSON.stringify(currentNodes)),
          edges: JSON.parse(JSON.stringify(currentEdges)),
          strokes: JSON.parse(JSON.stringify(currentStrokes)),
        },
        ...prev,
      ]);
      setPast(newPast);

      applyState(previous.nodes, previous.edges, previous.strokes || []);
      return true;
    },
    [past]
  );

  const redo = useCallback(
    (
      currentNodes: CustomNode[],
      currentEdges: CustomEdge[],
      currentStrokes: DrawingStroke[],
      applyState: (nodes: CustomNode[], edges: CustomEdge[], strokes: DrawingStroke[]) => void
    ) => {
      if (future.length === 0) return false;

      const next = future[0];
      const newFuture = future.slice(1);

      isUndoRedoAction.current = true;
      setPast((prev) => [
        ...prev,
        {
          nodes: JSON.parse(JSON.stringify(currentNodes)),
          edges: JSON.parse(JSON.stringify(currentEdges)),
          strokes: JSON.parse(JSON.stringify(currentStrokes)),
        },
      ]);
      setFuture(newFuture);

      applyState(next.nodes, next.edges, next.strokes || []);
      return true;
    },
    [future]
  );

  return {
    takeSnapshot,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  };
}
