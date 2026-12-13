import React, { createContext, useContext } from 'react';
import { buildAdaptiveTheme, type AdaptiveThemePalette } from '../utils/adaptiveTheme';

const DEFAULT_ADAPTIVE_THEME = buildAdaptiveTheme({
  bgColor: '#0b0c0f',
  isDarkHint: true,
  accentHint: '#3b82f6',
});

const AdaptiveThemeContext = createContext<AdaptiveThemePalette>(DEFAULT_ADAPTIVE_THEME);

export const AdaptiveThemeProvider: React.FC<{
  palette: AdaptiveThemePalette;
  children: React.ReactNode;
}> = ({ palette, children }) => (
  <AdaptiveThemeContext.Provider value={palette}>{children}</AdaptiveThemeContext.Provider>
);

export function useAdaptiveTheme(): AdaptiveThemePalette {
  return useContext(AdaptiveThemeContext);
}
