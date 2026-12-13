import React from 'react';

interface CardRegistrationCornersProps {
  selected?: boolean;
}

/**
 * Precision Architectural Registration Calipers / Crop Marks
 * Rendered at the 4 card outer corners in crisp 1px hairline SVG.
 * Inspired by Swiss typography, cutting mats, and drafting blueprints.
 */
export const CardRegistrationCorners: React.FC<CardRegistrationCornersProps> = ({ selected }) => {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-2.5 transition-opacity duration-150 z-20 ${
        selected ? 'opacity-85' : 'opacity-0 group-hover:opacity-40'
      }`}
    >
      {/* Top Left Hairline Crosshair */}
      <svg
        className="absolute top-0 left-0 w-3 h-3 text-[var(--ui-text-muted)] stroke-current"
        viewBox="0 0 12 12"
        fill="none"
      >
        <path d="M6 1V11M1 6H11" strokeWidth="1" strokeLinecap="square" />
      </svg>

      {/* Top Right Hairline Crosshair */}
      <svg
        className="absolute top-0 right-0 w-3 h-3 text-[var(--ui-text-muted)] stroke-current"
        viewBox="0 0 12 12"
        fill="none"
      >
        <path d="M6 1V11M1 6H11" strokeWidth="1" strokeLinecap="square" />
      </svg>

      {/* Bottom Left Hairline Crosshair */}
      <svg
        className="absolute bottom-0 left-0 w-3 h-3 text-[var(--ui-text-muted)] stroke-current"
        viewBox="0 0 12 12"
        fill="none"
      >
        <path d="M6 1V11M1 6H11" strokeWidth="1" strokeLinecap="square" />
      </svg>

      {/* Bottom Right Hairline Crosshair */}
      <svg
        className="absolute bottom-0 right-0 w-3 h-3 text-[var(--ui-text-muted)] stroke-current"
        viewBox="0 0 12 12"
        fill="none"
      >
        <path d="M6 1V11M1 6H11" strokeWidth="1" strokeLinecap="square" />
      </svg>
    </div>
  );
};
