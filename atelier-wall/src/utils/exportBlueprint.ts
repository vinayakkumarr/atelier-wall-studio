import type {
  CustomNode,
  CustomEdge,
  DrawingStroke,
  BackgroundPreset,
  CardColor,
  HandwritingFontStyle,
} from '../types';
import { ARCHIVE_THEMES } from '../constants/theme';
import {
  ATELIER_MARK_DARK,
  ATELIER_WALL_PATHS,
  ATELIER_WORDMARK_PATHS,
} from '../constants/brandGeometry';
import { HANDWRITING_FONTS } from '../constants/handwriting';
import { getStrokeBounds, getStrokeSvgAppearance } from './drawingEngine';
import { saveExportFile, type NativeSaveResult } from './nativeExport';

let cachedFontCssPromise: Promise<string> | null = null;

async function readFontBuffer(assetUrl: string): Promise<ArrayBuffer | null> {
  try {
    const resp = await fetch(assetUrl);
    if (resp.ok) {
      return await resp.arrayBuffer();
    }
  } catch {
    // Electron file:// origins may reject fetch() for local font assets.
  }

  return await new Promise<ArrayBuffer | null>((resolve) => {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', assetUrl, true);
      xhr.responseType = 'arraybuffer';
      xhr.onload = () => {
        if ((xhr.status === 200 || xhr.status === 0) && xhr.response instanceof ArrayBuffer) {
          resolve(xhr.response);
        } else {
          resolve(null);
        }
      };
      xhr.onerror = () => resolve(null);
      xhr.send();
    } catch {
      resolve(null);
    }
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Inlines loaded self-hosted @font-face rules as base64 data URIs so SVG blueprints
 * and PNG rasterizations render real handwriting & mono/sans fonts portably offline.
 */
async function getEmbeddedFontCss(): Promise<string> {
  if (cachedFontCssPromise) return cachedFontCssPromise;

  cachedFontCssPromise = (async () => {
    const cssChunks: string[] = [];
    const seenUrls = new Set<string>();

    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }

      for (const rule of Array.from(rules)) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        const rawText = rule.cssText;
        const urlMatch = rawText.match(/url\(["']?([^"')]+)["']?\)/);
        if (!urlMatch) continue;

        const assetUrl = urlMatch[1];
        if (assetUrl.startsWith('data:')) {
          cssChunks.push(rawText);
          continue;
        }
        if (seenUrls.has(assetUrl)) continue;
        seenUrls.add(assetUrl);

        try {
          const buf = await readFontBuffer(assetUrl);
          if (!buf) continue;
          const mime = assetUrl.endsWith('.woff') ? 'font/woff' : 'font/woff2';
          const b64 = arrayBufferToBase64(buf);
          const inlined = rawText.replace(
            /src:[^;]+;/,
            `src: url("data:${mime};base64,${b64}") format("${assetUrl.endsWith('.woff') ? 'woff' : 'woff2'}");`
          );
          cssChunks.push(inlined);
        } catch {
          // Graceful fallback to system font if fetch fails
        }
      }
    }

    return cssChunks.join('\n');
  })();

  return cachedFontCssPromise;
}

function escapeXml(unsafe: unknown): string {
  if (unsafe === null || unsafe === undefined) return '';
  return String(unsafe).replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return c;
    }
  });
}

function sanitizeXmlComment(str: unknown): string {
  if (!str) return '';
  return String(str).replace(/--/g, '__').replace(/>/g, '');
}

