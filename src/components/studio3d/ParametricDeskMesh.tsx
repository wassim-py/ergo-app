'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Edges, RoundedBox } from '@react-three/drei';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';
import { FINISH_PALETTES, type RenderMode, type TimberFinish } from './ParametricChairMesh';

interface Props {
  dimensions: ComputedDimensionsMm;
  furnitureType: FurnitureType;
  finish: TimberFinish;
  renderMode?: RenderMode;
  positionZ?: number;
  steelTubeDiaMm?: number;
}

export function ParametricDeskMesh({
  dimensions: d,
  furnitureType,
  finish,
  renderMode = 'STUDIO',
  positionZ = 0.36,
  steelTubeDiaMm = 28,
}: Props) {
  const pal = FINISH_PALETTES[finish];
  const dh = d.deskHeightMm / 1000;
  const dw = d.deskWidthMm / 1000;
  const dd = d.deskDepthMm / 1000;
  const utc = d.underDeskThighClearMm / 1000;

  const topThick = 0.024;
  const apronThick = Math.max(0.018, Math.min(0.068, dh - topThick - utc));
  const legH = dh - topThick;
  const halfW = dw / 2 - 0.04;
  const halfD = dd / 2 - 0.04;
  // Negative X rotation angles far edge (+Z) upward and near edge (-Z) downward toward the seated student
  const tiltRad = -(d.deskTiltDeg * Math.PI) / 180;

  const isDouble = furnitureType === 'DOUBLE_DESK';
  const isIntegrated = furnitureType === 'SINGLE_DESK' || isDouble;
  const isXray = renderMode === 'XRAY';
  const isWire = renderMode === 'WIREFRAME';

  const legWidth = Math.max(0.028, Math.min(0.044, (steelTubeDiaMm + 4) / 1000));

  const hasCutout =
    d.isWheelchairAccessible &&
    Boolean(d.ergonomicCutoutWidthMm) &&
    Boolean(d.ergonomicCutoutDepthMm);

  // Curved Ergonomic Front Belly Cutout Tabletop Geometry (Student faces +Z; student-facing edge is local -Z)
  const cutoutDesktopGeo = useMemo(() => {
    if (!hasCutout || !d.ergonomicCutoutWidthMm || !d.ergonomicCutoutDepthMm) return null;
    const cw = Math.min(dw - 0.16, d.ergonomicCutoutWidthMm / 1000);
    const cd = Math.min(dd * 0.42, d.ergonomicCutoutDepthMm / 1000);
    const r = 0.028;

    const shape = new THREE.Shape();
    const xL = -dw / 2;
    const xR = dw / 2;
    const yNear = -dd / 2;
    const yFar = dd / 2;

    // Start near-left corner after fillet
    shape.moveTo(xL + r, yNear);
    // Flat left wing up to cutout start
    shape.lineTo(-cw / 2, yNear);
    // Smooth concave ergonomic curve inward (+Y in 2D shape -> +Z after rotateX(+90deg))
    shape.bezierCurveTo(
      -cw * 0.42,
      yNear + cd * 1.15,
      cw * 0.42,
      yNear + cd * 1.15,
      cw / 2,
      yNear
    );
    // Flat right wing to near-right corner
    shape.lineTo(xR - r, yNear);
    shape.quadraticCurveTo(xR, yNear, xR, yNear + r);
    // Right edge to far-right corner
    shape.lineTo(xR, yFar - r);
    shape.quadraticCurveTo(xR, yFar, xR - r, yFar);
    // Far edge to far-left corner
    shape.lineTo(xL + r, yFar);
    shape.quadraticCurveTo(xL, yFar, xL, yFar - r);
    // Left edge back to near-left corner
    shape.lineTo(xL, yNear + r);
    shape.quadraticCurveTo(xL, yNear, xL + r, yNear);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: topThick,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 24,
    });
    // Map 2D (x, y, extrude z in 0..topThick) -> 3D (x, -z + topThick/2, y)
    geo.rotateX(Math.PI / 2);
    geo.translate(0, topThick / 2, 0);
    return geo;
  }, [hasCutout, d.ergonomicCutoutWidthMm, d.ergonomicCutoutDepthMm, dw, dd]);

  const frameProps = {
    color: isXray ? '#6382FF' : pal.frame,
    metalness: isXray ? 0.1 : 0.6,
    roughness: 0.34,
    transparent: isXray,
    opacity: isXray ? 0.28 : 1,
    depthWrite: !isXray,
    wireframe: isWire,
  };

  const woodProps = {
    color: d.isMatteHighContrast ? '#F7F5EE' : pal.wood,
    roughness: d.isMatteHighContrast ? 0.92 : pal.roughness,
    metalness: 0.04,
    transparent: isXray,
    opacity: isXray ? 0.22 : 1,
    depthWrite: !isXray,
    wireframe: isWire,
  };

  return (
    <group position={[0, 0, positionZ]}>
      {d.isWheelchairAccessible ? (
        /* Open Cantilever C-Frame Wheelchair Desk Legs (Zero front obstruction, Cw >= 780 mm) */
        <>
          {[-halfW, halfW].map((lx, idx) => (
            <group key={idx} position={[lx, 0, 0]}>
              {/* Heavy Telescopic Hydraulic Rear Column */}
              <RoundedBox
                args={[0.046, legH * 0.56, 0.064]}
                radius={0.008}
                position={[0, legH * 0.28 + 0.045, halfD * 0.52]}
                castShadow={!isXray}
              >
                <meshStandardMaterial {...frameProps} />
              </RoundedBox>
              {/* Inner Brushed Chrome Telescopic Lift Sleeve */}
              <RoundedBox
                args={[0.032, legH * 0.5, 0.044]}
                radius={0.006}
                position={[0, legH * 0.72, halfD * 0.52]}
                castShadow={!isXray}
              >
                <meshStandardMaterial
                  color={isXray ? '#6382FF' : '#A4B0BE'}
                  metalness={0.82}
                  roughness={0.22}
                  transparent={isXray}
                  opacity={isXray ? 0.35 : 1}
                  wireframe={isWire}
                />
              </RoundedBox>
              {/* ADA Cobalt Lift Collar */}
              <mesh position={[0, legH * 0.58, halfD * 0.52]}>
                <boxGeometry args={[0.054, 0.026, 0.072]} />
                <meshStandardMaterial color="#1B3BF5" roughness={0.4} wireframe={isWire} />
              </mesh>
              {/* Upper Cantilever Support Arm under Desktop */}
              <RoundedBox
                args={[0.036, 0.03, dd - 0.08]}
                radius={0.006}
                position={[0, legH - 0.015, 0]}
                castShadow={!isXray}
              >
                <meshStandardMaterial {...frameProps} />
              </RoundedBox>
              {/* Wide Base Skid Foot with Lockable Medical Casters */}
              <RoundedBox
                args={[0.044, 0.028, dd - 0.02]}
                radius={0.008}
                position={[0, 0.046, 0]}
                castShadow={!isXray}
              >
                <meshStandardMaterial {...frameProps} />
              </RoundedBox>
              {[-halfD + 0.03, halfD - 0.03].map((cz, cIdx) => (
                <mesh key={cIdx} position={[0, 0.02, cz]} rotation={[0, Math.PI / 2, 0]}>
                  <cylinderGeometry args={[0.02, 0.02, 0.024, 14]} />
                  <meshStandardMaterial color="#1E293B" roughness={0.7} wireframe={isWire} />
                </mesh>
              ))}
            </group>
          ))}
          {/* High Rear Stabilizer Tie (Placed strictly above knee/armrest clearance zone) */}
          <mesh position={[0, legH - 0.04, halfD * 0.52]} castShadow={!isXray}>
            <boxGeometry args={[halfW * 2, 0.032, 0.026]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
        </>
      ) : (
        /* Standard 4-Leg Telescopic Steel Desk Frame */
        <>
          {[
            [-halfW, -halfD],
            [halfW, -halfD],
            [-halfW, halfD],
            [halfW, halfD],
          ].map(([lx, lz], i) => (
            <group key={i} position={[lx, 0, lz]}>
              <RoundedBox
                args={[legWidth, legH * 0.56, legWidth]}
                radius={0.006}
                position={[0, legH * 0.28, 0]}
                castShadow={!isXray}
              >
                <meshStandardMaterial {...frameProps} />
              </RoundedBox>
              <mesh position={[0, legH * 0.74, 0]} castShadow={!isXray}>
                <cylinderGeometry args={[legWidth * 0.36, legWidth * 0.36, legH * 0.52, 14]} />
                <meshStandardMaterial
                  color={isXray ? '#6382FF' : '#9AA3AA'}
                  metalness={0.8}
                  roughness={0.22}
                  transparent={isXray}
                  opacity={isXray ? 0.35 : 1}
                  wireframe={isWire}
                />
              </mesh>
              <mesh position={[0, legH * 0.56, 0]}>
                <boxGeometry args={[legWidth + 0.008, 0.022, legWidth + 0.008]} />
                <meshStandardMaterial color="#0E7C5F" roughness={0.45} wireframe={isWire} />
              </mesh>
            </group>
          ))}

          {/* Skid Foot Rails */}
          <RoundedBox args={[legWidth + 0.004, 0.024, halfD * 2 + 0.05]} radius={0.008} position={[-halfW, 0.012, 0]} castShadow={!isXray}>
            <meshStandardMaterial {...frameProps} />
          </RoundedBox>
          <RoundedBox args={[legWidth + 0.004, 0.024, halfD * 2 + 0.05]} radius={0.008} position={[halfW, 0.012, 0]} castShadow={!isXray}>
            <meshStandardMaterial {...frameProps} />
          </RoundedBox>

          {/* Rear Cross-Tie */}
          <mesh position={[0, legH * 0.64, halfD]} castShadow={!isXray}>
            <boxGeometry args={[halfW * 2, 0.028, 0.022]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
        </>
      )}

      {/* Side Satchel / Bag Hook */}
      <mesh position={[halfW + 0.024, dh - 0.09, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.005, 0.005, 0.032, 10]} />
        <meshStandardMaterial color="#E84C22" metalness={0.5} roughness={0.35} />
      </mesh>

      {/* Integrated Floor Tie Rails for Single/Double Desk */}
      {isIntegrated && !d.isWheelchairAccessible && (
        <>
          <mesh position={[-halfW, 0.016, -halfD - 0.17]} castShadow={!isXray}>
            <boxGeometry args={[0.026, 0.02, 0.36]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
          <mesh position={[halfW, 0.016, -halfD - 0.17]} castShadow={!isXray}>
            <boxGeometry args={[0.026, 0.02, 0.36]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
        </>
      )}

      {/* ADHD Swinging Footrest Pendulum & Silent EPDM Foot Fidget Resistance Band */}
      {(d.hasSwingingFootrest || d.hasFootFidgetBand) && (
        <group position={[0, 0.13, -halfD + 0.04]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow={!isXray}>
            <cylinderGeometry args={[0.015, 0.015, dw * 0.72, 16]} />
            <meshStandardMaterial color="#E84C22" roughness={0.45} wireframe={isWire} />
          </mesh>
          {d.hasFootFidgetBand && (
            <mesh position={[0, -0.045, 0]}>
              <boxGeometry args={[halfW * 2, 0.028, 0.008]} />
              <meshStandardMaterial color="#0E7C5F" roughness={0.65} wireframe={isWire} />
            </mesh>
          )}
        </group>
      )}

      {/* Under-desk Book Shelf (omitted for wheelchair open knee clearance) */}
      {!d.isWheelchairAccessible && apronThick >= 0.026 && (
        <RoundedBox
          args={[dw - 0.11, 0.014, dd - 0.14]}
          radius={0.004}
          position={[0, dh - topThick - apronThick, 0.025]}
          castShadow={!isXray}
        >
          <meshStandardMaterial {...frameProps} />
          {isXray && <Edges color="#6382FF" />}
        </RoundedBox>
      )}

      {/* Beveled Desktop Worktop (Standard or Curved Wheelchair Ergonomic Cutout) */}
      <group position={[0, dh - topThick / 2, 0]} rotation={[tiltRad, 0, 0]}>
        {cutoutDesktopGeo ? (
          <mesh geometry={cutoutDesktopGeo} castShadow={!isXray} receiveShadow>
            <meshStandardMaterial {...woodProps} />
            {isXray && <Edges color="#1B3BF5" />}
          </mesh>
        ) : (
          <RoundedBox args={[dw, topThick, dd]} radius={0.008} smoothness={4} castShadow={!isXray} receiveShadow>
            <meshStandardMaterial {...woodProps} />
            {isXray && <Edges color="#1B3BF5" />}
          </RoundedBox>
        )}

        {/* Low-Vision >=30 LRV High-Contrast Perimeter & Raised 8mm Tactile Anti-Slip Lip */}
        {(d.isMatteHighContrast || d.hasTactileAntiSlipLip) && (
          <group>
            {/* Front & rear high-contrast tactile lips */}
            <mesh position={[0, topThick / 2 + 0.004, -dd / 2 + 0.007]}>
              <boxGeometry args={[dw, 0.01, 0.014]} />
              <meshStandardMaterial color="#1B3BF5" roughness={0.7} />
            </mesh>
            <mesh position={[0, topThick / 2 + 0.004, dd / 2 - 0.007]}>
              <boxGeometry args={[dw, 0.01, 0.014]} />
              <meshStandardMaterial color="#1B3BF5" roughness={0.7} />
            </mesh>
            {/* Side tactile edge lips */}
            <mesh position={[-dw / 2 + 0.007, topThick / 2 + 0.004, 0]}>
              <boxGeometry args={[0.014, 0.01, dd]} />
              <meshStandardMaterial color="#1B3BF5" roughness={0.7} />
            </mesh>
            <mesh position={[dw / 2 - 0.007, topThick / 2 + 0.004, 0]}>
              <boxGeometry args={[0.014, 0.01, dd]} />
              <meshStandardMaterial color="#1B3BF5" roughness={0.7} />
            </mesh>
          </group>
        )}

        {/* Low-Vision Integrated Inclined Reading / Tablet Book Stand (15-30 deg) */}
        {d.hasReadingBookStand && (
          <group
            position={[0, topThick / 2 + 0.085, dd * 0.16]}
            rotation={[-(Math.max(15, d.readingStandAngleDeg || 22) * Math.PI) / 180, 0, 0]}
          >
            <RoundedBox args={[Math.min(0.38, dw * 0.52), 0.012, 0.24]} radius={0.004} castShadow={!isXray}>
              <meshStandardMaterial color="#E2E8F0" roughness={0.85} transparent={isXray} opacity={isXray ? 0.35 : 1} />
            </RoundedBox>
            {/* Book retaining ledge */}
            <mesh position={[0, 0.014, -0.112]}>
              <boxGeometry args={[Math.min(0.38, dw * 0.52), 0.018, 0.012]} />
              <meshStandardMaterial color="#1B3BF5" roughness={0.6} />
            </mesh>
          </group>
        )}

        {/* Front Paper/Book Stopper Rail when desktop is tilted */}
        {d.deskTiltDeg > 0 && !hasCutout && !d.hasTactileAntiSlipLip && (
          <mesh position={[0, topThick / 2 + 0.005, -dd / 2 + 0.015]}>
            <boxGeometry args={[dw * 0.85, 0.009, 0.012]} />
            <meshStandardMaterial color={pal.edge} roughness={0.6} />
          </mesh>
        )}

        {/* Recessed Pencil Channel */}
        <mesh position={[0, topThick / 2 + 0.001, dd / 2 - 0.045]}>
          <boxGeometry args={[dw * 0.62, 0.003, 0.015]} />
          <meshStandardMaterial color={pal.edge} roughness={0.65} transparent={isXray} opacity={isXray ? 0.3 : 1} />
        </mesh>
      </group>
    </group>
  );
}
