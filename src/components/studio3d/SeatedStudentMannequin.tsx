'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Line, RoundedBox } from '@react-three/drei';
import type { ComputedDimensionsMm } from '@/lib/ergonomics/equations';
import type { NormalizedStudentRecord } from '@/lib/anthropometry/validation';
import type { RenderMode } from './ParametricChairMesh';

export interface PostureMetrics {
  kneeAngleDeg: number;
  hipAngleDeg: number;
  elbowAngleDeg: number;
  footContactOk: boolean;
  thighClearanceMm: number;
  thighClearanceOk: boolean;
}

export function computePostureMetrics(
  student: NormalizedStudentRecord,
  dim: ComputedDimensionsMm
): PostureMetrics {
  const phMm = student.poplitealHeight * 10 + 20;
  const footContactOk = dim.seatHeightMm <= phMm + 12;

  const heightDiff = dim.seatHeightMm - phMm;
  const kneeAngleDeg = Math.round(Math.max(72, Math.min(125, 92 + heightDiff * 0.38)));
  const hipAngleDeg = Math.round(dim.backrestAngleDeg);

  const idealDesk = dim.seatHeightMm + student.sittingElbowHeight * 10 + 20;
  const deskDelta = dim.deskHeightMm - idealDesk;
  const elbowAngleDeg = Math.round(Math.max(65, Math.min(130, 92 - deskDelta * 0.35)));

  const thighClearanceMm = Math.round(
    dim.underDeskThighClearMm - (dim.seatHeightMm + student.thighThickness * 10)
  );
  const thighClearanceOk = thighClearanceMm >= 15;

  return {
    kneeAngleDeg,
    hipAngleDeg,
    elbowAngleDeg,
    footContactOk,
    thighClearanceMm,
    thighClearanceOk,
  };
}

function buildArcPoints(
  center: [number, number, number],
  radius: number,
  startRad: number,
  endRad: number,
  segments = 16
): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = startRad + ((endRad - startRad) * i) / segments;
    pts.push([center[0], center[1] + Math.sin(t) * radius, center[2] + Math.cos(t) * radius]);
  }
  return pts;
}

interface Props {
  student: NormalizedStudentRecord;
  dimensions: ComputedDimensionsMm;
  renderMode?: RenderMode;
  chairX?: number;
  chairZ?: number;
  deskZ?: number;
}