function truncateToWidth(text: string, maxWidthPx: number, approxCharPx = 6.4): string {
  const maxChars = Math.max(8, Math.floor(maxWidthPx / approxCharPx));
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1)}…`;
}

function getNodeDims(node: CustomNode): { w: number; h: number } {
  const data = node.data as Record<string, unknown> | undefined;
  const fallbackW = node.type === 'group' ? 440 : node.type === 'handwriting' ? 260 : 320;
  const fallbackH = node.type === 'group' ? 280 : node.type === 'handwriting' ? 64 : 190;
  const w =
    Number(node.measured?.width) ||
    Number(node.style?.width) ||
    Number(data?.customWidth) ||
    fallbackW;
  const h =
    Number(node.measured?.height) ||
    Number(node.style?.height) ||
    Number(data?.customHeight) ||
    fallbackH;
  return { w: Math.max(120, w), h: Math.max(48, h) };
}

function getAnchorPoints(
  src: CustomNode,
  tgt: CustomNode
): { sx: number; sy: number; tx: number; ty: number; axis: 'h' | 'v' } {
  const sDim = getNodeDims(src);
  const tDim = getNodeDims(tgt);
  const sCx = src.position.x + sDim.w / 2;
  const sCy = src.position.y + sDim.h / 2;
  const tCx = tgt.position.x + tDim.w / 2;
  const tCy = tgt.position.y + tDim.h / 2;
  const dx = tCx - sCx;
  const dy = tCy - sCy;

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0
      ? { sx: src.position.x + sDim.w, sy: sCy, tx: tgt.position.x, ty: tCy, axis: 'h' }
      : { sx: src.position.x, sy: sCy, tx: tgt.position.x + tDim.w, ty: tCy, axis: 'h' };
  }
  return dy >= 0
    ? { sx: sCx, sy: src.position.y + sDim.h, tx: tCx, ty: tgt.position.y, axis: 'v' }
    : { sx: sCx, sy: src.position.y, tx: tCx, ty: tgt.position.y + tDim.h, axis: 'v' };
}

interface BuildSvgOptions {
  strokesBehindCards?: boolean;
  embeddedFontCss?: string;
}

function renderStrokesSvg(strokes: DrawingStroke[]): string {
  let out = '';
  strokes.forEach((stroke) => {
    const app = getStrokeSvgAppearance(stroke);
    if (!app.d) return;
    if (app.mode === 'stroke') {
      out += `  <path d="${app.d}" fill="none" stroke="${escapeXml(stroke.color)}" stroke-width="${app.strokeWidth}" stroke-linecap="${app.lineCap || 'round'}" stroke-linejoin="round" opacity="${app.opacity}" />\n`;
    } else {
      out += `  <path d="${app.d}" fill="${escapeXml(stroke.color)}" opacity="${app.opacity}" />\n`;
    }
  });
  return out;
}

function buildBoardSvgDocument(
  nodes: CustomNode[],
  edges: CustomEdge[],
  boardName: string,
  preset: BackgroundPreset | null,
  strokes: DrawingStroke[] = [],
  options: BuildSvgOptions = {}
): { svg: string; width: number; height: number } | null {
  if (nodes.length === 0 && strokes.length === 0) {
    return null;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  nodes.forEach((node) => {
    const { w, h } = getNodeDims(node);
    minX = Math.min(minX, node.position.x);
    minY = Math.min(minY, node.position.y);
    maxX = Math.max(maxX, node.position.x + w);
    maxY = Math.max(maxY, node.position.y + h);
  });

  strokes.forEach((stroke) => {
    const b = getStrokeBounds(stroke);
    if (b.width <= 0) return;
    minX = Math.min(minX, b.minX);
    minY = Math.min(minY, b.minY);
    maxX = Math.max(maxX, b.maxX);
    maxY = Math.max(maxY, b.maxY);
  });

  const padding = 100;
  const titleBlockHeight = 90;
  minX = Math.floor(minX - padding);
  minY = Math.floor(minY - padding);
  maxX = Math.ceil(maxX + padding);
  maxY = Math.ceil(maxY + padding + titleBlockHeight);

  const totalWidth = Math.max(480, maxX - minX);
  const totalHeight = Math.max(320, maxY - minY);

  const bgColor = escapeXml(preset?.bgColor || '#0b0c0f');
  const gridColor = escapeXml(preset?.gridColor || '#2a2e3a');
  const majorGridColor = escapeXml(preset?.majorGridColor || '#3b4152');
  const isLightBoard = preset?.isDark === false;
  const caliperStroke = isLightBoard ? '#18181b' : '#ffffff';

  const edgeColors = Array.from(
    new Set(
      edges.map(
        (e) =>
          (e.style?.stroke as string) ||
          ((e.data as Record<string, unknown> | undefined)?.colorHex as string) ||
          '#71717a'
      )
    )
  );

  const arrowDefs = edgeColors
    .map((hex, i) => {
      const markerId = `arrow-${i}`;
      return `    <marker id="${markerId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="${escapeXml(hex)}" />
    </marker>`;
    })
    .join('\n');

  const dotGap = preset?.gridGap || 24;
  const dotRadius = preset?.dotSize || 1.25;
  const gridPatternDef =
    preset?.gridType === 'dots'
      ? `    <pattern id="export-major-grid" width="${dotGap}" height="${dotGap}" patternUnits="userSpaceOnUse">
      <circle cx="${dotGap / 2}" cy="${dotGap / 2}" r="${dotRadius}" fill="${gridColor}" opacity="0.85" />
    </pattern>`
      : `    <pattern id="export-minor-grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${gridColor}" stroke-width="0.8" opacity="0.85" />
    </pattern>
    <pattern id="export-major-grid" width="120" height="120" patternUnits="userSpaceOnUse">
      <rect width="120" height="120" fill="url(#export-minor-grid)" />
      <path d="M 120 0 L 0 0 0 120" fill="none" stroke="${majorGridColor}" stroke-width="1.3" opacity="0.9" />
    </pattern>`;

  let svg = `<?xml version="1.0" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}">
  <defs>
