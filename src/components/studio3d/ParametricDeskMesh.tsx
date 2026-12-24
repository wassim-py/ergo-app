'use client';

import React from 'react';
import { Edges, RoundedBox } from '@react-three/drei';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';
import { FINISH_PALETTES, type RenderMode, type TimberFinish } from './ParametricChairMesh';

interface Props {
  dimensions: ComputedDimensionsMm;
  furnitureType: FurnitureType;
  finish: TimberFinish;
  renderMode?: RenderMode;
  positionZ?: number;
}

export function ParametricDeskMesh({
  dimensions: d,
  furnitureType,
  finish,
  renderMode = 'STUDIO',
  positionZ = 0.36,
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
  const tiltRad = (d.deskTiltDeg * Math.PI) / 180;

  const isDouble = furnitureType === 'DOUBLE_DESK';
  const isIntegrated = furnitureType === 'SINGLE_DESK' || isDouble;
  const isXray = renderMode === 'XRAY';
  const isWire = renderMode === 'WIREFRAME';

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
      {/* Telescopic Steel Desk Legs with Chrome Inner Sleeves */}
      {[
        [-halfW, -halfD],
        [halfW, -halfD],
        [-halfW, halfD],
        [halfW, halfD],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]}>
          {/* Outer lower tube */}
          <RoundedBox args={[0.034, legH * 0.56, 0.034]} radius={0.006} position={[0, legH * 0.28, 0]} castShadow={!isXray}>
            <meshStandardMaterial {...frameProps} />
          </RoundedBox>
          {/* Inner brushed chrome telescopic sleeve */}
          <mesh position={[0, legH * 0.74, 0]} castShadow={!isXray}>
            <cylinderGeometry args={[0.012, 0.012, legH * 0.52, 14]} />
            <meshStandardMaterial
              color={isXray ? '#6382FF' : '#9AA3AA'}
              metalness={0.8}
              roughness={0.22}
              transparent={isXray}
              opacity={isXray ? 0.35 : 1}
              wireframe={isWire}
            />
          </mesh>
          {/* Adjustment Collar Ring */}
          <mesh position={[0, legH * 0.56, 0]}>
            <boxGeometry args={[0.04, 0.022, 0.04]} />
            <meshStandardMaterial color={d.isWheelchairAccessible ? '#1B3BF5' : '#0E7C5F'} roughness={0.45} wireframe={isWire} />
          </mesh>
        </group>
      ))}

      {/* Skid Foot Rails */}
      <RoundedBox args={[0.036, 0.024, halfD * 2 + 0.05]} radius={0.008} position={[-halfW, 0.012, 0]} castShadow={!isXray}>
        <meshStandardMaterial {...frameProps} />
      </RoundedBox>
      <RoundedBox args={[0.036, 0.024, halfD * 2 + 0.05]} radius={0.008} position={[halfW, 0.012, 0]} castShadow={!isXray}>
        <meshStandardMaterial {...frameProps} />
      </RoundedBox>

      {/* Rear Cross-Tie */}
      <mesh position={[0, legH * 0.64, halfD]} castShadow={!isXray}>
        <boxGeometry args={[halfW * 2, 0.028, 0.022]} />
        <meshStandardMaterial {...frameProps} />
      </mesh>

      {/* Side Satchel / Bag Hook */}
      <mesh position={[halfW + 0.024, dh - 0.09, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.005, 0.005, 0.032, 10]} />
        <meshStandardMaterial color="#E84C22" metalness={0.5} roughness={0.35} />
      </mesh>

      {/* Integrated Floor Tie Rails for Single/Double Desk */}
      {isIntegrated && (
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

      {/* ADHD Swinging Footrest Pendulum */}
      {d.hasSwingingFootrest && (
        <group position={[0, 0.13, -halfD + 0.04]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow={!isXray}>
            <cylinderGeometry args={[0.016, 0.016, dw * 0.72, 16]} />
            <meshStandardMaterial color="#E84C22" roughness={0.4} wireframe={isWire} />
          </mesh>
        </group>
      )}

      {/* Under-desk Book Shelf */}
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

      {/* Beveled Desktop Worktop */}
      <group position={[0, dh - topThick / 2, 0]} rotation={[tiltRad, 0, 0]}>
        <RoundedBox args={[dw, topThick, dd]} radius={0.008} smoothness={4} castShadow={!isXray} receiveShadow>
          <meshStandardMaterial {...woodProps} />
          {isXray && <Edges color="#1B3BF5" />}
        </RoundedBox>

        {d.isMatteHighContrast && (
          <mesh position={[0, 0.001, -dd / 2 + 0.006]}>
            <boxGeometry args={[dw, topThick + 0.002, 0.012]} />
            <meshStandardMaterial color="#1B3BF5" roughness={0.75} />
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
