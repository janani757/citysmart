/* ═══════════════════════════════════════════════════════════════
   StreetFurniture.jsx — Streetlights, traffic signal poles, signs
   ═══════════════════════════════════════════════════════════════ */

import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import useStore from '../store/useStore';
import {
  CENTRAL_PARK_RADIUS,
  INNER_CIRCLE_RADIUS,
  INNER_ROAD_WIDTH,
  MIDDLE_CIRCLE_RADIUS,
  MIDDLE_ROAD_WIDTH,
  OUTER_CIRCLE_RADIUS,
  OUTER_ROAD_WIDTH,
  NUM_RADIAL_ROADS,
} from '../config/constants';

const POLE_COLOR = '#555555';
const LIGHT_HEAD_COLOR = '#ddddcc';
const METRO_BLUE = '#1f5fbf';
const GLASS_BLUE = '#9fd8ff';
const SHELTER_RED = '#9e2b25';
const BOLLARD_COLOR = '#2d2d2d';

/* Deterministic RNG */
function createRng(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ═══════════════════════════════════════════════════════════════
   Generate streetlight positions around the three circles
   ═══════════════════════════════════════════════════════════════ */
function generateStreetlightPositions() {
  const positions = [];

  const circles = [
    { radius: INNER_CIRCLE_RADIUS - 2, count: 24 },
    { radius: INNER_CIRCLE_RADIUS + INNER_ROAD_WIDTH + 2, count: 24 },
    { radius: MIDDLE_CIRCLE_RADIUS + MIDDLE_ROAD_WIDTH + 2, count: 16 },
    { radius: OUTER_CIRCLE_RADIUS - 2, count: 16 },
  ];

  circles.forEach(({ radius, count }) => {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      positions.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
      });
    }
  });

  return positions;
}

function generateMetroEntrancePositions() {
  const radius = CENTRAL_PARK_RADIUS - 22;
  return [0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle) => ({
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius,
    angle,
  }));
}

function generateBusStopPositions() {
  const radius = OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH + 32;
  const positions = [];

  for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
    const angle = (i / NUM_RADIAL_ROADS) * Math.PI * 2 + Math.PI / 16;
    positions.push({
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      angle,
    });
  }

  return positions;
}

function generateBollardPositions() {
  const positions = [];
  const rings = [
    { radius: CENTRAL_PARK_RADIUS + 1.5, count: 96 },
    { radius: INNER_CIRCLE_RADIUS + INNER_ROAD_WIDTH + 7, count: 72 },
  ];

  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const angle = (i / ring.count) * Math.PI * 2;
      positions.push({
        x: Math.cos(angle) * ring.radius,
        z: Math.sin(angle) * ring.radius,
      });
    }
  }

  return positions;
}

/* ═══════════════════════════════════════════════════════════════
   Streetlights — instanced poles + light heads
   ═══════════════════════════════════════════════════════════════ */
function Streetlights() {
  const nightMode = useStore((s) => s.nightMode);
  const poleRef = useRef();
  const armRef = useRef();
  const headRef = useRef();

  const poleGeo = useMemo(() => new THREE.CylinderGeometry(0.08, 0.1, 7, 8), []);
  const armGeo = useMemo(() => new THREE.BoxGeometry(1.6, 0.08, 0.08), []);
  const headGeo = useMemo(() => new THREE.SphereGeometry(0.34, 12, 8), []);

  const lightPositions = useMemo(() => generateStreetlightPositions(), []);
  const count = lightPositions.length;

  useEffect(() => {
    const poleMesh = poleRef.current;
    const armMesh = armRef.current;
    const headMesh = headRef.current;
    if (!poleMesh || !armMesh || !headMesh) return;

    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const { x, z } = lightPositions[i];

      // Pole
      dummy.position.set(x, 3.5, z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poleMesh.setMatrixAt(i, dummy.matrix);

      const angle = Math.atan2(z, x);
      const inwardX = -Math.cos(angle);
      const inwardZ = -Math.sin(angle);

      // Arm facing inward toward the road
      dummy.position.set(x + inwardX * 0.75, 7.05, z + inwardZ * 0.75);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, -angle, 0);
      dummy.updateMatrix();
      armMesh.setMatrixAt(i, dummy.matrix);

      // Head at the end of the arm
      dummy.position.set(x + inwardX * 1.55, 6.9, z + inwardZ * 1.55);
      dummy.scale.set(1, 0.55, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      headMesh.setMatrixAt(i, dummy.matrix);
    }

    poleMesh.instanceMatrix.needsUpdate = true;
    armMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
  }, [lightPositions, count]);

  return (
    <group name="streetlights">
      {/* Poles */}
      <instancedMesh ref={poleRef} args={[poleGeo, null, count]}>
        <meshStandardMaterial color={POLE_COLOR} roughness={0.6} metalness={0.5} />
      </instancedMesh>

      {/* Arms */}
      <instancedMesh ref={armRef} args={[armGeo, null, count]} castShadow>
        <meshStandardMaterial color={POLE_COLOR} roughness={0.55} metalness={0.55} />
      </instancedMesh>

      {/* Light heads */}
      <instancedMesh ref={headRef} args={[headGeo, null, count]}>
        <meshStandardMaterial
          color={LIGHT_HEAD_COLOR}
          roughness={0.3}
          metalness={0.2}
          emissive="#ffdd88"
          emissiveIntensity={nightMode ? 8 : 0.3}
        />
      </instancedMesh>
    </group>
  );
}