${options.embeddedFontCss ? `    <style><![CDATA[\n${options.embeddedFontCss}\n    ]]></style>\n` : ''}${gridPatternDef}
${arrowDefs}
    <filter id="card-shadow" x="-8%" y="-8%" width="120%" height="120%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="${isLightBoard ? '0.16' : '0.45'}" />
    </filter>
  </defs>

  <!-- Surface Base -->
  <rect x="${minX}" y="${minY}" width="${totalWidth}" height="${totalHeight}" fill="${bgColor}" />
  ${preset?.styleType !== 'plain' ? `<rect x="${minX}" y="${minY}" width="${totalWidth}" height="${totalHeight}" fill="url(#export-major-grid)" />` : ''}

  <!-- Outer Architectural Border & Registration Ticks -->
  <rect x="${minX + 24}" y="${minY + 24}" width="${totalWidth - 48}" height="${totalHeight - 48}" fill="none" stroke="${majorGridColor}" stroke-width="1.5" stroke-dasharray="12, 6" opacity="0.6" />

  <!-- Corner Calipers -->
  <path d="M ${minX + 16} ${minY + 36} L ${minX + 36} ${minY + 36} M ${minX + 36} ${minY + 16} L ${minX + 36} ${minY + 36}" stroke="${caliperStroke}" stroke-width="1.5" opacity="0.5" />
  <path d="M ${maxX - 16} ${minY + 36} L ${maxX - 36} ${minY + 36} M ${maxX - 36} ${minY + 16} L ${maxX - 36} ${minY + 36}" stroke="${caliperStroke}" stroke-width="1.5" opacity="0.5" />
  <path d="M ${minX + 16} ${maxY - 36} L ${minX + 36} ${maxY - 36} M ${minX + 36} ${maxY - 16} L ${minX + 36} ${maxY - 36}" stroke="${caliperStroke}" stroke-width="1.5" opacity="0.5" />
  <path d="M ${maxX - 16} ${maxY - 36} L ${maxX - 36} ${maxY - 36} M ${maxX - 36} ${maxY - 16} L ${maxX - 36} ${maxY - 36}" stroke="${caliperStroke}" stroke-width="1.5" opacity="0.5" />
