/* ═══════════════════════════════════════════════════════════════
   Rain — Points-based particle system (5 000 rain drops)
   ═══════════════════════════════════════════════════════════════ */

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useStore from '../store/useStore';

const PARTICLE_COUNT = 5000;
const BOX_W = 600;
const BOX_H = 300;
const BOX_D = 600;
const RAIN_SPEED = 120; // units per second

export default function Rain() {
  const rainMode = useStore((s) => s.rainMode);
  const weatherData = useStore((s) => s.weatherData);
  const liveRain =
    (weatherData.precipitationMm ?? 0) > 0.2 || (weatherData.rainMm ?? 0) > 0.2;
  const visibleRain = rainMode || liveRain;
  const pointsRef = useRef();

  // Generate initial random positions
  const positions = useMemo(() => {
    const arr = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * BOX_W;       // x
      arr[i * 3 + 1] = Math.random() * BOX_H;            // y
      arr[i * 3 + 2] = (Math.random() - 0.5) * BOX_D;    // z
    }
    return arr;
  }, []);

  // Animate particles downward
  useFrame((_, delta) => {
    if (!visibleRain || !pointsRef.current) return;

    const posAttr = pointsRef.current.geometry.attributes.position;
    const arr = posAttr.array;
    const dt = Math.min(delta, 0.05); // clamp to avoid huge jumps

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr[i * 3 + 1] -= RAIN_SPEED * dt;

      // Reset particle to top when it falls below ground
      if (arr[i * 3 + 1] < 0) {
        arr[i * 3 + 1] = 250 + Math.random() * 50;
        arr[i * 3] = (Math.random() - 0.5) * BOX_W;
        arr[i * 3 + 2] = (Math.random() - 0.5) * BOX_D;
      }
    }

    posAttr.needsUpdate = true;
  });

  if (!visibleRain) return null;

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={PARTICLE_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.5}
        color="#aabbcc"
        transparent
        opacity={0.6}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