function MetroEntrances() {
  const entrances = useMemo(() => generateMetroEntrancePositions(), []);

  return (
    <group name="metro-entrances">
      {entrances.map((entry, idx) => (
        <group
          key={`metro-${idx}`}
          position={[entry.x, 0.05, entry.z]}
          rotation={[0, -entry.angle + Math.PI / 2, 0]}
        >
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <boxGeometry args={[8, 0.16, 5.2]} />
            <meshStandardMaterial color="#262626" roughness={0.75} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.5, -1.1]} castShadow receiveShadow>
            <boxGeometry args={[6.6, 0.7, 2.4]} />
            <meshStandardMaterial color="#151515" roughness={0.8} metalness={0.05} />
          </mesh>
          <mesh position={[-3.7, 0.65, -0.2]} castShadow receiveShadow>
            <boxGeometry args={[0.22, 1.1, 4.2]} />
            <meshStandardMaterial color="#d5d0c4" roughness={0.7} metalness={0.05} />
          </mesh>
          <mesh position={[3.7, 0.65, -0.2]} castShadow receiveShadow>
            <boxGeometry args={[0.22, 1.1, 4.2]} />
            <meshStandardMaterial color="#d5d0c4" roughness={0.7} metalness={0.05} />
          </mesh>
          <mesh position={[0, 2.2, -0.15]} rotation={[0.16, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[8.3, 0.22, 5.2]} />
            <meshStandardMaterial
              color={GLASS_BLUE}
              roughness={0.2}
              metalness={0.05}
              transparent
              opacity={0.48}
            />
          </mesh>
          <mesh position={[0, 2.52, 2.45]} castShadow>
            <boxGeometry args={[7.2, 1.0, 0.18]} />
            <meshStandardMaterial color={METRO_BLUE} roughness={0.42} metalness={0.12} />
          </mesh>
          <mesh position={[-4.7, 2.4, 2.6]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 1.8, 24]} />
            <meshStandardMaterial color={METRO_BLUE} roughness={0.38} metalness={0.18} />
          </mesh>
          <mesh position={[4.7, 2.4, 2.6]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 1.8, 24]} />
            <meshStandardMaterial color={METRO_BLUE} roughness={0.38} metalness={0.18} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BusStops() {
  const stops = useMemo(() => generateBusStopPositions(), []);

  return (
    <group name="bus-stops">
      {stops.map((stop, idx) => (
        <group
          key={`bus-stop-${idx}`}
          position={[stop.x, 0.08, stop.z]}
          rotation={[0, -stop.angle + Math.PI / 2, 0]}
        >
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <boxGeometry args={[8.4, 0.1, 2.3]} />
            <meshStandardMaterial color="#b8b0a0" roughness={0.82} metalness={0.04} />
          </mesh>
          <mesh position={[0, 2.75, 0]} castShadow receiveShadow>
            <boxGeometry args={[8.8, 0.18, 2.9]} />
            <meshStandardMaterial color={SHELTER_RED} roughness={0.48} metalness={0.16} />
          </mesh>
          <mesh position={[0, 1.5, -1.12]} castShadow receiveShadow>
            <boxGeometry args={[7.8, 2.2, 0.12]} />
            <meshStandardMaterial
              color={GLASS_BLUE}
              roughness={0.18}
              metalness={0.04}
              transparent
              opacity={0.35}
            />
          </mesh>
          <mesh position={[0, 0.62, 0.42]} castShadow receiveShadow>
            <boxGeometry args={[6.4, 0.32, 0.7]} />
            <meshStandardMaterial color="#303030" roughness={0.68} metalness={0.12} />
          </mesh>
          {[-3.6, 3.6].map((x) => (
            <mesh key={x} position={[x, 1.35, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.08, 2.7, 8]} />
              <meshStandardMaterial color="#555555" roughness={0.48} metalness={0.55} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Bollards() {
  const ref = useRef();
  const bollards = useMemo(() => generateBollardPositions(), []);
  const geo = useMemo(() => new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8), []);
  const count = bollards.length;

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      dummy.position.set(bollards[i].x, 0.45, bollards[i].z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  }, [bollards, count]);

  return (
    <instancedMesh ref={ref} args={[geo, null, count]} castShadow receiveShadow>
      <meshStandardMaterial color={BOLLARD_COLOR} roughness={0.62} metalness={0.42} />
    </instancedMesh>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Traffic signal poles — at radial/circle intersections
   ═══════════════════════════════════════════════════════════════ */
function TrafficSignalPoles() {
  const poleRef = useRef();
  const poleGeo = useMemo(() => new THREE.CylinderGeometry(0.06, 0.08, 5, 8), []);

  const positions = useMemo(() => {
    const items = [];
    const circleRadii = [
      INNER_CIRCLE_RADIUS + INNER_ROAD_WIDTH / 2,
      OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH / 2,
    ];

    for (let c = 0; c < circleRadii.length; c++) {
      for (let i = 0; i < NUM_RADIAL_ROADS; i++) {
        const angle = (i / NUM_RADIAL_ROADS) * Math.PI * 2;
        const r = circleRadii[c];
        items.push({
          x: Math.cos(angle) * (r + 12),
          z: Math.sin(angle) * (r + 12),
        });
      }
    }
    return items;
  }, []);

  const count = positions.length;

  useEffect(() => {
    const mesh = poleRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      dummy.position.set(positions[i].x, 2.5, positions[i].z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [positions, count]);

  return (
    <instancedMesh ref={poleRef} args={[poleGeo, null, count]} castShadow>
      <meshStandardMaterial color="#444444" roughness={0.5} metalness={0.6} />
    </instancedMesh>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Simple signage — a few directional signs near key locations
   ═══════════════════════════════════════════════════════════════ */
function Signage() {
  const signs = useMemo(() => {
    const signLocations = [
      { angle: 0, radius: INNER_CIRCLE_RADIUS - 5, label: 'A' },
      { angle: Math.PI / 2, radius: INNER_CIRCLE_RADIUS - 5, label: 'B' },
      { angle: Math.PI, radius: INNER_CIRCLE_RADIUS - 5, label: 'C' },
      { angle: (3 * Math.PI) / 2, radius: INNER_CIRCLE_RADIUS - 5, label: 'D' },
      { angle: Math.PI / 4, radius: OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH + 5, label: 'E' },
      { angle: (5 * Math.PI) / 4, radius: OUTER_CIRCLE_RADIUS + OUTER_ROAD_WIDTH + 5, label: 'F' },
    ];

    return signLocations.map((s) => ({
      ...s,
      x: Math.cos(s.angle) * s.radius,
      z: Math.sin(s.angle) * s.radius,
    }));
  }, []);

  return (
    <group name="signage">
      {signs.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]}>
          {/* Sign pole */}
          <mesh position={[0, 2, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 4, 6]} />
            <meshStandardMaterial color="#666666" roughness={0.5} metalness={0.6} />
          </mesh>
          {/* Sign board */}
          <mesh position={[0, 3.8, 0]} rotation={[0, s.angle, 0]}>
            <boxGeometry args={[1.5, 0.8, 0.05]} />
            <meshStandardMaterial color="#224488" roughness={0.5} metalness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main StreetFurniture export
   ═══════════════════════════════════════════════════════════════ */
export default function StreetFurniture() {
  return (
    <group name="street-furniture">
      <Streetlights />
      <MetroEntrances />
      <BusStops />
      <Bollards />
      <TrafficSignalPoles />
      <Signage />
    </group>
  );
}
