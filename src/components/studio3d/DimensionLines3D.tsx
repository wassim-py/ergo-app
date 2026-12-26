'use client';

import React from 'react';
import { Html, Line } from '@react-three/drei';
import type { ComputedDimensionsMm, FurnitureType } from '@/lib/ergonomics/equations';

interface Props {
  dimensions: ComputedDimensionsMm;
  furnitureType: FurnitureType;
}

function DimTag({
  points,
  labelPos,
  text,
  color = '#1B3BF5',
}: {
  points: [number, number, number][];
  labelPos: [number, number, number];
  text: string;
  color?: string;
}) {
  return (
    <group>
      <Line points={points} color={color} lineWidth={1.5} />
      <Html position={labelPos} center>
        <div
          style={{
            background: 'rgba(255,255,255,0.94)',
            color: '#0D111D',
            border: `1px solid ${color}`,
            borderRadius: '5px',
            padding: '2px 6px',
            fontSize: '11px',
            fontWeight: 600,
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
          }}
        >
          {text}
        </div>
      </Html>
    </group>
  );
}

export function DimensionLines3D({ dimensions: d, furnitureType }: Props) {
  const sh = d.seatHeightMm / 1000;
  const sd = d.seatDepthMm / 1000;
  const sw = d.seatWidthMm / 1000;
  const dh = d.deskHeightMm / 1000;
  const dw = d.deskWidthMm / 1000;
  const dd = d.deskDepthMm / 1000;
  const utc = d.underDeskThighClearMm / 1000;

  const showChair = furnitureType !== 'TABLE' && !d.isWheelchairAccessible;
  const showDesk = furnitureType !== 'CHAIR' || d.isWheelchairAccessible;
  const deskZ = d.isWheelchairAccessible ? 0.34 : 0.36;

  return (
    <group>
      {showChair && (
        <>
          <DimTag
            points={[
              [sw / 2 + 0.14, 0, -0.08],
              [sw / 2 + 0.14, sh, -0.08],
            ]}
            labelPos={[sw / 2 + 0.22, sh / 2, -0.08]}
            text={`SH ${d.seatHeightMm}mm`}
            color="#0E7C5F"
          />
          <DimTag
            points={[
              [sw / 2 + 0.08, 0.01, -sd / 2],
              [sw / 2 + 0.08, 0.01, sd / 2],
            ]}
            labelPos={[sw / 2 + 0.26, 0.03, -sd / 2 - 0.08]}
            text={`SD ${d.seatDepthMm}mm`}
            color="#0E7C5F"
          />
        </>
      )}

      {showDesk && (
        <>
          <DimTag
            points={[
              [dw / 2 + 0.14, 0, deskZ],
              [dw / 2 + 0.14, dh, deskZ],
            ]}
            labelPos={[dw / 2 + 0.24, dh / 2, deskZ + 0.04]}
            text={
              d.adjustableHeightRangeMm
                ? `DH ${d.deskHeightMm}mm (${d.adjustableHeightRangeMm[0]}–${d.adjustableHeightRangeMm[1]})`
                : `DH ${d.deskHeightMm}mm`
            }
            color="#1B3BF5"
          />
          <DimTag
            points={[
              [-dw / 2, dh + 0.06, deskZ + dd / 2],
              [dw / 2, dh + 0.06, deskZ + dd / 2],
            ]}
            labelPos={[0, dh + 0.09, deskZ + dd / 2]}
            text={
              d.wheelchairAccessWidthMm
                ? `DW ${d.deskWidthMm}mm · Cw ${d.wheelchairAccessWidthMm}mm`
                : `DW ${d.deskWidthMm}mm`
            }
            color="#1B3BF5"
          />
          <DimTag
            points={[
              [-dw / 2 - 0.14, 0, deskZ],
              [-dw / 2 - 0.14, utc, deskZ],
            ]}
            labelPos={[-dw / 2 - 0.24, utc / 2, deskZ]}
            text={`UTC ${d.underDeskThighClearMm}mm`}
            color="#C93B14"
          />
          {d.isWheelchairAccessible && d.ergonomicCutoutWidthMm && d.ergonomicCutoutDepthMm && (
            <DimTag
              points={[
                [-d.ergonomicCutoutWidthMm / 2000, dh + 0.04, deskZ - dd / 2],
                [d.ergonomicCutoutWidthMm / 2000, dh + 0.04, deskZ - dd / 2],
              ]}
              labelPos={[0, dh + 0.09, deskZ - dd / 2 - 0.04]}
              text={`Cutout ${d.ergonomicCutoutWidthMm}×${d.ergonomicCutoutDepthMm}mm`}
              color="#0E7C5F"
            />
          )}
        </>
      )}
    </group>
  );
}