`;

  // Groups / Zones first
  nodes
    .filter((n) => n.type === 'group')
    .forEach((group) => {
      const gx = group.position.x;
      const gy = group.position.y;
      const { w: gw, h: gh } = getNodeDims(group);
      const data = (group.data || {}) as Record<string, unknown>;
      const label = escapeXml((data.label as string) || 'ZONE');
      const color = (data.color as CardColor) || 'slate';
      const accentHex = ARCHIVE_THEMES[color]?.accentHex || '#52525b';
      const pillW = Math.min(gw - 24, Math.max(88, label.length * 7 + 28));

      svg += `
    <!-- Zone Frame: ${sanitizeXmlComment(label)} -->
    <g>
      <rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" rx="8" fill="${accentHex}" fill-opacity="0.08" stroke="${accentHex}" stroke-opacity="0.7" stroke-width="1.5" stroke-dasharray="6, 4" />
      <rect x="${gx + 12}" y="${gy + 10}" width="${pillW}" height="22" rx="4" fill="#18181b" stroke="${accentHex}" stroke-opacity="0.5" stroke-width="1" />
      <text x="${gx + 22}" y="${gy + 25}" font-family="JetBrains Mono, monospace" font-size="10" font-weight="bold" fill="#e4e4e7" letter-spacing="0.08em">${label}</text>
    </g>
`;
    });

  // Edges
  edges.forEach((edge) => {
    const sourceNode = nodes.find((n) => n.id === edge.source);
    const targetNode = nodes.find((n) => n.id === edge.target);
    if (!sourceNode || !targetNode) return;

    const { sx, sy, tx, ty, axis } = getAnchorPoints(sourceNode, targetNode);
    const edgeData = (edge.data || {}) as Record<string, unknown>;
    const edgeColor =
      (edge.style?.stroke as string) || (edgeData.colorHex as string) || '#71717a';
    const colorIndex = Math.max(0, edgeColors.indexOf(edgeColor));
    const routing = (edgeData.routing as string) || 'bezier';
    const patternType = (edgeData.patternType as string) || 'solid';
    const dashAttr =
      patternType === 'dashed'
        ? '6 4'
        : patternType === 'dotted'
        ? '2 3'
        : (edge.style?.strokeDasharray as string) || '';

    const midX = Math.round((sx + tx) / 2);
    const midY = Math.round((sy + ty) / 2);

    let pathD = '';
    if (routing === 'straight') {
      pathD = `M ${sx} ${sy} L ${tx} ${ty}`;
    } else if (routing === 'smoothstep') {
      pathD =
        axis === 'h'
          ? `M ${sx} ${sy} L ${midX} ${sy} L ${midX} ${ty} L ${tx} ${ty}`
          : `M ${sx} ${sy} L ${sx} ${midY} L ${tx} ${midY} L ${tx} ${ty}`;
    } else {
      const dx = (tx - sx) * 0.5;
      const dy = (ty - sy) * 0.5;
      pathD =
        axis === 'h'
          ? `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`
          : `M ${sx} ${sy} C ${sx} ${sy + dy}, ${tx} ${ty - dy}, ${tx} ${ty}`;
    }

    const edgeLabel = String(edgeData.label || edge.label || '').trim();
    const labelW = Math.max(44, edgeLabel.length * 7 + 16);

    svg += `
    <path d="${pathD}" fill="none" stroke="${escapeXml(edgeColor)}" stroke-width="1.6" ${dashAttr ? `stroke-dasharray="${escapeXml(dashAttr)}"` : ''} marker-end="url(#arrow-${colorIndex})" opacity="0.88" />
    ${
      edgeLabel
        ? `<g>
      <rect x="${midX - labelW / 2}" y="${midY - 11}" width="${labelW}" height="22" rx="11" fill="#141418" stroke="${escapeXml(edgeColor)}" stroke-width="1" />
      <text x="${midX}" y="${midY + 4}" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600" fill="#f4f4f5" text-anchor="middle">${escapeXml(edgeLabel)}</text>
    </g>`
        : ''
    }
