import React from 'react';

export interface AtelierLogoProps {
  variant?: 'primary' | 'stacked' | 'mark' | 'wordmark';
  theme?: 'dark' | 'light' | 'monochrome-black' | 'monochrome-white';
  size?: number;
  className?: string;
}

const MARK_LIGHT = {
  frame: 'M14.00 106.00 L52.00 14.00 H106.00 V106.00 H85.50 V32.20 H65.58 L35.10 106.00 Z',
  beam: 'M65.58 60.50 H85.50 V78.00 H58.35 Z',
};

const MARK_DARK = {
  frame: 'M14.26 105.81 L52.00 14.20 H105.74 V105.81 H85.89 V31.91 H65.09 L34.65 105.81 Z',
  beam: 'M65.53 60.73 H85.89 V77.77 H58.51 Z',
};

const WORDMARK_PATHS = [
  'M0.00 64 L21.00 0 H33.00 L54.00 64 H44.74 L39.36 47.6 H14.64 L9.26 64 Z M17.14 40 H36.86 L27.84 12.5 H26.16 Z',
  'M57.80 0 H103.80 V8.20 H85.40 V64 H76.20 V8.20 H57.80 Z',
  'M112.30 0 H152.30 V8.20 H121.50 V27.6 H146.80 V35.20 H121.50 V55.80 H152.30 V64 H112.30 Z',
  'M164.80 0 H174.00 V55.80 H202.30 V64 H164.80 Z',
  'M212.80 0 H222.00 V64 H212.80 Z',
  'M235.50 0 H275.50 V8.20 H244.70 V27.6 H270.00 V35.20 H244.70 V55.80 H275.50 V64 H235.50 Z',
  'M288.50 0 H313.00 C325.00 0 332.50 7.2 332.50 18.25 C332.50 27.9 326.10 34.8 316.50 36.1 L334.30 64 H323.50 L306.10 36.6 H297.70 V64 H288.50 Z M297.70 8.20 V28.4 H312.30 C319.10 28.4 323.10 24.4 323.10 18.25 C323.10 12.1 319.10 8.20 312.30 8.20 Z',
];

const WALL_PATHS = [
  'M0.00 0 H4.30 L8.80 19.2 L12.80 5.2 H16.20 L20.20 19.2 L24.70 0 H29.00 L22.40 26 H18.40 L14.50 12.2 L10.60 26 H6.60 Z',
  'M32.60 26 L41.10 0 H46.10 L54.60 26 H50.39 L48.30 19.6 H38.90 L36.81 26 Z M40.08 16 H47.12 L43.36 4.5 H43.84 Z',
  'M60.40 0 H64.60 V22.20 H77.40 V26 H60.40 Z',
  'M84.20 0 H88.40 V22.20 H101.20 V26 H84.20 Z',
];

export const AtelierLogo: React.FC<AtelierLogoProps> = ({
  variant = 'primary',
  theme = 'dark',
  size = 240,
  className = '',
}) => {
  const isDark = theme === 'dark' || theme === 'monochrome-white';
  const geom = isDark ? MARK_DARK : MARK_LIGHT;
  const ink =
    theme === 'dark'
      ? '#F4F1EA'
      : theme === 'monochrome-white'
        ? '#FFFFFF'
        : '#0B0C0F';
  const accent =
    theme === 'dark'
      ? '#3B82F6'
      : theme === 'light'
        ? '#2563EB'
        : ink;

  if (variant === 'mark') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        aria-label="Atelier · Wall Mark"
        className={className}
      >
        <path d={geom.frame} fill={ink} />
        <path d={geom.beam} fill={accent} />
      </svg>
    );
  }

  if (variant === 'wordmark') {
    const height = Math.round(size * (80 / 351));
    return (
      <svg
        width={size}
        height={height}
        viewBox="0 0 351 80"
        fill="none"
        aria-label="ATELIER"
        className={className}
      >
        <g transform="translate(8, 8)">
          {WORDMARK_PATHS.map((d, i) => (
            <path key={i} d={d} fill={ink} fillRule="evenodd" />
          ))}
        </g>
      </svg>
    );
  }

  if (variant === 'stacked') {
    const height = Math.round(size * (260 / 440));
    return (
      <svg
        width={size}
        height={height}
        viewBox="0 0 440 260"
        fill="none"
        aria-label="Atelier · Wall"
        className={className}
      >
        <g transform="translate(166, 22) scale(0.9)">
          <path d={geom.frame} fill={ink} />
          <path d={geom.beam} fill={accent} />
        </g>
        <g transform="translate(76.25, 148) scale(0.86)">
          {WORDMARK_PATHS.map((d, i) => (
            <path key={i} d={d} fill={ink} fillRule="evenodd" />
          ))}
        </g>
        <rect x="192" y="216" width="56" height="1.5" fill={ink} fillOpacity={0.24} />
        <g transform="translate(183.57, 228) scale(0.72)">
          {WALL_PATHS.map((d, i) => (
            <path key={i} d={d} fill={accent} fillRule="evenodd" />
          ))}
        </g>
      </svg>
    );
  }

  const height = Math.round(size * (120 / 660));
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 660 120"
      fill="none"
      aria-label="Atelier · Wall"
      className={className}
    >
      <g transform="translate(10, 12) scale(0.8)">
        <path d={geom.frame} fill={ink} />
        <path d={geom.beam} fill={accent} />
      </g>
      <g transform="translate(136, 28)">
        {WORDMARK_PATHS.map((d, i) => (
          <path key={i} d={d} fill={ink} fillRule="evenodd" />
        ))}
      </g>
      <rect x="498" y="34" width="2" height="52" fill={ink} fillOpacity={0.22} />
      <g transform="translate(524, 47)">
        {WALL_PATHS.map((d, i) => (
          <path key={i} d={d} fill={accent} fillRule="evenodd" />
        ))}
      </g>
    </svg>
  );
};
