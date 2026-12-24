'use client';

import React from 'react';

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'badge' | 'mark' | 'mono';
  className?: string;
}

/**
 * Qawam (قِوام) Pure Abstract Symbol.
 *
 * Zero Latin or Arabic letterforms — symmetrical across LTR and RTL:
 * - Precision Cobalt cantilever spine & seat ribbon (100° ergonomic lumbar bend)
 * - Workspace datum bar floating at exact ergonomic differential height
 * - Signal Vermilion calibration origin node (Swiss metrology focal point)
 */
export function BrandLogo({
  size = 'md',
  variant = 'badge',
  className = '',
}: BrandLogoProps) {
  const px = size === 'sm' ? 32 : size === 'lg' ? 48 : size === 'xl' ? 56 : 40;

  if (variant === 'mark') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <circle cx="10.8" cy="9.5" r="3.8" fill="var(--brand-signal-graphic)" />
        <path
          d="M10.8 18.2 C10.8 24.5, 13.2 29.6, 19.2 29.6 L31.8 29.6 Q35.8 29.6, 35.8 33.6 L35.8 39.8"
          stroke="var(--brand-primary)"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21.8 19.2 L38.7 19.2"
          stroke="var(--ink-primary)"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === 'mono') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <circle cx="10.8" cy="9.5" r="3.8" fill="currentColor" />
        <path
          d="M10.8 18.2 C10.8 24.5, 13.2 29.6, 19.2 29.6 L31.8 29.6 Q35.8 29.6, 35.8 33.6 L35.8 39.8"
          stroke="currentColor"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21.8 19.2 L38.7 19.2"
          stroke="currentColor"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Default 'badge': signature Precision Cobalt squircle app mark matching favicon
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="12" fill="var(--brand-badge-bg)" />
      <circle cx="12.2" cy="11.4" r="3.4" fill="var(--brand-badge-dot)" />
      <path
        d="M12.2 19.2 C12.2 24.8, 14.4 29.3, 19.8 29.3 L30.8 29.3 Q34.4 29.3, 34.4 32.9 L34.4 38.2"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22.2 20.1 L37.0 20.1"
        stroke="#B9C6FF"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
