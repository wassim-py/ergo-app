'use client';

import React, { useState } from 'react';
import { BRAND_CONFIG } from '@/config/brand';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';
import type { StructuralMaterialSpec } from '@/lib/ergonomics/materials';

interface Props {
  dimensions: ComputedDimensionsMm;
  furnitureType: FurnitureType;
  title: string;
  cohortLabel: string;
  locale: 'en' | 'ar';
  materialSpec?: StructuralMaterialSpec;
}

export function CadBlueprint2D({
  dimensions: d,
  furnitureType,
  title,
  cohortLabel,
  locale,
  materialSpec,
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

  const isWheelchair = d.isWheelchairAccessible;
  const showChair = furnitureType !== 'TABLE' && !isWheelchair;
  const showDesk = furnitureType !== 'CHAIR' || isWheelchair;

  // Scale: 0.27 px per mm inside SVG viewBox 1080x640
  const s = 0.27;
  const groundY = 390;
  const sideOriginX = 110;
  const frontOriginX = 580;
  const topOriginY = 468;

  const topPlanW = Math.min(410, d.deskWidthMm * s);
  const topPlanD = Math.min(118, d.deskDepthMm * s);
  const cutoutW = d.ergonomicCutoutWidthMm ? Math.min(topPlanW * 0.54, d.ergonomicCutoutWidthMm * s) : 0;
  const cutoutD = d.ergonomicCutoutDepthMm ? Math.min(topPlanD * 0.44, d.ergonomicCutoutDepthMm * s) : 0;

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
          <text x="58" y="42" fill={textCol} className="font-mono text-[15px] font-bold">
            VIEW 1 · SIDE ELEVATION (1:1 MM){isWheelchair ? ' · ADA WHEELCHAIR' : ''}
          </text>
          <line x1="45" y1={groundY} x2="505" y2={groundY} stroke={mutedCol} strokeDasharray="6 4" />

          {/* Wheelchair Side Schematic when Wheelchair Accessible */}
          {isWheelchair && layers.envelope && (
            <g stroke={strokeDim} strokeWidth="1.8" fill="none" opacity="0.9">
              <circle cx={sideOriginX + 34} cy={groundY - 72} r="72" />
              <circle cx={sideOriginX + 34} cy={groundY - 72} r="52" strokeDasharray="4 3" />
              <circle cx={sideOriginX + 128} cy={groundY - 20} r="20" />
              <line x1={sideOriginX + 16} y1={groundY - (d.wheelchairSeatHeightMm ?? 480) * s} x2={sideOriginX + 120} y2={groundY - (d.wheelchairSeatHeightMm ?? 480) * s} />
              <line x1={sideOriginX + 16} y1={groundY - (d.wheelchairSeatHeightMm ?? 480) * s} x2={sideOriginX + 10} y2={groundY - (d.wheelchairSeatHeightMm ?? 480) * s - 96} />
              <line x1={sideOriginX + 22} y1={groundY - (d.wheelchairArmrestHeightMm ?? 680) * s} x2={sideOriginX + 114} y2={groundY - (d.wheelchairArmrestHeightMm ?? 680) * s} strokeDasharray="4 2" />
            </g>
          )}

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
                  {/* Motor-support armrests & footrest */}
                  {d.armrestHeightMm && (
                    <path
                      d={`M ${sideOriginX + 20} ${groundY - d.seatHeightMm * s} L ${sideOriginX + 20} ${groundY - (d.seatHeightMm + d.armrestHeightMm) * s} L ${sideOriginX + d.seatDepthMm * s * 0.8} ${groundY - (d.seatHeightMm + d.armrestHeightMm) * s}`}
                      stroke={strokeDim}
                      strokeWidth="2.2"
                    />
                  )}
                  {d.hasAdjustableFootrest && (
                    <line
                      x1={sideOriginX + d.seatDepthMm * s - 10}
                      y1={groundY - d.seatHeightMm * s * 0.28}
                      x2={sideOriginX + d.seatDepthMm * s + 24}
                      y2={groundY - d.seatHeightMm * s * 0.28}
                      stroke={strokeDim}
                      strokeWidth="2.6"
                    />
                  )}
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
                  {d.hasHeadrest && (
                    <rect
                      x={sideOriginX - 6}
                      y={groundY - (d.seatHeightMm + d.backrestHeightMm) * s - 34}
                      width={11}
                      height={22}
                      rx="3"
                    />
                  )}
                </g>
              )}
            </g>
          )}

          {showDesk && (() => {
            const dx = isWheelchair
              ? sideOriginX + 150
              : showChair
              ? sideOriginX + d.seatDepthMm * s + 55
              : sideOriginX + 30;
            const deskWpx = d.deskDepthMm * s;
            const tiltOffset = d.deskTiltDeg > 0 ? Math.min(24, Math.tan((d.deskTiltDeg * Math.PI) / 180) * deskWpx * 0.5) : 0;
            return (
              <g>
                {layers.frame && (
                  <g stroke={strokeFrame} strokeWidth="2.5" fill="none">
                    {isWheelchair ? (
                      /* Open C-Frame wheelchair desk (single rear column + base skid) */
                      <>
                        <line x1={dx + deskWpx - 18} y1={groundY} x2={dx + deskWpx - 18} y2={groundY - d.deskHeightMm * s} strokeWidth="3.5" />
                        <line x1={dx + 8} y1={groundY - 6} x2={dx + deskWpx - 8} y2={groundY - 6} strokeWidth="3" />
                        <line x1={dx + 12} y1={groundY - d.underDeskThighClearMm * s} x2={dx + deskWpx - 18} y2={groundY - d.underDeskThighClearMm * s} strokeDasharray="4 3" />
                      </>
                    ) : (
                      <>
                        <line x1={dx + 14} y1={groundY} x2={dx + 14} y2={groundY - d.deskHeightMm * s} />
                        <line x1={dx + deskWpx - 14} y1={groundY} x2={dx + deskWpx - 14} y2={groundY - d.deskHeightMm * s} />
                        <line
                          x1={dx + 14}
                          y1={groundY - d.underDeskThighClearMm * s}
                          x2={dx + deskWpx - 14}
                          y2={groundY - d.underDeskThighClearMm * s}
                          strokeDasharray="4 3"
                        />
                      </>
                    )}
                  </g>
                )}
                {layers.timber && (
                  <g>
                    <polygon
                      points={`${dx},${groundY - d.deskHeightMm * s} ${dx + deskWpx},${groundY - d.deskHeightMm * s - tiltOffset} ${dx + deskWpx},${groundY - d.deskHeightMm * s - tiltOffset + 8} ${dx},${groundY - d.deskHeightMm * s + 8}`}
                      stroke={strokeTimber}
                      strokeWidth="2.2"
                      fill={strokeTimber}
                      fillOpacity="0.18"
                    />
                    {d.hasReadingBookStand && (
                      <line
                        x1={dx + deskWpx * 0.45}
                        y1={groundY - d.deskHeightMm * s - 4}
                        x2={dx + deskWpx * 0.85}
                        y2={groundY - d.deskHeightMm * s - 44}
                        stroke={strokeDim}
                        strokeWidth="2.8"
                      />
                    )}
                  </g>
                )}
                {layers.dims && (
                  <g fill={strokeDim} stroke={strokeDim} strokeWidth="1.2">
                    <line x1={dx + deskWpx + 20} y1={groundY} x2={dx + deskWpx + 20} y2={groundY - d.deskHeightMm * s} />
                    <text x={dx + deskWpx + 26} y={groundY - (d.deskHeightMm * s) / 2} stroke="none" className="font-mono text-[14px] font-semibold">
                      DH {d.deskHeightMm}
                    </text>
                    <line x1={dx - 16} y1={groundY} x2={dx - 16} y2={groundY - d.underDeskThighClearMm * s} />
                    <text x={dx - 20} y={groundY - (d.underDeskThighClearMm * s) / 2} textAnchor="end" stroke="none" className="font-mono text-[13px]">
                      UTC {d.underDeskThighClearMm}
                    </text>
                    {d.deskTiltDeg > 0 && (
                      <text x={dx + deskWpx / 2} y={groundY - d.deskHeightMm * s - tiltOffset - 12} textAnchor="middle" stroke="none" className="font-mono text-[13px]">
                        Tilt {d.deskTiltDeg}°
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })()}

          {layers.envelope && showChair && (
            <g stroke={strokeDim} strokeWidth="1.5" strokeDasharray="4 4" fill="none" opacity="0.85">
              <path
                d={`M ${sideOriginX + 18},${groundY - d.seatHeightMm * s - 80} L ${sideOriginX + 26},${groundY - d.seatHeightMm * s - 14} L ${sideOriginX + d.seatDepthMm * s + 22},${groundY - d.seatHeightMm * s - 14} L ${sideOriginX + d.seatDepthMm * s + 22},${groundY}`}
              />
              <circle cx={sideOriginX + 18} cy={groundY - d.seatHeightMm * s - 96} r="14" />
            </g>
          )}

          {layers.dims && showChair && (
            <g fill={strokeDim} stroke={strokeDim} strokeWidth="1.2">
              <line x1={sideOriginX - 24} y1={groundY} x2={sideOriginX - 24} y2={groundY - d.seatHeightMm * s} />
              <text x={sideOriginX - 29} y={groundY - (d.seatHeightMm * s) / 2} textAnchor="end" stroke="none" className="font-mono text-[14px] font-semibold">
                SH {d.seatHeightMm}
              </text>
              <line x1={sideOriginX} y1={groundY + 20} x2={sideOriginX + d.seatDepthMm * s} y2={groundY + 20} />
              <text x={sideOriginX + (d.seatDepthMm * s) / 2} y={groundY + 38} textAnchor="middle" stroke="none" className="font-mono text-[14px]">
                SD {d.seatDepthMm} mm
              </text>
            </g>
          )}

          {/* VIEW 2: FRONT ELEVATION */}
          <text x={frontOriginX} y="42" fill={textCol} className="font-mono text-[15px] font-bold">
            VIEW 2 · FRONT ELEVATION (MM)
          </text>
          <line x1={frontOriginX - 30} y1={groundY} x2="1030" y2={groundY} stroke={mutedCol} strokeDasharray="6 4" />
          {showDesk && (
            <g>
              {layers.frame && (
                <g stroke={strokeFrame} strokeWidth="2.5">
                  <line x1={frontOriginX + 18} y1={groundY} x2={frontOriginX + 18} y2={groundY - d.deskHeightMm * s} />
                  <line x1={frontOriginX + topPlanW - 18} y1={groundY} x2={frontOriginX + topPlanW - 18} y2={groundY - d.deskHeightMm * s} />
                </g>
              )}
              {layers.timber && (
                <rect
                  x={frontOriginX}
                  y={groundY - d.deskHeightMm * s - 7}
                  width={topPlanW}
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
                  <line x1={frontOriginX} y1={groundY - d.deskHeightMm * s - 24} x2={frontOriginX + topPlanW} y2={groundY - d.deskHeightMm * s - 24} />
                  <text x={frontOriginX + topPlanW / 2} y={groundY - d.deskHeightMm * s - 30} textAnchor="middle" stroke="none" className="font-mono text-[14px] font-semibold">
                    DW {d.deskWidthMm} mm
                  </text>
                  {d.wheelchairAccessWidthMm && (
                    <>
                      <line x1={frontOriginX + 22} y1={groundY - 40} x2={frontOriginX + topPlanW - 22} y2={groundY - 40} strokeDasharray="4 3" />
                      <text x={frontOriginX + topPlanW / 2} y={groundY - 48} textAnchor="middle" stroke="none" className="font-mono text-[13px] font-semibold">
                        OPEN KNEE ACCESS Cw {d.wheelchairAccessWidthMm} mm
                      </text>
                    </>
                  )}
                </g>
              )}
            </g>
          )}

          {/* VIEW 3: TOP PLAN (With Curved Wheelchair Cutout when active) */}
          <text x={frontOriginX} y={topOriginY - 12} fill={textCol} className="font-mono text-[15px] font-bold">
            VIEW 3 · TOP PLAN (DW × DD){cutoutW > 0 ? ' · ERGONOMIC CUTOUT' : ''}
          </text>
          {showDesk && layers.timber && (
            cutoutW > 0 ? (
              <g>
                <path
                  d={`M ${frontOriginX},${topOriginY} L ${frontOriginX + topPlanW},${topOriginY} L ${frontOriginX + topPlanW},${topOriginY + topPlanD} L ${frontOriginX + topPlanW / 2 + cutoutW / 2},${topOriginY + topPlanD} C ${frontOriginX + topPlanW / 2 + cutoutW * 0.42},${topOriginY + topPlanD - cutoutD * 1.15} ${frontOriginX + topPlanW / 2 - cutoutW * 0.42},${topOriginY + topPlanD - cutoutD * 1.15} ${frontOriginX + topPlanW / 2 - cutoutW / 2},${topOriginY + topPlanD} L ${frontOriginX},${topOriginY + topPlanD} Z`}
                  stroke={strokeTimber}
                  strokeWidth="2.2"
                  fill={strokeTimber}
                  fillOpacity="0.14"
                />
                {layers.dims && (
                  <text
                    x={frontOriginX + topPlanW / 2}
                    y={topOriginY + topPlanD + 18}
                    textAnchor="middle"
                    fill={strokeDim}
                    className="font-mono text-[12px] font-semibold"
                  >
                    CUTOUT {d.ergonomicCutoutWidthMm}×{d.ergonomicCutoutDepthMm} mm
                  </text>
                )}
              </g>
            ) : (
              <rect
                x={frontOriginX}
                y={topOriginY}
                width={topPlanW}
                height={topPlanD}
                stroke={strokeTimber}
                strokeWidth="2"
                fill={strokeTimber}
                fillOpacity="0.12"
              />
            )
          )}

          {/* Official CAD Title Block (with EN 1729-2 Stage × Weight Material Spec) */}
          <g>
            <rect x="40" y="465" width="510" height="148" fill="none" stroke={mutedCol} strokeWidth="1.5" />
            <line x1="40" y1="502" x2="550" y2="502" stroke={mutedCol} />
            <line x1="364" y1="502" x2="364" y2="613" stroke={mutedCol} />
            <text x="54" y="489" fill={textCol} className="font-mono text-[13.5px] font-bold">
              {BRAND_CONFIG.name.en} ({BRAND_CONFIG.code}) — ISO 5970 / EN 1729-1/2{isWheelchair ? ' · ADA/UNICEF' : ''}
            </text>
            <text x="54" y="524" fill={textCol} className="font-mono text-[12px]">
              SPEC: {title.length > 26 ? `${title.slice(0, 25)}…` : title}
            </text>
            <text x="54" y="546" fill={mutedCol} className="font-mono text-[11.5px]">
              COHORT: {cohortLabel.length > 30 ? `${cohortLabel.slice(0, 29)}…` : cohortLabel}
            </text>
            <text x="54" y="568" fill={strokeDim} className="font-mono text-[11.5px]">
              {materialSpec
                ? `LOAD: ${materialSpec.designStaticLoadKg}kg · P95 ${materialSpec.p95WeightKg}kg · Ø${materialSpec.steelTubeDiaMm}×${materialSpec.steelWallMm}`
                : `UNITS: MM · α_back: ${d.backrestAngleDeg}° · α_seat: ${d.seatAngleDeg}°`}
            </text>
            <text x="54" y="592" fill={mutedCol} className="font-mono text-[10.5px]">
              {materialSpec
                ? `${materialSpec.en1729LoadClass.length > 36 ? `${materialSpec.en1729LoadClass.slice(0, 35)}…` : materialSpec.en1729LoadClass}`
                : `TILT: ${d.deskTiltDeg}° · UKD: ${d.underDeskKneeDepthMm} mm`}
            </text>
            <text x="376" y="524" fill={textCol} className="font-mono text-[12.5px]">
              SH {d.seatHeightMm} · SD {d.seatDepthMm}
            </text>
            <text x="376" y="548" fill={textCol} className="font-mono text-[12.5px]">
              SW {d.seatWidthMm} · BH {d.backrestHeightMm}
            </text>
            <text x="376" y="572" fill={textCol} className="font-mono text-[12.5px]">
              DH {d.deskHeightMm} · DW {d.deskWidthMm}
            </text>
            <text x="376" y="596" fill={strokeDim} className="font-mono text-[11.5px]">
              {d.wheelchairAccessWidthMm ? `Cw ${d.wheelchairAccessWidthMm} · UTC ${d.underDeskThighClearMm}` : `DD ${d.deskDepthMm} · UTC ${d.underDeskThighClearMm}`}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
