/* ═══════════════════════════════════════════════════════════════
   SkyDome.jsx — Day sky, night stars, rain overcast
   ═══════════════════════════════════════════════════════════════ */

import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import useStore from '../store/useStore';
import { SUN_AZIMUTH, SUN_ELEVATION } from '../config/constants';

/* ── Compute sun position based on timeOfDay ─────────────── */
function computeSunPosition(timeOfDay) {
  let elevation = -90;
  if (timeOfDay >= 6 && timeOfDay <= 18) {
    const t = (timeOfDay - 6) / 12;
    elevation = Math.sin(t * Math.PI) * 60;
  } else {
    elevation = -30;
  }
  
  const azimuth = ((timeOfDay - 6) / 24) * 360 + SUN_AZIMUTH;

  const azRad = THREE.MathUtils.degToRad(azimuth);
  const elRad = THREE.MathUtils.degToRad(elevation);
  return {
    vector: new THREE.Vector3(
      Math.cos(elRad) * Math.sin(azRad),
      Math.sin(elRad),
      Math.cos(elRad) * Math.cos(azRad)
    ),
    azimuth,
    elevation,
  };
}

/* ═══════════════════════════════════════════════════════════════
   Night sky dome — inverted sphere with gradient + stars
   ═══════════════════════════════════════════════════════════════ */
function NightSky() {
  // Night gradient texture
  const nightTexture = useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#000005');   // top — near black
    gradient.addColorStop(0.3, '#050520'); // upper
    gradient.addColorStop(0.7, '#0a0a3a'); // mid
    gradient.addColorStop(1, '#111140');   // horizon — dark blue

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    return texture;
  }, []);

  return (
    <mesh>
      <sphereGeometry args={[900, 32, 32]} />
      <meshBasicMaterial map={nightTexture} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Stars — Points geometry for ~200 tiny stars
   ═══════════════════════════════════════════════════════════════ */
function Stars() {
  const starsRef = useRef();

  const [positions, sizes] = useMemo(() => {
    const count = 200;
    const pos = new Float32Array(count * 3);
    const sz = new Float32Array(count);

    // Deterministic RNG
    let seed = 12345;
    const rng = () => {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      // Random point on upper hemisphere
      const theta = rng() * Math.PI * 2;
      const phi = rng() * Math.PI * 0.45; // upper 45°
      const r = 850;

      pos[i * 3] = r * Math.cos(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) + 100; // ensure above horizon
      pos[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);

      sz[i] = 1.5 + rng() * 3;
    }

    return [pos, sz];
  }, []);

  // Twinkle effect
  useFrame((state) => {
    if (starsRef.current) {
      const sizes = starsRef.current.geometry.attributes.size;
      const t = state.clock.elapsedTime;
      for (let i = 0; i < sizes.count; i++) {
        sizes.array[i] = (1.5 + Math.sin(t * 0.5 + i * 1.7) * 1.2);
      }
      sizes.needsUpdate = true;
    }
  });

  return (
    <points ref={starsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={positions.length / 3}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-size"
          array={sizes}
          count={sizes.length}
          itemSize={1}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={2.5}
        sizeAttenuation
        transparent
        opacity={0.9}
        depthWrite={false}
      />
    </points>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Rain / overcast dome
   ═══════════════════════════════════════════════════════════════ */
function OvercastDome() {
  const overcastTexture = useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#6a6a6a');
    gradient.addColorStop(0.4, '#7a7a7a');
    gradient.addColorStop(0.8, '#8a8a8a');
    gradient.addColorStop(1, '#999999');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    return texture;
  }, []);

  return (
    <mesh>
      <sphereGeometry args={[900, 32, 32]} />
      <meshBasicMaterial map={overcastTexture} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main SkyDome export
   ═══════════════════════════════════════════════════════════════ */
export default function SkyDome() {
  const timeOfDay = useStore((s) => s.timeOfDay);
  const nightMode = useStore((s) => s.nightMode);
  const rainMode = useStore((s) => s.rainMode);
  const weatherData = useStore((s) => s.weatherData);
  const liveRain =
    (weatherData.precipitationMm ?? 0) > 0.2 || (weatherData.rainMm ?? 0) > 0.2;
  const overcastMode = rainMode || liveRain;

  const sunData = useMemo(() => computeSunPosition(timeOfDay), [timeOfDay]);

  // Day sky — drei <Sky>
  if (!nightMode && !overcastMode) {
    return (
      <group name="sky-dome">
        <Sky
          sunPosition={[sunData.vector.x, sunData.vector.y, sunData.vector.z]}
          turbidity={8}
          rayleigh={2}
          mieCoefficient={0.005}
          mieDirectionalG={0.8}
          inclination={sunData.elevation / 90}
          azimuth={sunData.azimuth / 360}
        />
      </group>
    );
  }

  // Night sky
  if (nightMode && !overcastMode) {
    return (
      <group name="sky-dome">
        <NightSky />
        <Stars />
      </group>
    );
  }

  // Rain / overcast
  return (
    <group name="sky-dome">
      <OvercastDome />
    </group>
  );
}