`;
  });

  if (options.strokesBehindCards) {
    svg += renderStrokesSvg(strokes);
  }

  // Cards
  nodes
    .filter((n) => n.type !== 'group' && n.type !== 'handwriting')
    .forEach((node) => {
      const nx = node.position.x;
      const ny = node.position.y;
      const { w: nw, h: measuredH } = getNodeDims(node);
      const cardData = (node.data || {}) as Record<string, unknown>;
      const titleRaw = (cardData.title as string) || 'Untitled';
      const title = escapeXml(truncateToWidth(titleRaw, nw - 110, 7));
      const color = (cardData.color as CardColor) || 'slate';
      const accentHex = ARCHIVE_THEMES[color]?.accentHex || '#71717a';

      const bgColorCard =
        node.type === 'creative' && typeof cardData.bgColor === 'string'
          ? (cardData.bgColor as string)
          : isLightBoard
          ? '#faf9f5'
          : '#121215';
      const isLightCard =
        isLightBoard ||
        (node.type === 'creative' &&
          cardData.bgType === 'solid' &&
          (bgColorCard === '#f4f1ea' || bgColorCard === '#ffffff'));
      const cardTextPrimary = isLightCard ? '#18181b' : '#f4f4f5';
      const cardTextMuted = isLightCard ? '#52525b' : '#d4d4d8';
      const cardDivider = isLightCard ? '#d4d4d8' : '#27272a';
      const cardStroke =
        node.type === 'creative' && typeof cardData.accentColor === 'string'
          ? (cardData.accentColor as string)
          : cardDivider;

      const maxLineW = nw - 36;
      let cardContentHeight = measuredH;
      let cardContentSvg = '';

      if (node.type === 'note') {
        const content = String(cardData.content || '');
        const lines = content.split('\n').slice(0, 7);
        cardContentHeight = Math.max(measuredH, 76 + Math.max(lines.length * 16, 40));
        cardContentSvg = lines
          .map((line, idx) => {
            const cleanLine = escapeXml(truncateToWidth(line, maxLineW));
            return `
        <text x="${nx + 16}" y="${ny + 62 + idx * 16}" font-family="Inter, sans-serif" font-size="11" fill="${cardTextMuted}">${cleanLine || ' '}</text>
      `;
          })
          .join('');
      } else if (node.type === 'checklist') {
        const items = (cardData.items as { text: string; done: boolean }[]) || [];
        const displayed = items.slice(0, 7);
        cardContentHeight = Math.max(measuredH, 76 + Math.max(displayed.length * 20, 40));
        cardContentSvg = displayed
          .map((item, idx) => {
            const isDone = item.done;
            const checkMark = isDone ? '✓' : ' ';
            const textFill = isDone ? '#71717a' : cardTextMuted;
            const boxFill = isDone ? accentHex : 'none';
            const textDecor = isDone ? 'text-decoration="line-through"' : '';
            return `
        <g>
          <rect x="${nx + 16}" y="${ny + 54 + idx * 20}" width="12" height="12" rx="2" fill="${boxFill}" stroke="#52525b" stroke-width="1" />
          <text x="${nx + 18}" y="${ny + 63 + idx * 20}" font-family="Inter, sans-serif" font-size="9" font-weight="bold" fill="#ffffff">${checkMark}</text>
          <text x="${nx + 36}" y="${ny + 64 + idx * 20}" font-family="Inter, sans-serif" font-size="11" fill="${textFill}" ${textDecor}>${escapeXml(truncateToWidth(item.text || '', maxLineW - 22))}</text>
        </g>
        `;
          })
          .join('');
      } else if (node.type === 'link') {
        cardContentHeight = Math.max(measuredH, 108);
        const url = escapeXml(truncateToWidth(String(cardData.url || ''), maxLineW, 6.2));
        const desc = escapeXml(truncateToWidth(String(cardData.description || ''), maxLineW));
        cardContentSvg = `
        <text x="${nx + 16}" y="${ny + 62}" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#3b82f6">${url}</text>
        ${desc ? `<text x="${nx + 16}" y="${ny + 82}" font-family="Inter, sans-serif" font-size="11" fill="${cardTextMuted}">${desc}</text>` : ''}
      `;
      } else if (node.type === 'image') {
        cardContentHeight = Math.max(measuredH, 160);
        const boxH = Math.max(64, cardContentHeight - 72);
        const rawImgData = typeof cardData.imageData === 'string' ? cardData.imageData.trim() : '';
        const imgData = /^(?:data:image\/[a-z0-9.+-]+[,;]|https?:\/\/)/i.test(rawImgData)
          ? rawImgData
          : '';
        cardContentSvg = imgData
          ? `<image href="${escapeXml(imgData)}" x="${nx + 16}" y="${ny + 52}" width="${nw - 32}" height="${boxH}" preserveAspectRatio="xMidYMid slice" />`
          : `<rect x="${nx + 16}" y="${ny + 52}" width="${nw - 32}" height="${boxH}" rx="4" fill="#09090b" stroke="#27272a" stroke-width="1" />
             <text x="${nx + nw / 2}" y="${ny + 52 + boxH / 2 + 4}" font-family="JetBrains Mono, monospace" font-size="10" fill="#71717a" text-anchor="middle">IMAGE FRAME (${Math.round(nw)}×${Math.round(cardContentHeight)})</text>`;
      } else if (node.type === 'creative') {
        const subtitle = String(cardData.subtitle || '');
        const content = String(cardData.content || '');
        const layout = String(cardData.layout || 'standard');
        const accentCard = String(cardData.accentColor || '#3b82f6');
        const lines = content.split('\n').slice(0, 5);
        cardContentHeight = Math.max(measuredH, 110 + lines.length * 16);
        if (layout === 'metric') {
          const val = escapeXml(String(cardData.metricValue || '99.4%'));
          const lbl = escapeXml(String(cardData.metricLabel || 'Metric'));
          cardContentSvg = `
          <text x="${nx + 16}" y="${ny + 84}" font-family="Inter, sans-serif" font-size="26" font-weight="700" fill="${escapeXml(accentCard)}">${val}</text>
          <text x="${nx + 16}" y="${ny + 104}" font-family="JetBrains Mono, monospace" font-size="10" fill="${cardTextMuted}">${lbl}</text>
        `;
        } else {
          cardContentSvg = `
          ${subtitle ? `<text x="${nx + 16}" y="${ny + 60}" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="${escapeXml(accentCard)}">${escapeXml(truncateToWidth(subtitle, maxLineW))}</text>` : ''}
          ${lines
            .map((line, idx) => {
              const yOff = subtitle ? ny + 80 + idx * 16 : ny + 62 + idx * 16;
              return `<text x="${nx + 16}" y="${yOff}" font-family="Inter, sans-serif" font-size="11" fill="${cardTextMuted}">${escapeXml(truncateToWidth(line, maxLineW)) || ' '}</text>`;
            })
            .join('')}
        `;
        }
      }

      const typeLabel =
        node.type === 'creative'
          ? 'SPECIMEN'
          : node.type === 'checklist'
          ? 'TASKS'
          : (node.type || 'CARD').toUpperCase();

      svg += `
    <!-- Card Node: ${sanitizeXmlComment(titleRaw)} (${sanitizeXmlComment(node.type)}) -->
    <g filter="url(#card-shadow)">
      <rect x="${nx}" y="${ny}" width="${nw}" height="${cardContentHeight}" rx="8" fill="${escapeXml(bgColorCard)}" stroke="${escapeXml(cardStroke)}" stroke-width="1" />
      <rect x="${nx}" y="${ny}" width="${nw}" height="3" fill="${node.type === 'creative' && typeof cardData.accentColor === 'string' ? escapeXml(cardData.accentColor) : accentHex}" rx="1" />
      <line x1="${nx}" y1="${ny + 40}" x2="${nx + nw}" y2="${ny + 40}" stroke="${cardDivider}" stroke-width="1" />
      <text x="${nx + 16}" y="${ny + 25}" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="${cardTextPrimary}">${title}</text>
      <rect x="${nx + nw - 76}" y="${ny + 14}" width="62" height="16" rx="3" fill="${isLightCard ? '#e4e4e7' : '#18181b'}" stroke="${cardDivider}" stroke-width="0.8" />
      <text x="${nx + nw - 45}" y="${ny + 25}" font-family="JetBrains Mono, monospace" font-size="8" font-weight="bold" fill="${isLightCard ? '#3f3f46' : '#a1a1aa'}" text-anchor="middle">${typeLabel}</text>
      ${cardContentSvg}
    </g>
