import React from 'react';
import {
  ATELIER_MARK_DARK,
  ATELIER_MARK_LIGHT,
  ATELIER_WALL_PATHS,
  ATELIER_WALL_VIEWBOX,
  ATELIER_WORDMARK_PATHS,
  ATELIER_WORDMARK_VIEWBOX,
} from '../../constants/brandGeometry';

interface AtelierMarkProps {
  size?: number;
  isDarkSurface?: boolean;
  monochrome?: boolean;
  className?: string;
  accentColor?: string;
}

/**
 * Atelier · Wall primary architectural emblem ("The Drafting A Monolith").
 * Automatically selects optically compensated Light or Dark paths.
 */
export const AtelierMark: React.FC<AtelierMarkProps> = ({
  size = 20,
  isDarkSurface = true,
  monochrome = false,
  className = '',
  accentColor,
}) => {
  const geom = isDarkSurface ? ATELIER_MARK_DARK : ATELIER_MARK_LIGHT;
  const beamFill = monochrome
    ? 'currentColor'
    : accentColor || (isDarkSurface ? '#3B82F6' : '#2563EB');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d={geom.frame} fill="currentColor" />
      <path d={geom.beam} fill={beamFill} />
    </svg>
  );
};

interface AtelierWordmarkProps {
  height?: number;
  className?: string;
}

/**
 * Custom optically kerned vector wordmark for ATELIER.
 */
export const AtelierWordmark: React.FC<AtelierWordmarkProps> = ({
  height = 11,
  className = '',
}) => (
  <svg
    height={height}
    viewBox={ATELIER_WORDMARK_VIEWBOX}
    fill="none"
    aria-label="ATELIER"
    className={className}
    style={{ width: 'auto' }}
  >
    {ATELIER_WORDMARK_PATHS.map((d, idx) => (
      <path key={idx} d={d} fill="currentColor" fillRule="evenodd" />
    ))}
  </svg>
);

/**
 * Custom architectural vector descriptor for WALL.
 */
export const AtelierWallDescriptor: React.FC<AtelierWordmarkProps> = ({
  height = 7.5,
  className = '',
}) => (
  <svg
    height={height}
    viewBox={ATELIER_WALL_VIEWBOX}
    fill="none"
    aria-label="WALL"
    className={className}
    style={{ width: 'auto' }}
  >
    {ATELIER_WALL_PATHS.map((d, idx) => (
      <path key={idx} d={d} fill="currentColor" fillRule="evenodd" />
    ))}
  </svg>
);
