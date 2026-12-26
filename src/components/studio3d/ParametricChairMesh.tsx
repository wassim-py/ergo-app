'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Edges, RoundedBox } from '@react-three/drei';
import type { ComputedDimensionsMm } from '@/lib/ergonomics/equations';

export type TimberFinish = 'BEECH' | 'OAK' | 'WALNUT' | 'WCAG_MATTE';
export type RenderMode = 'STUDIO' | 'XRAY' | 'WIREFRAME';

export const FINISH_PALETTES: Record<
  TimberFinish,
  { wood: string; frame: string; edge: string; roughness: number }
> = {
  BEECH: { wood: '#D6B084', frame: '#2C3338', edge: '#B98C5A', roughness: 0.5 },
  OAK: { wood: '#B07D4F', frame: '#1F2422', edge: '#8F5E34', roughness: 0.55 },
  WALNUT: { wood: '#6F4E37', frame: '#171A19', edge: '#543A28', roughness: 0.45 },
  WCAG_MATTE: { wood: '#F6F7FA', frame: '#0D111D', edge: '#1B3BF5', roughness: 0.9 },
};

interface Props {
  dimensions: ComputedDimensionsMm;
  finish: TimberFinish;
  renderMode?: RenderMode;
  positionZ?: number;
  positionX?: number;
  tierAccentHex?: string;
  steelTubeDiaMm?: number;
}