`;
    });

  // Handwritten Text Objects
  nodes
    .filter((n) => n.type === 'handwriting')
    .forEach((node) => {
      const nx = node.position.x;
      const ny = node.position.y;
      const { w: nw, h: nh } = getNodeDims(node);
      const data = (node.data || {}) as Record<string, unknown>;
      const text = String(data.text || '');
      if (!text.trim()) return;

      const fontStyleId = (data.fontStyle as HandwritingFontStyle) || 'casual';
      const fontDef = HANDWRITING_FONTS[fontStyleId] || HANDWRITING_FONTS.casual;
      const fontSize = Math.round((Number(data.fontSize) || 28) * fontDef.scaleFactor);
      const lineHeight = Number(data.lineHeight) || 1.35;
      const color = String(data.color || '#f4f4f5');
      const opacity = typeof data.opacity === 'number' ? data.opacity : 0.96;
      const rotation = typeof data.rotation === 'number' ? data.rotation : 0;
      const textAlign = (data.textAlign as string) || 'left';
      const letterSpacing = Number(data.letterSpacing) || 0;

      const cx = nx + nw / 2;
      const cy = ny + nh / 2;
      const anchor = textAlign === 'center' ? 'middle' : textAlign === 'right' ? 'end' : 'start';
      const textX = textAlign === 'center' ? cx : textAlign === 'right' ? nx + nw - 12 : nx + 12;
      const lineStep = fontSize * lineHeight;
      const lines = text.split('\n');

      svg += `
    <g${rotation !== 0 ? ` transform="rotate(${rotation} ${cx} ${cy})"` : ''} opacity="${opacity}">
      ${lines
        .map(
          (line, idx) =>
            `<text x="${textX}" y="${ny + 12 + fontSize * 0.85 + idx * lineStep}" font-family="${escapeXml(fontDef.fontFamily)}" font-size="${fontSize}" font-weight="${fontDef.fontWeight}" fill="${escapeXml(color)}" text-anchor="${anchor}" letter-spacing="${letterSpacing}px">${escapeXml(line || ' ')}</text>`
        )
        .join('\n      ')}
    </g>
