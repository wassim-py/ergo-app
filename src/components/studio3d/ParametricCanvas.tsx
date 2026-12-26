'use client';

import React, { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';
import type { NormalizedStudentRecord } from '@/lib/anthropometry/validation';
import {
  ParametricChairMesh,
  type RenderMode,
  type TimberFinish,
} from './ParametricChairMesh';
import { ParametricDeskMesh } from './ParametricDeskMesh';
import { ParametricWheelchairMesh } from './ParametricWheelchairMesh';
import { SeatedStudentMannequin } from './SeatedStudentMannequin';
import { DimensionLines3D } from './DimensionLines3D';

export type CameraPreset = 'PERSPECTIVE' | 'SIDE' | 'FRONT' | 'TOP';

function CameraController({
  preset,
  autoRotate = false,
}: {
  preset: CameraPreset;
  autoRotate?: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const target: [number, number, number] = [0, 0.42, 0.16];
    if (preset === 'PERSPECTIVE') {
      camera.position.set(1.55, 1.15, 1.66);
    } else if (preset === 'SIDE') {
      camera.position.set(1.9, 0.54, 0.16);
    } else if (preset === 'FRONT') {
      camera.position.set(0, 0.68, -1.8);
    } else if (preset === 'TOP') {
      camera.position.set(0, 2.25, 0.16);
    }
    camera.lookAt(...target);
    if (controlsRef.current) {
      controlsRef.current.target.set(...target);
      controlsRef.current.update();
    }
  }, [preset, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      autoRotate={autoRotate}
      autoRotateSpeed={0.9}
      enableDamping
      dampingFactor={0.08}
      minDistance={0.8}
      maxDistance={4.2}
      maxPolarAngle={Math.PI / 2 - 0.02}
    />
  );
}

interface Props {
  dimensions: ComputedDimensionsMm;
  furnitureType: FurnitureType;
  finish: TimberFinish;
  renderMode?: RenderMode;
  cameraPreset: CameraPreset;
  showDimensions: boolean;
  showMannequin: boolean;
  mannequinStudent: NormalizedStudentRecord;
  tierAccentHex?: string;
  autoRotate?: boolean;
  darkStage?: boolean;
  steelTubeDiaMm?: number;
}

export default function ParametricCanvas({
  dimensions,
  furnitureType,
  finish,
  renderMode = 'STUDIO',
  cameraPreset,
  showDimensions,
  showMannequin,
  mannequinStudent,
  tierAccentHex = '#1B3BF5',
  autoRotate = false,
  darkStage = false,
  steelTubeDiaMm = 28,
}: Props) {
  const isDouble = furnitureType === 'DOUBLE_DESK';
  const isWheelchair = dimensions.isWheelchairAccessible;
  const showChair = furnitureType !== 'TABLE';
  const showDesk = furnitureType !== 'CHAIR' || isWheelchair;
  const deskZ = showChair || isWheelchair ? (isWheelchair ? 0.34 : 0.36) : 0;

  const isTechStage = darkStage || renderMode === 'XRAY' || renderMode === 'WIREFRAME';
  const stageBg = isTechStage ? '#0A0D14' : '#ECEFF5';

  return (
    <div className="relative h-full w-full min-h-[380px] overflow-hidden">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [1.55, 1.15, 1.66], fov: 42 }}
        gl={{ preserveDrawingBuffer: true }}
      >
        <color attach="background" args={[stageBg]} />
        <hemisphereLight args={['#FFFFFF', isTechStage ? '#141B2D' : '#CBD3E1', 0.65]} />
        <directionalLight
          position={[3.2, 5.4, 2.8]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-3.2, 2.4, -2.5]} intensity={0.45} color="#A6C8FF" />
        <pointLight position={[0, 1.6, 1.4]} intensity={0.35} color="#FFF5E4" />

        <CameraController preset={cameraPreset} autoRotate={autoRotate} />

        <Grid
          infiniteGrid
          fadeDistance={6.5}
          cellSize={0.1}
          sectionSize={0.5}
          cellColor={isTechStage ? '#1F2942' : '#C7D0E0'}
          sectionColor={isTechStage ? '#364878' : '#96A5C2'}
        />

        <ContactShadows
          position={[0, 0.001, 0.16]}
          opacity={isTechStage ? 0.5 : 0.32}
          scale={3.6}
          blur={1.8}
        />

        {isWheelchair && (
          <ParametricWheelchairMesh
            dimensions={dimensions}
            renderMode={renderMode}
            positionZ={-0.08}
          />
        )}

        {!isWheelchair && showChair && !isDouble && (
          <ParametricChairMesh
            dimensions={dimensions}
            finish={finish}
            renderMode={renderMode}
            positionZ={0}
            tierAccentHex={tierAccentHex}
            steelTubeDiaMm={steelTubeDiaMm}
          />
        )}

        {!isWheelchair && showChair && isDouble && (
          <>
            <ParametricChairMesh
              dimensions={dimensions}
              finish={finish}
              renderMode={renderMode}
              positionX={-dimensions.deskWidthMm / 4000}
              positionZ={0}
              tierAccentHex={tierAccentHex}
              steelTubeDiaMm={steelTubeDiaMm}
            />
            <ParametricChairMesh
              dimensions={dimensions}
              finish={finish}
              renderMode={renderMode}
              positionX={dimensions.deskWidthMm / 4000}
              positionZ={0}
              tierAccentHex={tierAccentHex}
              steelTubeDiaMm={steelTubeDiaMm}
            />
          </>
        )}

        {showDesk && (
          <ParametricDeskMesh
            dimensions={dimensions}
            furnitureType={furnitureType}
            finish={finish}
            renderMode={renderMode}
            positionZ={deskZ}
            steelTubeDiaMm={steelTubeDiaMm}
          />
        )}

        {showMannequin && (
          <SeatedStudentMannequin
            student={mannequinStudent}
            dimensions={dimensions}
            renderMode={renderMode}
            chairX={!isWheelchair && isDouble ? -dimensions.deskWidthMm / 4000 : 0}
            chairZ={isWheelchair ? -0.06 : 0}
            deskZ={deskZ}
          />
        )}

        {showDimensions && (
          <DimensionLines3D dimensions={dimensions} furnitureType={furnitureType} />
        )}
      </Canvas>
    </div>
  );
}
