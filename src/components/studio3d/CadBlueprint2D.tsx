'use client';

import React, { useState } from 'react';
import { BRAND_CONFIG } from '@/config/brand';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';

interface Props {
  dimensions: ComputedDimensionsMm;
  furnitureType: FurnitureType;
  title: string;
  cohortLabel: string;
  locale: 'en' | 'ar';
}

export function CadBlueprint2D({
  dimensions: d,
  furnitureType,
  title,
  cohortLabel,
  locale,
}: Props) {
  const [darkBlueprint, setDarkBlueprint] = useState(true);
  const [layers, setLayers] = useState({
    frame: true,
    timber: true,
    dims: true,
    envelope: true,
  });

  const bg = darkBlueprint ? '#0A0D14' : '#FFFFFF';
  const strokeFrame = darkBlueprint ? '#6382FF' : '#1B3BF5';
  const strokeTimber = darkBlueprint ? '#FF6B42' : '#C93B14';
  const strokeDim = darkBlueprint ? '#2FD4A4' : '#0E7C5F';
  const strokeGrid = darkBlueprint ? 'rgba(99, 130, 255, 0.09)' : 'rgba(27, 59, 245, 0.07)';
  const textCol = darkBlueprint ? '#F2F5FA' : '#0D111D';
  const mutedCol = darkBlueprint ? '#8B95AA' : '#5C657A';

  const showChair = furnitureType !== 'TABLE';
  const showDesk = furnitureType !== 'CHAIR';

  // Scale: 1 px = 3.2 mm inside SVG viewBox 1080x640
  const s = 0.28;
  const groundY = 390;
  const sideOriginX = 110;
  const frontOriginX = 580;
  const topOriginY = 470;

  return (
    <div className="h-full w-full flex flex-col justify-between p-4 gap-3" style={{ backgroundColor: bg }}>
      {/* Blueprint Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['frame', 'FRAME_STEEL'],
              ['timber', 'TIMBER_PANELS'],
              ['dims', 'DIMENSIONS'],
              ['envelope', 'ERGONOMIC_ENVELOPE'],
            ] as const
          ).map(([k, lbl]) => {
            const on = layers[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => setLayers((prev) => ({ ...prev, [k]: !prev[k] }))}
                className="px-2.5 py-1 rounded font-mono text-xs transition-colors"
                style={{
                  backgroundColor: on ? (darkBlueprint ? 'rgba(47,212,164,0.18)' : '#ECEFF5') : 'transparent',
                  color: on ? strokeDim : mutedCol,
                  border: `1px solid ${on ? strokeDim : strokeGrid}`,
                }}
              >
                {lbl}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setDarkBlueprint((v) => !v)}
          className="px-3 py-1 rounded font-mono text-xs"
          style={{ color: textCol, border: `1px solid ${mutedCol}` }}
        >
          {darkBlueprint
            ? locale === 'ar' ? 'ورقة بيضاء' : 'Paper Sheet'
            : locale === 'ar' ? 'مخطط أزرق CAD' : 'Cyan Blueprint'}
        </button>
      </div>

      {/* Scaled Vector CAD Sheet */}
      <div dir="ltr" className="flex-1 min-h-0 flex items-center justify-center overflow-auto">
        <svg viewBox="0 0 1080 640" className="w-full h-full max-h-[540px]">
          <defs>
            <pattern id="cadSheetGrid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke={strokeGrid} strokeWidth="1" />
            </pattern>
          </defs>
          <rect x="8" y="8" width="1064" height="624" fill="url(#cadSheetGrid)" stroke={mutedCol} strokeWidth="1.5" />

          {/* VIEW 1: SIDE ELEVATION */}
          <text x="65" y="44" fill={textCol} className="font-mono text-[16px] font-bold">
            VIEW 1 · SIDE ELEVATION (1:1 MM)
          </text>
          <line x1="45" y1={groundY} x2="500" y2={groundY} stroke={mutedCol} strokeDasharray="6 4" />

          {showChair && (
            <g>
              {layers.frame && (
                <g stroke={strokeFrame} strokeWidth="2.5" fill="none">
                  <line x1={sideOriginX + 12} y1={groundY} x2={sideOriginX + 12} y2={groundY - d.seatHeightMm * s} />
                  <line
                    x1={sideOriginX + d.seatDepthMm * s - 12}
                    y1={groundY}
                    x2={sideOriginX + d.seatDepthMm * s - 12}
                    y2={groundY - d.seatHeightMm * s}
                  />
                  <line
                    x1={sideOriginX + 12}
                    y1={groundY - d.seatHeightMm * s}
                    x2={sideOriginX + 4}
                    y2={groundY - (d.seatHeightMm + d.backrestHeightMm) * s}
                  />
                </g>
              )}
              {layers.timber && (
                <g stroke={strokeTimber} strokeWidth="2.2" fill={strokeTimber} fillOpacity="0.16">
                  <rect
                    x={sideOriginX}
                    y={groundY - d.seatHeightMm * s - 6}
                    width={d.seatDepthMm * s}
                    height={8}
                    rx="2"
                  />
                  <rect
                    x={sideOriginX - 4}
                    y={groundY - (d.seatHeightMm + d.backrestHeightMm) * s}
                    width={9}
                    height={46}
                    rx="2"
                  />
                </g>
              )}
            </g>
          )}

          {showDesk && (() => {
            const dx = showChair ? sideOriginX + d.seatDepthMm * s + 55 : sideOriginX + 30;
            return (
              <g>
                {layers.frame && (
                  <g stroke={strokeFrame} strokeWidth="2.5" fill="none">
                    <line x1={dx + 14} y1={groundY} x2={dx + 14} y2={groundY - d.deskHeightMm * s} />
                    <line x1={dx + d.deskDepthMm * s - 14} y1={groundY} x2={dx + d.deskDepthMm * s - 14} y2={groundY - d.deskHeightMm * s} />
                    <line
                      x1={dx + 14}
                      y1={groundY - d.underDeskThighClearMm * s}
                      x2={dx + d.deskDepthMm * s - 14}
                      y2={groundY - d.underDeskThighClearMm * s}
                      strokeDasharray="4 3"
                    />
                  </g>
                )}
                {layers.timber && (
                  <rect
                    x={dx}
                    y={groundY - d.deskHeightMm * s - 7}
                    width={d.deskDepthMm * s}
                    height={9}
                    rx="2"
                    stroke={strokeTimber}
                    strokeWidth="2.2"
                    fill={strokeTimber}
                    fillOpacity="0.18"
                  />
                )}
                {layers.dims && (
                  <g fill={strokeDim} stroke={strokeDim} strokeWidth="1.2">
                    <line x1={dx + d.deskDepthMm * s + 22} y1={groundY} x2={dx + d.deskDepthMm * s + 22} y2={groundY - d.deskHeightMm * s} />
                    <text x={dx + d.deskDepthMm * s + 28} y={groundY - (d.deskHeightMm * s) / 2} stroke="none" className="font-mono text-[15px] font-semibold">
                      DH {d.deskHeightMm}
                    </text>
                    <line x1={dx - 18} y1={groundY} x2={dx - 18} y2={groundY - d.underDeskThighClearMm * s} />
                    <text x={dx - 22} y={groundY - (d.underDeskThighClearMm * s) / 2} textAnchor="end" stroke="none" className="font-mono text-[15px]">
                      UTC {d.underDeskThighClearMm}
                    </text>
                  </g>
                )}
              </g>
            );
          })()}

          {layers.envelope && showChair && (
            <g stroke={strokeDim} strokeWidth="1.5" strokeDasharray="4 4" fill="none" opacity="0.85">
              {/* Seated Student Spine & Knee Posture Envelope */}
              <path
                d={`M ${sideOriginX + 18},${groundY - d.seatHeightMm * s - 80} L ${sideOriginX + 26},${groundY - d.seatHeightMm * s - 14} L ${sideOriginX + d.seatDepthMm * s + 22},${groundY - d.seatHeightMm * s - 14} L ${sideOriginX + d.seatDepthMm * s + 22},${groundY}`}
              />
              <circle cx={sideOriginX + 18} cy={groundY - d.seatHeightMm * s - 96} r="14" />
            </g>
          )}

          {layers.dims && showChair && (
            <g fill={strokeDim} stroke={strokeDim} strokeWidth="1.2">
              <line x1={sideOriginX - 24} y1={groundY} x2={sideOriginX - 24} y2={groundY - d.seatHeightMm * s} />
              <text x={sideOriginX - 29} y={groundY - (d.seatHeightMm * s) / 2} textAnchor="end" stroke="none" className="font-mono text-[15px] font-semibold">
                SH {d.seatHeightMm}
              </text>
              <line x1={sideOriginX} y1={groundY + 20} x2={sideOriginX + d.seatDepthMm * s} y2={groundY + 20} />
              <text x={sideOriginX + (d.seatDepthMm * s) / 2} y={groundY + 38} textAnchor="middle" stroke="none" className="font-mono text-[15px]">
                SD {d.seatDepthMm} mm
              </text>
            </g>
          )}

          {/* VIEW 2: FRONT ELEVATION */}
          <text x={frontOriginX} y="44" fill={textCol} className="font-mono text-[16px] font-bold">
            VIEW 2 · FRONT ELEVATION (MM)
          </text>
          <line x1={frontOriginX - 30} y1={groundY} x2="1030" y2={groundY} stroke={mutedCol} strokeDasharray="6 4" />
          {showDesk && (
            <g>
              {layers.frame && (
                <g stroke={strokeFrame} strokeWidth="2.5">
                  <line x1={frontOriginX + 20} y1={groundY} x2={frontOriginX + 20} y2={groundY - d.deskHeightMm * s} />
                  <line x1={frontOriginX + d.deskWidthMm * s - 20} y1={groundY} x2={frontOriginX + d.deskWidthMm * s - 20} y2={groundY - d.deskHeightMm * s} />
                </g>
              )}
              {layers.timber && (
                <rect
                  x={frontOriginX}
                  y={groundY - d.deskHeightMm * s - 7}
                  width={d.deskWidthMm * s}
                  height={9}
                  rx="2"
                  stroke={strokeTimber}
                  strokeWidth="2.2"
                  fill={strokeTimber}
                  fillOpacity="0.18"
                />
              )}
              {layers.dims && (
                <g fill={strokeDim} stroke={strokeDim} strokeWidth="1.2">
                  <line x1={frontOriginX} y1={groundY - d.deskHeightMm * s - 24} x2={frontOriginX + d.deskWidthMm * s} y2={groundY - d.deskHeightMm * s - 24} />
                  <text x={frontOriginX + (d.deskWidthMm * s) / 2} y={groundY - d.deskHeightMm * s - 30} textAnchor="middle" stroke="none" className="font-mono text-[15px] font-semibold">
                    DW {d.deskWidthMm} mm
                  </text>
                </g>
              )}
            </g>
          )}

          {/* VIEW 3: TOP PLAN + ISO TITLE BLOCK */}
          <text x={frontOriginX} y={topOriginY - 12} fill={textCol} className="font-mono text-[16px] font-bold">
            VIEW 3 · TOP PLAN (DW × DD)
          </text>
          {showDesk && layers.timber && (
            <rect
              x={frontOriginX}
              y={topOriginY}
              width={d.deskWidthMm * s}
              height={Math.min(115, d.deskDepthMm * s)}
              stroke={strokeTimber}
              strokeWidth="2"
              fill={strokeTimber}
              fillOpacity="0.12"
            />
          )}

          {/* Official CAD Title Block */}
          <g>
            <rect x="40" y="485" width="470" height="125" fill="none" stroke={mutedCol} strokeWidth="1.5" />
            <line x1="40" y1="525" x2="510" y2="525" stroke={mutedCol} />
            <line x1="330" y1="525" x2="330" y2="610" stroke={mutedCol} />
            <text x="54" y="510" fill={textCol} className="font-mono text-[16px] font-bold">
              {BRAND_CONFIG.name.en} ({BRAND_CONFIG.code}) — ISO 5970 / EN 1729
            </text>
            <text x="54" y="548" fill={textCol} className="font-mono text-[15px]">
              SPEC: {title.slice(0, 28)}
            </text>
            <text x="54" y="574" fill={mutedCol} className="font-mono text-[14px]">
              COHORT: {cohortLabel}
            </text>
            <text x="54" y="598" fill={strokeDim} className="font-mono text-[14px]">
              UNITS: MM · α_back: {d.backrestAngleDeg}° · α_seat: {d.seatAngleDeg}°
            </text>
            <text x="342" y="548" fill={textCol} className="font-mono text-[14px]">
              SH {d.seatHeightMm} · SD {d.seatDepthMm}
            </text>
            <text x="342" y="574" fill={textCol} className="font-mono text-[14px]">
              SW {d.seatWidthMm} · BH {d.backrestHeightMm}
            </text>
            <text x="342" y="598" fill={textCol} className="font-mono text-[14px]">
              DH {d.deskHeightMm} · DW {d.deskWidthMm}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