`;
    });

  if (!options.strokesBehindCards) {
    svg += renderStrokesSvg(strokes);
  }

  // Architectural Title Block at bottom right
  const tbX = maxX - 380;
  const tbY = maxY - titleBlockHeight - 10;
  const today = new Date().toISOString().split('T')[0];
  const wmPathsSvg = ATELIER_WORDMARK_PATHS.map(
    (d) => `<path d="${d}" fill="#F4F1EA" fill-rule="evenodd" />`
  ).join('');
  const wallPathsSvg = ATELIER_WALL_PATHS.map(
    (d) => `<path d="${d}" fill="#3B82F6" fill-rule="evenodd" />`
  ).join('');

  svg += `
  <!-- Architectural Studio Title Block -->
  <g>
    <rect x="${tbX}" y="${tbY}" width="340" height="74" rx="4" fill="#0B0C0F" stroke="${majorGridColor}" stroke-width="1.5" />
    <rect x="${tbX}" y="${tbY}" width="340" height="2.5" fill="#3B82F6" opacity="0.85" />
    <g transform="translate(${tbX + 14}, ${tbY + 10}) scale(0.145)">
      <path d="${ATELIER_MARK_DARK.frame}" fill="#F4F1EA" />
      <path d="${ATELIER_MARK_DARK.beam}" fill="#3B82F6" />
    </g>
    <g transform="translate(${tbX + 36}, ${tbY + 13}) scale(0.185)">
      ${wmPathsSvg}
    </g>
    <rect x="${tbX + 104}" y="${tbY + 13.5}" width="1" height="10.5" fill="#F4F1EA" fill-opacity="0.24" />
    <g transform="translate(${tbX + 111}, ${tbY + 15.5}) scale(0.27)">
      ${wallPathsSvg}
    </g>
    <text x="${tbX + 16}" y="${tbY + 39}" font-family="Inter, sans-serif" font-size="11" font-weight="500" fill="#a1a1aa">${escapeXml(boardName)}</text>
    <line x1="${tbX + 16}" y1="${tbY + 47}" x2="${tbX + 324}" y2="${tbY + 47}" stroke="#27272a" stroke-width="1" />
    <text x="${tbX + 16}" y="${tbY + 61}" font-family="JetBrains Mono, monospace" font-size="9" fill="#71717a">DATE: ${today} · SCALE: 1:1 METRIC · NODES: ${nodes.length}</text>
  </g>
