/* ═══════════════════════════════════════════════════════════════
   Buildings.jsx — CP colonnaded blocks + context skyline
   ═══════════════════════════════════════════════════════════════ */

import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import useStore from '../store/useStore';
import {
  BUILDING_HEIGHT,
  COLONNADE_HEIGHT,
  COLUMN_RADIUS,
  COLUMN_SPACING,
  NUM_RADIAL_ROADS,
} from '../config/constants';

const IVORY = '#f5f0e8';
const PARAPET_COLOR = '#e8e0d0';
const RADIAL_GAP_DEG = 14;

function generateRadialBlocks(innerR, outerR) {
  const blockSpan = (Math.PI * 2) / NUM_RADIAL_ROADS;
  const gap = THREE.MathUtils.degToRad(RADIAL_GAP_DEG);

  return Array.from({ length: NUM_RADIAL_ROADS }, (_, i) => ({
    innerR,
    outerR,
    startAngle: i * blockSpan + gap / 2,
    arcAngle: blockSpan - gap,
  }));
}

/* ═══════════════════════════════════════════════════════════════
   Arc-shaped building block via ExtrudeGeometry
   ═══════════════════════════════════════════════════════════════ */
function ArcBlock({ innerR, outerR, startAngle, arcAngle, height, colonnadeH = COLONNADE_HEIGHT, hologramMode }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const segs = 48;

    // Outer arc (CW)
    for (let i = 0; i <= segs; i++) {
      const a = startAngle + (i / segs) * arcAngle;
      const x = Math.cos(a) * outerR;
      const y = Math.sin(a) * outerR;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    // Inner arc (CCW — back)
    for (let i = segs; i >= 0; i--) {
      const a = startAngle + (i / segs) * arcAngle;
      shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    shape.closePath();

    const extrudeSettings = { depth: height, bevelEnabled: false };
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    // Rotate so extrude goes along Y
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [innerR, outerR, startAngle, arcAngle, height]);

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      {hologramMode ? (
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.3} />
      ) : (
        <meshStandardMaterial color={IVORY} roughness={0.7} metalness={0.05} />
      )}
    </mesh>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Parapet — thin strip on top of the block
   ═══════════════════════════════════════════════════════════════ */
function Parapet({ innerR, outerR, startAngle, arcAngle, height, hologramMode }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const segs = 48;

    for (let i = 0; i <= segs; i++) {
      const a = startAngle + (i / segs) * arcAngle;
      const x = Math.cos(a) * (outerR + 0.1);
      const y = Math.sin(a) * (outerR + 0.1);
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const a = startAngle + (i / segs) * arcAngle;
      shape.lineTo(Math.cos(a) * (innerR - 0.1), Math.sin(a) * (innerR - 0.1));
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, height, 0);
    return geo;
  }, [innerR, outerR, startAngle, arcAngle, height]);

  return (
    <mesh geometry={geometry} castShadow>
      {hologramMode ? (
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.4} />
      ) : (
        <meshStandardMaterial color={PARAPET_COLOR} roughness={0.75} metalness={0.02} />
      )}
    </mesh>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Colonnade — instanced columns along the inner curved face
   ═══════════════════════════════════════════════════════════════ */
function Colonnade({ radius, startAngle, arcAngle, colHeight = COLONNADE_HEIGHT, hologramMode }) {
  const ref = useRef();
  const arcLen = radius * arcAngle;
  const count = Math.max(2, Math.floor(arcLen / COLUMN_SPACING));

  const colGeo = useMemo(
    () => new THREE.CylinderGeometry(COLUMN_RADIUS, COLUMN_RADIUS, colHeight, 12),
    [colHeight]
  );

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = startAngle + (i / (count - 1)) * arcAngle;
      dummy.position.set(
        Math.cos(a) * radius,
        colHeight / 2,
        Math.sin(a) * radius
      );
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count, startAngle, arcAngle, radius, colHeight]);

  return (
    <instancedMesh ref={ref} args={[colGeo, null, count]} castShadow receiveShadow>
      {hologramMode ? (
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.5} />
      ) : (
        <meshStandardMaterial color={IVORY} roughness={0.55} metalness={0.05} />
      )}
    </instancedMesh>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Arch openings between columns (decorative archivolts)
   ═══════════════════════════════════════════════════════════════ */
function ArchBand({ radius, startAngle, arcAngle, colHeight = COLONNADE_HEIGHT, hologramMode }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const segs = 48;
    const outerR = radius + 0.15;
    const innerR = radius - 0.15;

    for (let i = 0; i <= segs; i++) {
      const a = startAngle + (i / segs) * arcAngle;
      if (i === 0) shape.moveTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
      else shape.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
    }
    for (let i = segs; i >= 0; i--) {
      const a = startAngle + (i / segs) * arcAngle;
      shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, colHeight, 0);
    return geo;
  }, [radius, startAngle, arcAngle, colHeight]);

  return (
    <mesh geometry={geometry}>
      {hologramMode ? (
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.4} />
      ) : (
        <meshStandardMaterial color={PARAPET_COLOR} roughness={0.65} metalness={0.03} />
      )}
    </mesh>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Inner-circle building blocks (6 blocks)
   ═══════════════════════════════════════════════════════════════ */