export function SeatedStudentMannequin({
  student,
  dimensions: d,
  renderMode = 'STUDIO',
  chairX = 0,
  chairZ = 0,
  deskZ = 0.36,
}: Props) {
  const metrics = computePostureMetrics(student, d);
  const isXray = renderMode === 'XRAY';
  const isWire = renderMode === 'WIREFRAME';

  const effectiveSeatMm =
    d.isWheelchairAccessible && d.wheelchairSeatHeightMm
      ? d.wheelchairSeatHeightMm
      : d.seatHeightMm;
  const sh = effectiveSeatMm / 1000;
  const dh = d.deskHeightMm / 1000;
  const bpl = student.buttockPoplitealLen / 100;
  const ph = student.poplitealHeight / 100;
  const ssh = student.sittingShoulderHeight / 100;
  const hipW = (student.hipBreadthSit / 100) * 0.42;
  const trunkTiltRad = ((d.backrestAngleDeg - 90) * Math.PI) / 180;

  const footY = d.isWheelchairAccessible
    ? 0.135
    : metrics.footContactOk
    ? 0.022
    : Math.max(0.022, sh - ph);
  const kneeZ = bpl * 0.85;
  const hipY = sh + 0.048;
  const hipZ = -bpl * 0.14;

  const kneeRingColor = metrics.footContactOk ? '#0E7C5F' : '#B91C1C';
  const thighRingColor = metrics.thighClearanceOk ? '#0E7C5F' : '#B91C1C';
  const elbowRingColor =
    metrics.elbowAngleDeg >= 80 && metrics.elbowAngleDeg <= 105 ? '#0E7C5F' : '#E84C22';

  const shoulderY = hipY + Math.cos(trunkTiltRad) * ssh;
  const shoulderZ = hipZ - Math.sin(trunkTiltRad) * ssh;
  const elbowY = sh + student.sittingElbowHeight / 100;
  const elbowZ = shoulderZ + 0.065;
  const handY = dh + 0.018;
  const handZ = deskZ - 0.06;

  // Anatomical Spine S-Curve (highlighted in X-Ray mode)
  const spinePoints = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, hipY + 0.02, hipZ - 0.02),
      new THREE.Vector3(0, hipY + ssh * 0.34, hipZ - 0.005),
      new THREE.Vector3(0, hipY + ssh * 0.7, hipZ - Math.sin(trunkTiltRad) * ssh * 0.7 - 0.03),
      new THREE.Vector3(0, shoulderY + 0.02, shoulderZ - 0.01),
    ]);
    return curve.getPoints(18).map((p) => [p.x, p.y, p.z] as [number, number, number]);
  }, [hipY, hipZ, ssh, shoulderY, shoulderZ, trunkTiltRad]);

  const kneeArc = useMemo(
    () => buildArcPoints([hipW * 0.65, hipY, kneeZ], 0.09, -Math.PI / 2, Math.PI),
    [hipW, hipY, kneeZ]
  );

  const elbowArc = useMemo(
    () => buildArcPoints([hipW * 1.28, elbowY, elbowZ], 0.08, 0, Math.PI / 2),
    [hipW, elbowY, elbowZ]
  );

  const bodyOpacity = isXray ? 0.38 : 1;
  const bodyColor = isXray ? '#9CC4EE' : '#26394D';
  const skinColor = isXray ? '#D9E8F6' : '#DFB492';

  return (
    <group position={[chairX, 0, chairZ]}>
      {/* Sculpted Pelvis */}
      <RoundedBox args={[hipW * 1.9, 0.092, 0.14]} radius={0.035} position={[0, hipY, hipZ]} castShadow={!isXray}>
        <meshStandardMaterial color="#27323D" roughness={0.68} transparent={isXray} opacity={bodyOpacity} wireframe={isWire} />
      </RoundedBox>

      {/* Legs, Knees & Shoes */}
      {[-hipW * 0.52, hipW * 0.52].map((lx, i) => (
        <group key={i}>
          <mesh position={[lx, hipY, (hipZ + kneeZ) / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow={!isXray}>
            <cylinderGeometry args={[0.046, 0.038, bpl * 0.92, 16]} />
            <meshStandardMaterial color="#27323D" roughness={0.68} transparent={isXray} opacity={bodyOpacity} wireframe={isWire} />
          </mesh>
          <mesh position={[lx, hipY, kneeZ]}>
            <sphereGeometry args={[0.041, 16, 16]} />
            <meshStandardMaterial color={kneeRingColor} roughness={0.35} />
          </mesh>
          <mesh position={[lx, (hipY + footY) / 2, kneeZ]} castShadow={!isXray}>
            <cylinderGeometry args={[0.035, 0.026, Math.max(0.15, hipY - footY), 16]} />
            <meshStandardMaterial color="#27323D" roughness={0.68} transparent={isXray} opacity={bodyOpacity} wireframe={isWire} />
          </mesh>
          <RoundedBox args={[0.074, 0.038, 0.165]} radius={0.012} position={[lx, footY, kneeZ + 0.048]} castShadow={!isXray}>
            <meshStandardMaterial color="#181C1B" roughness={0.75} transparent={isXray} opacity={bodyOpacity} wireframe={isWire} />
          </RoundedBox>
        </group>
      ))}

      {/* Sculpted Torso, Neck & Head */}
      <group position={[0, hipY, hipZ]} rotation={[-trunkTiltRad, 0, 0]}>
        <RoundedBox
          args={[hipW * 1.95, ssh * 0.96, 0.13]}
          radius={0.045}
          smoothness={4}
          position={[0, ssh * 0.48, 0]}
          castShadow={!isXray}
        >
          <meshStandardMaterial color={bodyColor} roughness={0.58} transparent={isXray} opacity={isXray ? 0.28 : 1} wireframe={isWire} />
        </RoundedBox>
        <mesh position={[0, ssh + 0.04, 0.008]}>
          <cylinderGeometry args={[0.03, 0.035, 0.065, 14]} />
          <meshStandardMaterial color={skinColor} roughness={0.55} transparent={isXray} opacity={bodyOpacity} wireframe={isWire} />
        </mesh>
        <mesh position={[0, ssh + 0.14, 0.016]} castShadow={!isXray}>
          <sphereGeometry args={[0.076, 20, 20]} />
          <meshStandardMaterial color={skinColor} roughness={0.55} transparent={isXray} opacity={bodyOpacity} wireframe={isWire} />
        </mesh>
      </group>

      {/* Articulated Arms & Hands */}
      {[-hipW * 1.12, hipW * 1.12].map((ax, i) => (
        <group key={i}>
          <mesh position={[ax, (shoulderY + elbowY) / 2, (shoulderZ + elbowZ) / 2]} castShadow={!isXray}>
            <cylinderGeometry args={[0.028, 0.024, Math.max(0.12, shoulderY - elbowY), 14]} />
            <meshStandardMaterial color={bodyColor} roughness={0.6} transparent={isXray} opacity={bodyOpacity} wireframe={isWire} />
          </mesh>
          <mesh position={[ax, elbowY, elbowZ]}>
            <sphereGeometry args={[0.029, 14, 14]} />
            <meshStandardMaterial color={elbowRingColor} roughness={0.35} />
          </mesh>
          <mesh
            position={[ax, (elbowY + handY) / 2, (elbowZ + handZ) / 2]}
            rotation={[Math.PI / 2 - 0.12, 0, 0]}
            castShadow={!isXray}
          >
            <cylinderGeometry args={[0.022, 0.018, Math.max(0.18, handZ - elbowZ), 14]} />
            <meshStandardMaterial color={skinColor} roughness={0.55} transparent={isXray} opacity={bodyOpacity} wireframe={isWire} />
          </mesh>
          <mesh position={[ax, handY, handZ]}>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.55} transparent={isXray} opacity={bodyOpacity} />
          </mesh>
        </group>
      ))}

      {/* Glowing Anatomical Spine Alignment Arc */}
      <Line
        points={spinePoints}
        color={isXray ? '#2FD4A4' : '#0E7C5F'}
        lineWidth={isXray ? 3.5 : 2}
      />
      {isXray &&
        spinePoints
          .filter((_, idx) => idx % 3 === 0)
          .map((pt, idx) => (
            <mesh key={idx} position={pt}>
              <sphereGeometry args={[0.015, 10, 10]} />
              <meshStandardMaterial color="#2FD4A4" emissive="#0E7C5F" emissiveIntensity={0.6} />
            </mesh>
          ))}

      {/* 3D Biomechanical Protractor Arcs (Knee & Elbow) */}
      <Line points={kneeArc} color={kneeRingColor} lineWidth={2} />
      <Line points={elbowArc} color={elbowRingColor} lineWidth={2} />

      {/* Under-Desk Thigh Clearance Indicator Segment */}
      <Line
        points={[
          [0, sh + student.thighThickness / 100, kneeZ - 0.04],
          [0, d.underDeskThighClearMm / 1000, kneeZ - 0.04],
        ]}
        color={thighRingColor}
        lineWidth={2.5}
      />
    </group>
  );
}