export function ParametricChairMesh({
  dimensions: d,
  finish,
  renderMode = 'STUDIO',
  positionZ = 0,
  positionX = 0,
  tierAccentHex = '#1B3BF5',
  steelTubeDiaMm = 28,
}: Props) {
  const pal = FINISH_PALETTES[finish];
  const sh = d.seatHeightMm / 1000;
  const sd = d.seatDepthMm / 1000;
  const sw = d.seatWidthMm / 1000;
  const bh = d.backrestHeightMm / 1000;
  const bw = d.backrestWidthMm / 1000;

  const seatTiltRad = (d.seatAngleDeg * Math.PI) / 180;
  const backTiltRad = ((d.backrestAngleDeg - 90) * Math.PI) / 180;
  const halfW = sw / 2 - 0.024;
  const halfD = sd / 2 - 0.028;
  const legH = Math.max(0.16, sh - 0.022);
  const tubeRadius = Math.max(0.009, Math.min(0.016, steelTubeDiaMm / 2400));

  const isXray = renderMode === 'XRAY';
  const isWire = renderMode === 'WIREFRAME';

  // Sculpted Waterfall Contoured Seat Pan Geometry
  const seatGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const t = 0.016;
    const rear = -sd * 0.48;
    const front = sd * 0.46;
    shape.moveTo(rear, 0.008);
    shape.quadraticCurveTo(0, -0.006, front - 0.02, 0.004);
    shape.quadraticCurveTo(front + 0.018, 0.004, front + 0.022, -0.036);
    shape.lineTo(front + 0.008, -0.04);
    shape.quadraticCurveTo(front, -t + 0.004, front - 0.024, -t + 0.004);
    shape.quadraticCurveTo(0, -t - 0.006, rear, -t + 0.008);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: sw,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 16,
    });
    geo.translate(0, 0, -sw / 2);
    geo.rotateY(-Math.PI / 2);
    return geo;
  }, [sd, sw]);

  // Continuous Bent-Steel Tubular Frame Rails (Left & Right)
  const { leftRailGeo, rightRailGeo, backSpineTubeGeo } = useMemo(() => {
    const makeSideRail = (xSign: number) => {
      const x = xSign * halfW;
      const pts = [
        new THREE.Vector3(x, 0.016, halfD),
        new THREE.Vector3(x, legH - 0.02, halfD - 0.015),
        new THREE.Vector3(x, legH, 0),
        new THREE.Vector3(x, legH, -halfD + 0.015),
        new THREE.Vector3(x, 0.016, -halfD - 0.01),
      ];
      return new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25),
        28,
        tubeRadius,
        12,
        false
      );
    };

    const backPts = [
      new THREE.Vector3(-bw / 3, 0, 0),
      new THREE.Vector3(-bw / 3, bh * 0.72, -0.012),
      new THREE.Vector3(0, bh * 0.78, -0.014),
      new THREE.Vector3(bw / 3, bh * 0.72, -0.012),
      new THREE.Vector3(bw / 3, 0, 0),
    ];
    return {
      leftRailGeo: makeSideRail(-1),
      rightRailGeo: makeSideRail(1),
      backSpineTubeGeo: new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(backPts, false, 'catmullrom', 0.25),
        24,
        tubeRadius * 0.85,
        12,
        false
      ),
    };
  }, [halfW, halfD, legH, bw, bh, tubeRadius]);

  const woodProps = {
    color: pal.wood,
    roughness: pal.roughness,
    metalness: 0.05,
    transparent: isXray,
    opacity: isXray ? 0.24 : 1,
    depthWrite: !isXray,
    wireframe: isWire,
  };

  const frameProps = {
    color: isXray ? '#6382FF' : pal.frame,
    metalness: isXray ? 0.1 : 0.65,
    roughness: 0.32,
    transparent: isXray,
    opacity: isXray ? 0.32 : 1,
    depthWrite: !isXray,
    wireframe: isWire,
  };

  const supportPadProps = {
    color: '#0E7C5F',
    roughness: 0.62,
    transparent: isXray,
    opacity: isXray ? 0.42 : 1,
    wireframe: isWire,
  };

  const armrestY = d.armrestHeightMm ? sh + d.armrestHeightMm / 1000 : null;

  return (
    <group position={[positionX, 0, positionZ]}>
      {/* Bent Tubular Steel Side Frames */}
      <mesh geometry={leftRailGeo} castShadow={!isXray} receiveShadow>
        <meshStandardMaterial {...frameProps} />
        {isXray && <Edges color="#6382FF" />}
      </mesh>
      <mesh geometry={rightRailGeo} castShadow={!isXray} receiveShadow>
        <meshStandardMaterial {...frameProps} />
        {isXray && <Edges color="#6382FF" />}
      </mesh>

      {/* Floor Glide Caps or Active/Wobble Elastomeric Glides (ADHD/ASD) */}
      {[
        [-halfW, halfD],
        [halfW, halfD],
        [-halfW, -halfD - 0.01],
        [halfW, -halfD - 0.01],
      ].map(([gx, gz], idx) => (
        <mesh key={idx} position={[gx, d.hasActiveWobbleSeat ? 0.014 : 0.01, gz]}>
          {d.hasActiveWobbleSeat ? (
            <sphereGeometry args={[0.02, 14, 14]} />
          ) : (
            <cylinderGeometry args={[0.015, 0.017, 0.02, 16]} />
          )}
          <meshStandardMaterial
            color={d.hasActiveWobbleSeat ? '#E84C22' : tierAccentHex}
            roughness={0.5}
            wireframe={isWire}
          />
        </mesh>
      ))}

      {/* ADHD Silent EPDM Foot Fidget Resistance Band across Front Chair Legs */}
      {d.hasFootFidgetBand && (
        <mesh position={[0, legH * 0.24, halfD - 0.005]}>
          <boxGeometry args={[halfW * 2, 0.026, 0.007]} />
          <meshStandardMaterial color="#0E7C5F" roughness={0.65} wireframe={isWire} />
        </mesh>
      )}

      {/* Lower Stretcher Bar */}
      <mesh position={[0, legH * 0.36, -halfD * 0.55]} rotation={[0, 0, Math.PI / 2]} castShadow={!isXray}>
        <cylinderGeometry args={[0.009, 0.009, halfW * 2, 12]} />
        <meshStandardMaterial {...frameProps} />
      </mesh>

      {/* Motor Support: Integrated Height & Angle-Adjustable Footrest Plate */}
      {d.hasAdjustableFootrest && (
        <group position={[0, Math.max(0.08, legH * 0.28), halfD + 0.075]}>
          <RoundedBox args={[sw * 0.88, 0.018, 0.13]} radius={0.005} rotation={[0.14, 0, 0]} castShadow={!isXray}>
            <meshStandardMaterial color={isXray ? '#6382FF' : '#334155'} roughness={0.6} transparent={isXray} opacity={isXray ? 0.4 : 1} wireframe={isWire} />
          </RoundedBox>
          {[-halfW * 0.82, halfW * 0.82].map((bx, i) => (
            <mesh key={i} position={[bx, 0.01, -0.055]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.009, 0.009, 0.11, 10]} />
              <meshStandardMaterial {...frameProps} />
            </mesh>
          ))}
        </group>
      )}

      {/* Motor Support: Height-Adjustable Supportive Armrests (180–240 mm) */}
      {armrestY !== null && (
        <group>
          {[-halfW - 0.022, halfW + 0.022].map((ax, i) => (
            <group key={i}>
              <mesh position={[ax, (sh + armrestY) / 2, -0.02]} castShadow={!isXray}>
                <cylinderGeometry args={[0.01, 0.01, Math.max(0.12, armrestY - sh), 10]} />
                <meshStandardMaterial {...frameProps} />
              </mesh>
              <RoundedBox
                args={[0.052, 0.026, sd * 0.72]}
                radius={0.01}
                position={[ax, armrestY, 0.01]}
                castShadow={!isXray}
              >
                <meshStandardMaterial {...supportPadProps} />
              </RoundedBox>
            </group>
          ))}
        </group>
      )}

      {/* Sculpted Waterfall Seat Shell */}
      <group position={[0, sh - 0.006, 0]} rotation={[seatTiltRad, 0, 0]}>
        <mesh geometry={seatGeo} castShadow={!isXray} receiveShadow>
          <meshStandardMaterial {...woodProps} />
          {isXray && <Edges color="#2FD4A4" />}
        </mesh>

        {/* Motor Support: Washable Pelvic Safety Stabilization Belt */}
        {d.hasSafetyHarness && (
          <RoundedBox args={[sw + 0.02, 0.022, 0.042]} radius={0.006} position={[0, 0.018, -sd * 0.16]}>
            <meshStandardMaterial color="#1B3BF5" roughness={0.6} transparent={isXray} opacity={isXray ? 0.45 : 1} />
          </RoundedBox>
        )}
      </group>

      {/* Contoured Backrest Uprights & Curved Shell */}
      <group position={[0, sh, -halfD + 0.005]} rotation={[-backTiltRad, 0, 0]}>
        <mesh geometry={backSpineTubeGeo} castShadow={!isXray}>
          <meshStandardMaterial {...frameProps} />
        </mesh>

        {/* Curved Molded Plywood Backrest Shell */}
        <RoundedBox
          args={[bw, Math.min(0.18, bh * 0.56), 0.022]}
          radius={0.009}
          smoothness={4}
          position={[0, bh - Math.min(0.09, bh * 0.28), 0.014]}
          castShadow={!isXray}
          receiveShadow
        >
          <meshStandardMaterial {...woodProps} />
          {isXray && <Edges color="#2FD4A4" />}
        </RoundedBox>

        {/* Optional Lumbar Bolster */}
        {d.lumbarBolsterHeightMm && (
          <RoundedBox
            args={[bw * 0.84, 0.1, 0.036]}
            radius={0.014}
            smoothness={4}
            position={[0, d.lumbarBolsterHeightMm / 1000, 0.026]}
          >
            <meshStandardMaterial {...supportPadProps} />
          </RoundedBox>
        )}

        {/* Motor Support: Bilateral Lateral Thoracic Support Pads */}
        {d.hasLateralThoracicSupport && (
          <group position={[0, bh * 0.68, 0.055]}>
            {[-bw / 2 - 0.01, bw / 2 + 0.01].map((lx, i) => (
              <RoundedBox
                key={i}
                args={[0.034, 0.13, 0.11]}
                radius={0.012}
                position={[lx, 0, 0]}
                castShadow={!isXray}
              >
                <meshStandardMaterial {...supportPadProps} />
              </RoundedBox>
            ))}
          </group>
        )}

        {/* Motor Support: Optional Contoured Headrest */}
        {d.hasHeadrest && (
          <group position={[0, bh + 0.02, 0.006]}>
            <mesh position={[0, 0.075, -0.006]}>
              <cylinderGeometry args={[0.009, 0.009, 0.15, 10]} />
              <meshStandardMaterial {...frameProps} />
            </mesh>
            <RoundedBox args={[bw * 0.56, 0.11, 0.044]} radius={0.018} position={[0, 0.16, 0.015]} castShadow={!isXray}>
              <meshStandardMaterial {...supportPadProps} />
            </RoundedBox>
          </group>
        )}
      </group>
    </group>
  );
}