function InnerCircleBlocks({ hologramMode }) {
  const blocks = useMemo(() => {
    const innerR = 205;
    const outerR = 250;
    return generateRadialBlocks(innerR, outerR);
  }, []);

  return (
    <group name="inner-circle-blocks">
      {blocks.map((b, i) => (
        <group key={`inner-${i}`}>
          <ArcBlock
            innerR={b.innerR}
            outerR={b.outerR}
            startAngle={b.startAngle}
            arcAngle={b.arcAngle}
            height={BUILDING_HEIGHT}
            hologramMode={hologramMode}
          />
          <Parapet
            innerR={b.innerR}
            outerR={b.outerR}
            startAngle={b.startAngle}
            arcAngle={b.arcAngle}
            height={BUILDING_HEIGHT}
            hologramMode={hologramMode}
          />
          <Colonnade
            radius={b.innerR}
            startAngle={b.startAngle}
            arcAngle={b.arcAngle}
            colHeight={COLONNADE_HEIGHT}
            hologramMode={hologramMode}
          />
          <ArchBand
            radius={b.innerR}
            startAngle={b.startAngle}
            arcAngle={b.arcAngle}
            colHeight={COLONNADE_HEIGHT}
            hologramMode={hologramMode}
          />
        </group>
      ))}
    </group>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Outer-circle building blocks (8 blocks)
   ═══════════════════════════════════════════════════════════════ */
function OuterCircleBlocks({ hologramMode }) {
  const blocks = useMemo(() => {
    const innerR = 295;
    const outerR = 354;
    return generateRadialBlocks(innerR, outerR);
  }, []);

  return (
    <group name="outer-circle-blocks">
      {blocks.map((b, i) => (
        <group key={`outer-${i}`}>
          <ArcBlock
            innerR={b.innerR}
            outerR={b.outerR}
            startAngle={b.startAngle}
            arcAngle={b.arcAngle}
            height={BUILDING_HEIGHT}
            hologramMode={hologramMode}
          />
          <Parapet
            innerR={b.innerR}
            outerR={b.outerR}
            startAngle={b.startAngle}
            arcAngle={b.arcAngle}
            height={BUILDING_HEIGHT}
            hologramMode={hologramMode}
          />
          <Colonnade
            radius={b.innerR}
            startAngle={b.startAngle}
            arcAngle={b.arcAngle}
            colHeight={6}
            hologramMode={hologramMode}
          />
          <ArchBand
            radius={b.innerR}
            startAngle={b.startAngle}
            arcAngle={b.arcAngle}
            colHeight={6}
            hologramMode={hologramMode}
          />
        </group>
      ))}
    </group>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Context buildings — random towers beyond r=420m
   ═══════════════════════════════════════════════════════════════ */
const CONTEXT_COLORS = [
  '#667788', '#778899', '#6a7a8a', '#7a8899', '#5a6a7a',
  '#8a8a8a', '#6b7b8b', '#7b8b9b', '#5c6c7c', '#8b8b9b',
];

function ContextBuildings({ hologramMode }) {
  const timeOfDay = useStore((s) => s.timeOfDay);

  const buildings = useMemo(() => {
    const seed = 42;
    const rng = (function mulberry32(a) {
      return function () {
        let t = (a += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    })(seed);

    const items = [];
    for (let i = 0; i < 35; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = 420 + rng() * 250;
      const width = 15 + rng() * 35;
      const depth = 15 + rng() * 30;
      const height = 15 + rng() * 45;
      const colorIdx = Math.floor(rng() * CONTEXT_COLORS.length);
      const hasWindowGlow = rng() > 0.4;

      items.push({
        position: [Math.cos(angle) * dist, height / 2, Math.sin(angle) * dist],
        size: [width, height, depth],
        color: CONTEXT_COLORS[colorIdx],
        rotation: angle + rng() * 0.4,
        hasWindowGlow,
      });
    }
    return items;
  }, []);

  // Calculate intensity based on timeOfDay smoothly
  // Peak glow at night (e.g. 0-5 and 19-24), 0 during day (7-17)
  let intensity = 0;
  if (timeOfDay <= 6) {
    intensity = 0.15;
  } else if (timeOfDay > 6 && timeOfDay < 7) {
    intensity = 0.15 * (1 - (timeOfDay - 6));
  } else if (timeOfDay >= 18 && timeOfDay < 19) {
    intensity = 0.15 * (timeOfDay - 18);
  } else if (timeOfDay >= 19) {
    intensity = 0.15;
  }

  return (
    <group name="context-buildings">
      {buildings.map((b, i) => (
        <mesh
          key={i}
          position={b.position}
          rotation={[0, b.rotation, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={b.size} />
          {hologramMode ? (
            <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.2} />
          ) : (
            <meshStandardMaterial
              color={b.color}
              roughness={0.8}
              metalness={0.15}
              emissive={b.hasWindowGlow ? '#ffcc66' : '#000000'}
              emissiveIntensity={b.hasWindowGlow ? intensity : 0}
            />
          )}
        </mesh>
      ))}
    </group>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main Buildings export
   ═══════════════════════════════════════════════════════════════ */
export default function Buildings() {
  const hologramMode = useStore((s) => s.hologramMode);

  return (
    <group name="buildings">
      <InnerCircleBlocks hologramMode={hologramMode} />
      <OuterCircleBlocks hologramMode={hologramMode} />
      <ContextBuildings hologramMode={hologramMode} />
    </group>
  );
}
