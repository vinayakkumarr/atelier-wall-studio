import React from 'react';

interface StudioMarkProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  strokeWidth?: number;
}

/** Beveled specimen plate icon containing a central diamond. */
export const SpecimenMark: React.FC<StudioMarkProps> = ({
  size = 14,
  className = '',
  style,
  strokeWidth = 1.75,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    style={style}
  >
    <path d="M5.5 3.5h9.5l5.5 5.5v10a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19V5A1.5 1.5 0 0 1 5.5 3.5Z" />
    <path d="M15 3.5V9h5.5" strokeOpacity={0.75} />
    <path
      d="M11.5 10.25 14.75 13.5 11.5 16.75 8.25 13.5 11.5 10.25Z"
      fill="currentColor"
      fillOpacity={0.22}
    />
  </svg>
);

/** Orthogonal 90-degree drafting L-square icon matching the canvas rulers. */
export const RulersMark: React.FC<StudioMarkProps> = ({
  size = 13,
  className = '',
  style,
  strokeWidth = 1.75,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    style={style}
  >
    <path
      d="M4 4h16v4.5H8.5V20H4V4Z"
      fill="currentColor"
      fillOpacity={0.14}
    />
    <path d="M11 4v2.1" />
    <path d="M14.5 4v1.5" />
    <path d="M18 4v2.1" />
    <path d="M4 11h2.1" />
    <path d="M4 14.5h1.5" />
    <path d="M4 18h2.1" />
  </svg>
);

/** Overlapping glass panes icon for Appearance Studio. */
export const GlassMark: React.FC<StudioMarkProps> = ({
  size = 13,
  className = '',
  style,
  strokeWidth = 1.75,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    style={style}
  >
    <rect x="3.5" y="7.5" width="12.5" height="12.5" rx="3" />
    <rect
      x="8"
      y="4"
      width="12.5"
      height="12.5"
      rx="3"
      fill="currentColor"
      fillOpacity={0.14}
    />
    <path d="M11 7.5h4.5" strokeOpacity={0.7} />
  </svg>
);
