import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useReactFlow, NodeResizer, type NodeProps } from '@xyflow/react';
import { Image as ImageIcon, Upload, Maximize2, X, Download, Square } from 'lucide-react';
import type { ImageNodeData, CardColor, CardSizePreset } from '../../types';
import { ARCHIVE_THEMES } from '../../constants/theme';
import { CardHeader } from './CardHeader';
import { CardFloatingToolbar } from './CardFloatingToolbar';
import { NodeHandles } from './NodeHandles';
import { CardRegistrationCorners } from './CardRegistrationCorners';
import { bringToFront, sendToBack, resolveCardOverlaps } from '../../utils/cardArrangement';
import { useIsNodeOverlapping, useIsSingleSelected } from '../../context/OverlapContext';
import { usePresence } from '../../hooks/usePresence';
import { useGlassSurface } from '../../context/LiquidGlassContext';
import { formatSavedToastLabel, saveImageAsset } from '../../utils/nativeExport';

const PRESET_WIDTHS: Record<CardSizePreset, number> = {
  S: 260,
  M: 340,
  L: 480,
  XL: 720,
  auto: 340,
};

export const ImageNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const nodeData = data as unknown as ImageNodeData;
  const { setNodes, setEdges } = useReactFlow();

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const { shouldRender: showLightbox, isExiting: isLightboxExiting } = usePresence(lightboxOpen, 165);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showTagInput, setShowTagInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { style: glassStyle } = useGlassSurface('cards', 'card');

  const color = nodeData.color || 'purple';
  const pinned = !!nodeData.pinned;
  const collapsed = !!nodeData.collapsed;
  const tags = nodeData.tags || [];
  const sizePreset = nodeData.sizePreset || 'M';
  const isOverlapping = useIsNodeOverlapping(id);
  const isSingleSelected = useIsSingleSelected(id);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [lightboxOpen]);

  const themeTokens = ARCHIVE_THEMES[color] || ARCHIVE_THEMES.purple;

  const handleSizePresetChange = useCallback(
    (preset: CardSizePreset) => {
      window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
      const targetWidth = PRESET_WIDTHS[preset] || 340;
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === id) {
            return {
              ...n,
              style: {
                ...n.style,
                width: targetWidth,
                height: undefined,
              },
              data: {
                ...n.data,
                sizePreset: preset,
                customWidth: targetWidth,
                customHeight: undefined,
                updatedAt: Date.now(),
              },
            };
          }
          return n;
        })
      );
    },
    [id, setNodes]
  );

  const updateData = useCallback(
    (updates: Partial<ImageNodeData>) => {
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === id) {
            return {
              ...node,
              draggable: updates.pinned !== undefined ? !updates.pinned : node.draggable,
              data: {
                ...node.data,
                ...updates,
                updatedAt: Date.now(),
              },
            };
          }
          return node;
        })
      );
    },
    [id, setNodes]
  );

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      window.dispatchEvent(
        new CustomEvent('show-canvas-toast', {
          detail: { type: 'error', message: 'Please choose a valid image file (PNG, JPG, WebP, SVG).' },
        })
      );
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      window.dispatchEvent(
        new CustomEvent('show-canvas-toast', {
          detail: { type: 'error', message: 'Image exceeds the 15MB local workspace limit.' },
        })
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateData({
          imageData: reader.result,
          title: nodeData.title || file.name.replace(/\.[^/.]+$/, ''),
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          processFile(file);
          break;
        }
      }
    }
  };

  const isSafeImageUri = (uri?: string): boolean => {
    if (!uri || typeof uri !== 'string') return false;
    const trimmed = uri.trim();
    return /^(?:data:image\/[a-z0-9.+-]+[,;]|https?:\/\/|blob:)/i.test(trimmed);
  };

  const safeImageData = isSafeImageUri(nodeData.imageData) ? nodeData.imageData : '';

  const handleDownload = async () => {
    if (!safeImageData) return;
    try {
      const result = await saveImageAsset(safeImageData, nodeData.title || 'specimen');
      if (result.cancelled) return;
      if (result.saved) {
        window.dispatchEvent(
          new CustomEvent('show-canvas-toast', {
            detail: {
              type: 'success',
              message: formatSavedToastLabel(result, 'Image exported'),
            },
          })
        );
      }
    } catch {
      window.dispatchEvent(
        new CustomEvent('show-canvas-toast', {
          detail: {
            type: 'error',
            message: 'Failed to export specimen image',
          },
        })
      );
    }
  };

  const handleDelete = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  }, [id, setNodes, setEdges]);

  const handleDuplicate = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    const newId = `image-${Date.now()}`;
    setNodes((nds) => {
      const current = nds.find((n) => n.id === id);
      if (!current) return nds;
      return [
        ...nds,
        {
          ...current,
          id: newId,
          position: {
            x: current.position.x + 24,
            y: current.position.y + 24,
          },
          data: {
            ...current.data,
            title: `${nodeData.title || 'Image'} (Copy)`,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          selected: false,
        },
      ];
    });
  }, [id, nodeData.title, setNodes]);

  const handleBringToFront = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => bringToFront(nds, new Set([id])));
  }, [id, setNodes]);

  const handleSendToBack = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => sendToBack(nds, new Set([id])));
  }, [id, setNodes]);

  const handleSeparateOverlap = useCallback(() => {
    window.dispatchEvent(new CustomEvent('take-canvas-snapshot'));
    setNodes((nds) => resolveCardOverlaps(nds, new Set([id])));
  }, [id, setNodes]);

  return (
    <>
      <CardFloatingToolbar
        isVisible={Boolean(selected && isSingleSelected)}
        color={color}
        onColorChange={(newColor: CardColor) => updateData({ color: newColor })}
        sizePreset={sizePreset}
        onSizePresetChange={handleSizePresetChange}
        pinned={pinned}
        onTogglePin={() => updateData({ pinned: !pinned })}
        collapsed={collapsed}
        onToggleCollapse={() => updateData({ collapsed: !collapsed })}
        onToggleTagInput={() => setShowTagInput((prev) => !prev)}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onBringToFront={handleBringToFront}
        onSendToBack={handleSendToBack}
        onSeparateOverlap={handleSeparateOverlap}
        isOverlapping={isOverlapping}
      />
      <NodeResizer
        isVisible={selected && !pinned}
        minWidth={240}
        minHeight={160}
        maxWidth={1100}
        maxHeight={1400}
        lineClassName="!border-blue-500/60 !border-dashed"
        handleClassName="!w-2.5 !h-2.5 !bg-blue-500 !border !border-white !rounded-sm hover:!scale-125 !shadow-md"
        onResizeEnd={(_evt, params) => {
          updateData({
            customWidth: Math.round(params.width),
            customHeight: Math.round(params.height),
          });
        }}
      />
      <div
        onDoubleClick={(e) => e.stopPropagation()}
        style={{
          width: nodeData.customWidth ? `${nodeData.customWidth}px` : undefined,
          height: !collapsed && nodeData.customHeight ? `${nodeData.customHeight}px` : undefined,
        }}
        className="node-entrance-animate group relative w-full h-full min-w-[240px] flex flex-col"
      >
        <CardRegistrationCorners selected={selected} />
        <NodeHandles colorHex={themeTokens.accentHex} />

        <div
          onPaste={handlePaste}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          tabIndex={0}
          style={glassStyle}
          className={`ui-card-shell ui-glass-radius border transition-all duration-150 w-full h-full flex flex-col flex-1 outline-none overflow-hidden ${
            isDragOver ? 'border-[var(--ui-accent)] ring-1 ring-[var(--ui-accent-border)]' : ''
          } ${selected ? 'ui-card-shell-selected ring-1 ring-[var(--ui-accent-border)]' : ''}`}
        >

        <CardHeader
          title={nodeData.title || ''}
          onTitleChange={(title) => updateData({ title })}
          color={color}
          tags={tags}
          onAddTag={(tag) => updateData({ tags: [...tags, tag] })}
          onRemoveTag={(tag) => updateData({ tags: tags.filter((t) => t !== tag) })}
          showTagInput={showTagInput}
          onCloseTagInput={() => setShowTagInput(false)}
          pinned={pinned}
          onTogglePin={() => updateData({ pinned: !pinned })}
          collapsed={collapsed}
          onToggleCollapse={() => updateData({ collapsed: !collapsed })}
          placeholder="Image Title"
          icon={<ImageIcon size={13} />}
          onSeparateOverlap={handleSeparateOverlap}
          isOverlapping={isOverlapping}
        />

        <div
          className={`collapse-accordion ${collapsed ? '' : 'flex-1 min-h-0'}`}
          data-collapsed={collapsed}
          aria-hidden={collapsed}
        >
          <div className="collapse-accordion-inner flex-1">
          <div className="p-3 flex-1 flex flex-col min-h-0 overflow-hidden">
            {safeImageData ? (
              <div
                className={`relative group/preview rounded transition-all duration-200 overflow-hidden flex-1 min-h-[140px] flex flex-col items-center justify-center ${
                  nodeData.frameMode === 'matte'
                    ? 'p-2.5 bg-[#f4f1ea] border-2 border-[#d4cec0] shadow-md text-zinc-700'
                    : 'border border-[var(--ui-chrome-border)] bg-[var(--ui-input-bg)]'
                }`}
              >
                <img
                  src={safeImageData}
                  alt={nodeData.title || 'Specimen'}
                  onLoad={() => setImageLoaded(true)}
                  className={`w-full h-full max-h-none object-contain flex-1 transition-all duration-300 ${
                    imageLoaded ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-95 blur-[2px]'
                  } ${
                    nodeData.frameMode === 'matte' ? 'rounded-sm shadow-sm' : ''
                  }`}
                />

                {nodeData.frameMode === 'matte' && (
                  <div className="pt-1.5 px-0.5 w-full flex items-center justify-between text-[8px] font-mono tracking-widest text-zinc-600 uppercase select-none">
                    <span>SPECIMEN // ARCHIVE</span>
                    <span>1:1 SCALE</span>
                  </div>
                )}

                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateData({
                        frameMode: nodeData.frameMode === 'matte' ? 'flush' : 'matte',
                      } as any)
                    }
                    className={`btn-tactile p-1.5 rounded border transition-colors ${
                      nodeData.frameMode === 'matte'
                        ? 'bg-amber-400 text-zinc-950 border-amber-300'
                        : 'bg-zinc-900 border-zinc-700 text-white hover:bg-zinc-800'
                    }`}
                    title={
                      nodeData.frameMode === 'matte'
                        ? 'Switch to Flush Edge'
                        : 'Switch to Studio Matte Frame'
                    }
                  >
                    <Square size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="btn-tactile p-1.5 rounded bg-zinc-900 border border-zinc-700 text-white hover:bg-zinc-800 transition-colors"
                    title="Fullscreen Lightbox"
                  >
                    <Maximize2 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="btn-tactile p-1.5 rounded bg-zinc-900 border border-zinc-700 text-white hover:bg-zinc-800 transition-colors"
                    title="Download Image"
                  >
                    <Download size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-tactile p-1.5 rounded bg-zinc-900 border border-zinc-700 text-white hover:bg-zinc-800 transition-colors"
                    title="Replace Image"
                  >
                    <Upload size={13} />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-[var(--ui-chrome-border-strong)] hover:border-[var(--ui-accent)] rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[var(--ui-input-bg)]"
              >
                <Upload size={18} className="text-[var(--ui-text-muted)] mb-2" />
                <p className="text-xs font-mono text-[var(--ui-text-secondary)]">Click or Drop Image</p>
                <p className="text-[10px] font-mono text-[var(--ui-text-muted)] mt-0.5">Ctrl + V to paste</p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />

            <input
              type="text"
              value={nodeData.caption || ''}
              onChange={(e) => updateData({ caption: e.target.value })}
              placeholder="Add caption or provenance..."
              className="mt-2.5 bg-transparent text-xs text-[var(--ui-text-secondary)] placeholder:text-[var(--ui-text-placeholder)] outline-none border-t border-[var(--ui-divider)] pt-2"
              onMouseDown={(e) => e.stopPropagation()}
            />
          </div>
          </div>
        </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {showLightbox && safeImageData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={nodeData.title ? `Image preview: ${nodeData.title}` : 'Image preview'}
          className={`fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6 backdrop-blur-md select-none ${
            isLightboxExiting ? 'modal-backdrop-exit pointer-events-none' : 'modal-backdrop-animate'
          }`}
          onClick={() => setLightboxOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative max-w-5xl max-h-[92vh] flex flex-col items-center ${
              isLightboxExiting ? 'modal-card-exit' : 'modal-card-animate'
            }`}
          >
            <img
              src={safeImageData}
              alt={nodeData.title || 'Specimen'}
              className="max-w-full max-h-[82vh] rounded-lg shadow-2xl object-contain border border-zinc-800"
            />
            <button
              type="button"
              aria-label="Close image preview"
              onClick={() => setLightboxOpen(false)}
              className="btn-tactile absolute top-2 right-2 p-1.5 rounded-lg bg-zinc-900/90 text-white hover:bg-zinc-800 border border-zinc-700 shadow-xl"
            >
              <X size={16} />
            </button>
            {nodeData.title && (
              <p className="text-center text-xs font-mono text-zinc-400 mt-3 uppercase tracking-wider">
                {nodeData.title}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
