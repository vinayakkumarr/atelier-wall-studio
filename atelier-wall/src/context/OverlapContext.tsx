import React, { createContext, useContext } from 'react';

interface CanvasUiContextValue {
  overlappingIds: Set<string>;
  singleSelectedId: string | null;
}

const CanvasUiContext = createContext<CanvasUiContextValue>({
  overlappingIds: new Set(),
  singleSelectedId: null,
});

export const OverlapProvider: React.FC<{
  overlappingIds: Set<string>;
  singleSelectedId?: string | null;
  children: React.ReactNode;
}> = ({ overlappingIds, singleSelectedId = null, children }) => (
  <CanvasUiContext.Provider value={{ overlappingIds, singleSelectedId }}>
    {children}
  </CanvasUiContext.Provider>
);

export function useIsNodeOverlapping(nodeId: string): boolean {
  const { overlappingIds } = useContext(CanvasUiContext);
  return overlappingIds.has(nodeId);
}

export function useIsSingleSelected(nodeId: string): boolean {
  const { singleSelectedId } = useContext(CanvasUiContext);
  return singleSelectedId === nodeId;
}
