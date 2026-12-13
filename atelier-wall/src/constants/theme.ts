import type { CardColor } from '../types';

export interface CardThemeTokens {
  accentHex: string;
  accentBar: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
}

export const ARCHIVE_THEMES: Record<CardColor, CardThemeTokens> = {
  slate: {
    accentHex: '#63636e',
    accentBar: 'bg-zinc-500/45',
    dotColor: 'bg-zinc-400/75',
    badgeBg: 'bg-zinc-800/70',
    badgeText: 'text-zinc-300',
  },
  blue: {
    accentHex: '#4b74a8',
    accentBar: 'bg-blue-500/50',
    dotColor: 'bg-blue-400/80',
    badgeBg: 'bg-blue-950/50',
    badgeText: 'text-blue-300',
  },
  emerald: {
    accentHex: '#43856d',
    accentBar: 'bg-emerald-500/50',
    dotColor: 'bg-emerald-400/80',
    badgeBg: 'bg-emerald-950/50',
    badgeText: 'text-emerald-300',
  },
  amber: {
    accentHex: '#a87d39',
    accentBar: 'bg-amber-500/50',
    dotColor: 'bg-amber-400/80',
    badgeBg: 'bg-amber-950/50',
    badgeText: 'text-amber-300',
  },
  orange: {
    accentHex: '#d97236',
    accentBar: 'bg-orange-500/55',
    dotColor: 'bg-orange-400/85',
    badgeBg: 'bg-orange-950/50',
    badgeText: 'text-orange-300',
  },
  red: {
    accentHex: '#c94a4a',
    accentBar: 'bg-red-500/55',
    dotColor: 'bg-red-400/85',
    badgeBg: 'bg-red-950/50',
    badgeText: 'text-red-300',
  },
  pink: {
    accentHex: '#c9568e',
    accentBar: 'bg-pink-500/55',
    dotColor: 'bg-pink-400/85',
    badgeBg: 'bg-pink-950/50',
    badgeText: 'text-pink-300',
  },
  rose: {
    accentHex: '#a84e5e',
    accentBar: 'bg-rose-500/50',
    dotColor: 'bg-rose-400/80',
    badgeBg: 'bg-rose-950/50',
    badgeText: 'text-rose-300',
  },
  purple: {
    accentHex: '#7f5ca3',
    accentBar: 'bg-purple-500/50',
    dotColor: 'bg-purple-400/80',
    badgeBg: 'bg-purple-950/50',
    badgeText: 'text-purple-300',
  },
};

export const COLOR_OPTIONS: { id: CardColor; label: string; dotClass: string }[] = [
  { id: 'slate', label: 'Neutral Slate', dotClass: 'bg-zinc-400' },
  { id: 'blue', label: 'Cobalt Blue', dotClass: 'bg-blue-500' },
  { id: 'emerald', label: 'Sage Emerald', dotClass: 'bg-emerald-500' },
  { id: 'amber', label: 'Ochre Amber', dotClass: 'bg-amber-500' },
  { id: 'orange', label: 'Tangerine Orange', dotClass: 'bg-orange-500' },
  { id: 'red', label: 'Crimson Red', dotClass: 'bg-red-500' },
  { id: 'pink', label: 'Blossom Pink', dotClass: 'bg-pink-500' },
  { id: 'rose', label: 'Terracotta Rose', dotClass: 'bg-rose-500' },
  { id: 'purple', label: 'Archival Purple', dotClass: 'bg-purple-500' },
];

const CARD_COLOR_INK_HEX: Record<Exclude<CardColor, 'slate'>, string> = {
  blue: '#3b82f6',
  emerald: '#10b981',
  amber: '#f59e0b',
  orange: '#f97316',
  red: '#ef4444',
  pink: '#ec4899',
  rose: '#f43f5e',
  purple: '#8b5cf6',
};

/**
 * Resolves a CardColor palette token into a legible CSS hex ink color for handwriting nodes
 * during mixed multi-selection batch updates.
 */
export function resolveInkHexForCardColor(color: CardColor, isLightCanvas: boolean): string {
  if (color === 'slate') {
    return isLightCanvas ? '#18181b' : '#f4f4f5';
  }
  return CARD_COLOR_INK_HEX[color] || (isLightCanvas ? '#18181b' : '#f4f4f5');
}