</svg>`;

  return { svg, width: totalWidth, height: totalHeight };
}

export async function exportCanvasToSvg(
  nodes: CustomNode[],
  edges: CustomEdge[],
  boardName: string,
  preset: BackgroundPreset | null,
  strokes: DrawingStroke[] = [],
  strokesBehindCards = false
): Promise<NativeSaveResult | null> {
  if (nodes.length === 0 && strokes.length === 0) return null;
  const embeddedFontCss = await getEmbeddedFontCss();
  const doc = buildBoardSvgDocument(nodes, edges, boardName, preset, strokes, {
    strokesBehindCards,
    embeddedFontCss,
  });
  if (!doc) return null;

  const cleanName =
    boardName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'studio-board';

  return saveExportFile({
    filename: `${cleanName}-blueprint.svg`,
    mimeType: 'image/svg+xml;charset=utf-8',
    textContent: doc.svg,
    dialogTitle: 'Export Studio Blueprint (SVG)',
    filters: [{ name: 'SVG Blueprint', extensions: ['svg'] }],
  });
}

export async function exportCanvasToPng(
  nodes: CustomNode[],
  edges: CustomEdge[],
  boardName: string,
  preset: BackgroundPreset | null,
  strokes: DrawingStroke[] = [],
  strokesBehindCards = false
): Promise<NativeSaveResult | null> {
  if (nodes.length === 0 && strokes.length === 0) return null;
  const embeddedFontCss = await getEmbeddedFontCss();
  const doc = buildBoardSvgDocument(nodes, edges, boardName, preset, strokes, {
    strokesBehindCards,
    embeddedFontCss,
  });
  if (!doc) return null;

  const maxDim = 4096;
  const scale = Math.max(0.5, Math.min(2, maxDim / doc.width, maxDim / doc.height));
  const targetW = Math.round(doc.width * scale);
  const targetH = Math.round(doc.height * scale);

  const svgBlob = new Blob([doc.svg], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to rasterize board SVG'));
      img.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, doc.width, doc.height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    );
    if (!pngBlob) return null;

    const cleanName =
      boardName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'studio-board';

    return saveExportFile({
      filename: `${cleanName}-board.png`,
      mimeType: 'image/png',
      blob: pngBlob,
      dialogTitle: 'Export High-DPI Board Image (PNG)',
      filters: [{ name: 'PNG Image', extensions: ['png'] }],
    });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
