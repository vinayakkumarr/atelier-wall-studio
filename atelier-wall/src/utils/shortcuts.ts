/**
 * Returns OS-aware shortcut modifier glyphs (`⌘` on Apple platforms, `Ctrl` elsewhere).
 */
export const IS_MAC =
  typeof navigator !== 'undefined' &&
  /Mac|iPod|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

export const MOD_KEY = IS_MAC ? '⌘' : 'Ctrl';

export function formatShortcut(key: string): string {
  return IS_MAC ? `⌘${key}` : `Ctrl + ${key}`;
}

export function formatShiftShortcut(key: string): string {
  return IS_MAC ? `⌘⇧${key}` : `Ctrl + Shift + ${key}`;
}
