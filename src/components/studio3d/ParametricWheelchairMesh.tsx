'use client';

import React from 'react';
import { Edges, RoundedBox } from '@react-three/drei';
import type { ComputedDimensionsMm } from '@/lib/ergonomics/equations';
import type { RenderMode } from './ParametricChairMesh';

interface Props {
  dimensions: ComputedDimensionsMm;
  renderMode?: RenderMode;
  positionZ?: number;
  positionX?: number;
}

/**
 * Parametric 3D Wheelchair mesh aligned with ADA / UNESCO / UNICEF inclusive
 * school workstation dimensions (seat height, armrest height, overall width).
 */
export function ParametricWheelchairMesh({
  dimensions: d,
  renderMode = 'STUDIO',
  positionZ = -0.06,
  positionX = 0,
}: Props) {
  const isXray = renderMode === 'XRAY';
  const isWire = renderMode === 'WIREFRAME';

  const seatH = (d.wheelchairSeatHeightMm ?? 480) / 1000;
  const armH = (d.wheelchairArmrestHeightMm ?? 680) / 1000;
  const totalW = (d.wheelchairWidthMm ?? 650) / 1000;
  const seatW = Math.max(0.36, totalW - 0.14);
  const seatD = 0.42;
  const wheelR = 0.28;
  const halfFrameW = seatW / 2 + 0.025;
  const wheelX = totalW / 2 - 0.02;

  const frameProps = {
    color: isXray ? '#6382FF' : '#243042',
    metalness: isXray ? 0.1 : 0.72,
    roughness: 0.28,
    transparent: isXray,
    opacity: isXray ? 0.34 : 1,
    depthWrite: !isXray,
    wireframe: isWire,
  };

  const cushionProps = {
    color: isXray ? '#2FD4A4' : '#1E3A5F',
    roughness: 0.72,
    metalness: 0.04,
    transparent: isXray,
    opacity: isXray ? 0.28 : 1,
    depthWrite: !isXray,
    wireframe: isWire,
  };

  const tireProps = {
    color: isXray ? '#6382FF' : '#16191F',
    roughness: 0.82,
    metalness: 0.05,
    transparent: isXray,
    opacity: isXray ? 0.35 : 1,
    wireframe: isWire,
  };

  const chromeProps = {
    color: isXray ? '#9CC4EE' : '#B8C4D4',
    metalness: 0.85,
    roughness: 0.2,
    transparent: isXray,
    opacity: isXray ? 0.4 : 1,
    wireframe: isWire,
  };

  const spokeAngles = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4);

  return (
    <group position={[positionX, 0, positionZ]}>
      {/* Main Rear Drive Wheels + Handrims + Spokes (Left & Right) */}
      {[-wheelX, wheelX].map((wx, sideIdx) => {
        const rimOffset = sideIdx === 0 ? -0.028 : 0.028;
        return (
          <group key={sideIdx} position={[wx, wheelR, -0.06]}>
            {/* Outer Pneumatic Tire */}
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow={!isXray}>
              <torusGeometry args={[wheelR - 0.014, 0.016, 12, 32]} />
              <meshStandardMaterial {...tireProps} />
            </mesh>
            {/* Chrome Handrim */}
            <mesh position={[rimOffset, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[wheelR - 0.048, 0.007, 10, 28]} />
              <meshStandardMaterial {...chromeProps} />
            </mesh>
            {/* Center Hub */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.026, 0.026, 0.045, 16]} />
              <meshStandardMaterial {...chromeProps} />
            </mesh>
            {/* Spokes */}
            {spokeAngles.map((ang, sIdx) => (
              <mesh key={sIdx} rotation={[ang, 0, 0]}>
                <cylinderGeometry args={[0.003, 0.003, (wheelR - 0.025) * 2, 6]} />
                <meshStandardMaterial {...chromeProps} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Front Swivel Casters + Forks */}
      {[-halfFrameW, halfFrameW].map((cx, i) => (
        <group key={i} position={[cx, 0.075, seatD / 2 + 0.04]}>
          <mesh rotation={[0, Math.PI / 2, 0]} castShadow={!isXray}>
            <torusGeometry args={[0.062, 0.014, 10, 20]} />
            <meshStandardMaterial {...tireProps} />
          </mesh>
          <mesh position={[0, 0.08, -0.015]}>
            <cylinderGeometry args={[0.011, 0.011, 0.16, 10]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
        </group>
      ))}

      {/* Side Tubular Chassis Rails, Back Posts & Push Handles */}
      {[-halfFrameW, halfFrameW].map((fx, i) => (
        <group key={i}>
          {/* Lower horizontal side bar */}
          <mesh position={[fx, wheelR, 0.04]} rotation={[Math.PI / 2, 0, 0]} castShadow={!isXray}>
            <cylinderGeometry args={[0.013, 0.013, seatD + 0.08, 12]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
          {/* Upper seat rail */}
          <mesh position={[fx, seatH - 0.025, 0.01]} rotation={[Math.PI / 2, 0, 0]} castShadow={!isXray}>
            <cylinderGeometry args={[0.013, 0.013, seatD, 12]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
          {/* Front vertical leg down to caster */}
          <mesh position={[fx, (seatH + 0.15) / 2, seatD / 2 + 0.02]} castShadow={!isXray}>
            <cylinderGeometry args={[0.013, 0.013, Math.max(0.18, seatH - 0.16), 12]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
          {/* Rear vertical backrest post + push handle */}
          <mesh position={[fx, seatH + 0.2, -seatD / 2 + 0.01]} castShadow={!isXray}>
            <cylinderGeometry args={[0.013, 0.013, 0.44, 12]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
          <mesh
            position={[fx, seatH + 0.42, -seatD / 2 - 0.045]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.015, 0.015, 0.11, 10]} />
            <meshStandardMaterial color="#111622" roughness={0.8} wireframe={isWire} />
          </mesh>

          {/* Armrest Uprights & Padded Armrest at Measured Armrest Height */}
          <mesh position={[fx, (seatH + armH) / 2, seatD * 0.25]}>
            <cylinderGeometry args={[0.01, 0.01, Math.max(0.1, armH - seatH), 10]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
          <mesh position={[fx, (seatH + armH) / 2, -seatD * 0.36]}>
            <cylinderGeometry args={[0.01, 0.01, Math.max(0.1, armH - seatH), 10]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
          <RoundedBox
            args={[0.048, 0.028, seatD * 0.78]}
            radius={0.01}
            position={[fx, armH, -0.02]}
            castShadow={!isXray}
          >
            <meshStandardMaterial color={isXray ? '#2FD4A4' : '#182230'} roughness={0.65} transparent={isXray} opacity={isXray ? 0.4 : 1} wireframe={isWire} />
          </RoundedBox>

          {/* Front Footrest Hangar + Textured Footplate */}
          <mesh
            position={[fx * 0.85, 0.21, seatD / 2 + 0.08]}
            rotation={[-0.35, 0, 0]}
          >
            <cylinderGeometry args={[0.01, 0.01, 0.22, 10]} />
            <meshStandardMaterial {...frameProps} />
          </mesh>
          <RoundedBox
            args={[0.12, 0.016, 0.14]}
            radius={0.004}
            position={[fx * 0.56, 0.11, seatD / 2 + 0.13]}
          >
            <meshStandardMaterial {...frameProps} />
          </RoundedBox>
        </group>
      ))}

      {/* Under-Seat X Cross-Brace */}
      <mesh position={[0, wheelR + 0.02, -0.02]} rotation={[0, 0, 0.52]}>
        <cylinderGeometry args={[0.01, 0.01, seatW * 1.05, 10]} />
        <meshStandardMaterial {...chromeProps} />
      </mesh>
      <mesh position={[0, wheelR + 0.02, -0.02]} rotation={[0, 0, -0.52]}>
        <cylinderGeometry args={[0.01, 0.01, seatW * 1.05, 10]} />
        <meshStandardMaterial {...chromeProps} />
      </mesh>

      {/* Contoured Wheelchair Seat Cushion */}
      <RoundedBox
        args={[seatW, 0.044, seatD]}
        radius={0.014}
        position={[0, seatH, 0.01]}
        castShadow={!isXray}
        receiveShadow
      >
        <meshStandardMaterial {...cushionProps} />
        {isXray && <Edges color="#2FD4A4" />}
      </RoundedBox>

      {/* Ergonomic Padded Backrest Sling */}
      <RoundedBox
        args={[seatW, 0.36, 0.032]}
        radius={0.012}
        position={[0, seatH + 0.21, -seatD / 2 + 0.015]}
        castShadow={!isXray}
      >
        <meshStandardMaterial {...cushionProps} />
        {isXray && <Edges color="#2FD4A4" />}
      </RoundedBox>
    </group>
  );
}
