'use client';

import React from 'react';

/**
 * Authored orthographic CAD drafting plate illustrating ISO 5970 / EN 1729
 * side-elevation proportions (SH 430 mm, DH 710 mm, 100° lumbar backrest,
 * and UTC thigh clearance). Pure vector precision — zero decorative gradients.
 */
export function ErgonomicBlueprintArt({ caption }: { caption: string }) {
  return (
    <figure className="w-full" dir="ltr">
      <div className="relative rounded-2xl border border-white/15 bg-[#080E22] p-5 sm:p-6 overflow-hidden">
        <svg
          viewBox="0 0 460 280"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block"
          role="img"
          aria-label="Orthographic parametric side elevation of ISO 5970 school desk and chair with millimeter dimension callouts"
        >
          <defs>
            <pattern
              id="qawam-auth-grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="rgba(99, 130, 255, 0.11)"
                strokeWidth="0.75"
              />
            </pattern>
            <pattern
              id="qawam-auth-grid-major"
              width="100"
              height="100"
              patternUnits="userSpaceOnUse"
            >
              <rect width="100" height="100" fill="url(#qawam-auth-grid)" />
              <path
                d="M 100 0 L 0 0 0 100"
                fill="none"
                stroke="rgba(99, 130, 255, 0.20)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          {/* Millimeter Engineering Grid */}
          <rect
            x="1"
            y="1"
            width="458"
            height="278"
            rx="10"
            fill="url(#qawam-auth-grid-major)"
          />

          {/* Ground Baseline */}
          <line
            x1="28"
            y1="234"
            x2="432"
            y2="234"
            stroke="rgba(242, 245, 250, 0.34)"
            strokeWidth="1.25"
          />

          {/* === DESK SIDE ELEVATION === */}
          {/* Cantilevered steel frame legs */}
          <path
            d="M 250 92 L 250 234 M 368 92 L 368 234 M 250 228 L 376 228"
            stroke="#8CA3FF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Desktop & under-desk apron clearance profile */}
          <rect
            x="238"
            y="84"
            width="148"
            height="10"
            rx="3"
            fill="#1B3BF5"
            stroke="#9BB0FF"
            strokeWidth="1.5"
          />
          <rect
            x="254"
            y="94"
            width="110"
            height="14"
            rx="2"
            fill="rgba(99, 130, 255, 0.18)"
            stroke="rgba(155, 176, 255, 0.55)"
            strokeWidth="1"
          />

          {/* === CHAIR SIDE ELEVATION === */}
          {/* Tubular frame & sled glides */}
          <path
            d="M 116 158 L 116 234 M 200 158 L 200 234 M 110 234 L 208 234"
            stroke="#8CA3FF"
            strokeWidth="3.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Contoured seat pan (-2 deg tilt) */}
          <path
            d="M 110 156 L 208 152"
            stroke="#F2F5FA"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* Backrest spine at 100 deg lumbar angle */}
          <path
            d="M 114 155 L 99 74"
            stroke="#F2F5FA"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          {/* Lumbar curvature highlight */}
          <path
            d="M 112 134 C 117 124, 116 112, 107 102"
            stroke="#FF6B42"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* === 100° LUMBAR ANGLE ARC (Signal Vermilion) === */}
          <line
            x1="114"
            y1="155"
            x2="114"
            y2="98"
            stroke="rgba(255, 107, 66, 0.45)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path
            d="M 114 118 A 37 37 0 0 0 107 118.7"
            stroke="#FF6B42"
            strokeWidth="2"
          />
          <circle cx="114" cy="155" r="3.5" fill="#FF6B42" />
          <text
            x="66"
            y="108"
            fill="#FF8A65"
            fontFamily="var(--font-jetbrains-mono), monospace"
            fontSize="11"
            fontWeight="600"
          >
            100°
          </text>

          {/* === SEAT HEIGHT DATUM (SH 430 mm) === */}
          <line
            x1="78"
            y1="155"
            x2="78"
            y2="234"
            stroke="#6382FF"
            strokeWidth="1.25"
          />
          <line
            x1="72"
            y1="155"
            x2="104"
            y2="155"
            stroke="rgba(99, 130, 255, 0.55)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <line x1="72" y1="234" x2="84" y2="234" stroke="#6382FF" strokeWidth="1.25" />
          <text
            x="68"
            y="198"
            textAnchor="end"
            fill="#C7D4FF"
            fontFamily="var(--font-jetbrains-mono), monospace"
            fontSize="10.5"
            fontWeight="600"
          >
            SH 430
          </text>

          {/* === DESK HEIGHT DATUM (DH 710 mm) === */}
          <line
            x1="408"
            y1="84"
            x2="408"
            y2="234"
            stroke="#6382FF"
            strokeWidth="1.25"
          />
          <line
            x1="390"
            y1="84"
            x2="414"
            y2="84"
            stroke="rgba(99, 130, 255, 0.6)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <line x1="402" y1="234" x2="414" y2="234" stroke="#6382FF" strokeWidth="1.25" />
          <text
            x="422"
            y="162"
            textAnchor="middle"
            fill="#C7D4FF"
            fontFamily="var(--font-jetbrains-mono), monospace"
            fontSize="10.5"
            fontWeight="600"
            transform="rotate(-90 422 162)"
          >
            DH 710 mm
          </text>

          {/* === UNDER-DESK THIGH CLEARANCE (Kinetic Fit Teal, centered cleanly inside bay) === */}
          <line
            x1="230"
            y1="108"
            x2="230"
            y2="154"
            stroke="#2FD4A4"
            strokeWidth="1.75"
          />
          <line
            x1="222"
            y1="108"
            x2="252"
            y2="108"
            stroke="rgba(47, 212, 164, 0.6)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <line
            x1="212"
            y1="154"
            x2="238"
            y2="154"
            stroke="rgba(47, 212, 164, 0.6)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle cx="230" cy="108" r="2.5" fill="#2FD4A4" />
          <circle cx="230" cy="154" r="2.5" fill="#2FD4A4" />
          <rect
            x="263"
            y="122"
            width="92"
            height="22"
            rx="4"
            fill="#0A1B27"
            stroke="rgba(47, 212, 164, 0.55)"
            strokeWidth="1"
          />
          <text
            x="309"
            y="136.5"
            textAnchor="middle"
            fill="#2FD4A4"
            fontFamily="var(--font-jetbrains-mono), monospace"
            fontSize="10"
            fontWeight="600"
          >
            UTC ≥ 165 mm
          </text>

          {/* === SEAT DEPTH DATUM (SD 380 mm) === */}
          <line
            x1="110"
            y1="176"
            x2="208"
            y2="176"
            stroke="rgba(242, 245, 250, 0.45)"
            strokeWidth="1"
          />
          <text
            x="159"
            y="191"
            textAnchor="middle"
            fill="#B4BDCE"
            fontFamily="var(--font-jetbrains-mono), monospace"
            fontSize="10"
          >
            SD 380 mm
          </text>

          {/* Corner Registration Marks */}
          <path d="M 12 20 L 12 12 L 20 12" stroke="rgba(242, 245, 250, 0.35)" strokeWidth="1.25" />
          <path d="M 448 20 L 448 12 L 440 12" stroke="rgba(242, 245, 250, 0.35)" strokeWidth="1.25" />
          <path d="M 12 260 L 12 268 L 20 268" stroke="rgba(242, 245, 250, 0.35)" strokeWidth="1.25" />
          <path d="M 448 260 L 448 268 L 440 268" stroke="rgba(242, 245, 250, 0.35)" strokeWidth="1.25" />
        </svg>
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-2 text-xs font-mono text-[#9BA7C4]">
        <span>{caption}</span>
        <span className="tabular-nums text-[#2FD4A4]">95.4% FIT</span>
      </figcaption>
    </figure>
  );
}
