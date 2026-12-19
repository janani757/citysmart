/* ═══════════════════════════════════════════════════════════════
   Lighting.jsx — Day/night/rain responsive scene lighting
   ═══════════════════════════════════════════════════════════════ */

import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import useStore from '../store/useStore';
import {
  SUN_AZIMUTH,
  SUN_ELEVATION,
  SUN_INTENSITY,
  HEMI_SKY_COLOR,
  HEMI_GROUND_COLOR,
  HEMI_INTENSITY,
  FOG_COLOR_DAY,
  FOG_NEAR_DAY,
  FOG_FAR_DAY,
  FOG_COLOR_NIGHT,
  FOG_NEAR_NIGHT,
  FOG_FAR_NIGHT,
  FOG_COLOR_RAIN,
  FOG_NEAR_RAIN,
  FOG_FAR_RAIN,
} from '../config/constants';

/* ── Compute sun direction from timeOfDay ──── */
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
  const dist = 400;
  return new THREE.Vector3(
    Math.cos(elRad) * Math.sin(azRad) * dist,
    Math.sin(elRad) * dist,
    Math.cos(elRad) * Math.cos(azRad) * dist
  );
}

/* ── Smooth lerp for color ───────────────────────────── */
function lerpColor(current, target, alpha) {
  current.lerp(target, alpha);
}

function getTargets(timeOfDay, rainMode) {
  const night = {
    dirColor: new THREE.Color('#4466aa'),
    dirIntensity: 0.08,
    hemiSky: new THREE.Color('#0a0a2a'),
    hemiGround: new THREE.Color('#332200'),
    hemiIntensity: 0.15,
    ambientIntensity: 0.05,
    fogColor: new THREE.Color(FOG_COLOR_NIGHT),
    fogNear: FOG_NEAR_NIGHT,
    fogFar: FOG_FAR_NIGHT,
  };
  const rain = {
    dirColor: new THREE.Color('#aaaaaa'),
    dirIntensity: 0.8,
    hemiSky: new THREE.Color('#666688'),
    hemiGround: new THREE.Color('#554433'),
    hemiIntensity: 0.35,
    ambientIntensity: 0.25,
    fogColor: new THREE.Color(FOG_COLOR_RAIN),
    fogNear: FOG_NEAR_RAIN,
    fogFar: FOG_FAR_RAIN,
  };
  const day = {
    dirColor: new THREE.Color('#ffeedd'),
    dirIntensity: SUN_INTENSITY,
    hemiSky: new THREE.Color(HEMI_SKY_COLOR),
    hemiGround: new THREE.Color(HEMI_GROUND_COLOR),
    hemiIntensity: HEMI_INTENSITY,
    ambientIntensity: 0.15,
    fogColor: new THREE.Color(FOG_COLOR_DAY),
    fogNear: FOG_NEAR_DAY,
    fogFar: FOG_FAR_DAY,
  };
  const goldenHour = {
    dirColor: new THREE.Color('#ff8844'),
    dirIntensity: SUN_INTENSITY * 0.8,
    hemiSky: new THREE.Color('#ffbb88'),
    hemiGround: new THREE.Color('#553322'),
    hemiIntensity: HEMI_INTENSITY * 0.7,
    ambientIntensity: 0.1,
    fogColor: new THREE.Color('#ffaa66'),
    fogNear: FOG_NEAR_DAY * 0.8,
    fogFar: FOG_FAR_DAY * 0.8,
  };
  
  if (rainMode) return rain;
  
  let c1, c2, t;
  if (timeOfDay >= 5 && timeOfDay < 7) {
    c1 = night; c2 = goldenHour; t = (timeOfDay - 5) / 2;
  } else if (timeOfDay >= 7 && timeOfDay < 10) {
    c1 = goldenHour; c2 = day; t = (timeOfDay - 7) / 3;
  } else if (timeOfDay >= 10 && timeOfDay < 16) {
    c1 = day; c2 = day; t = 0;
  } else if (timeOfDay >= 16 && timeOfDay < 19) {
    c1 = day; c2 = goldenHour; t = (timeOfDay - 16) / 3;
  } else if (timeOfDay >= 19 && timeOfDay < 21) {
    c1 = goldenHour; c2 = night; t = (timeOfDay - 19) / 2;
  } else {
    c1 = night; c2 = night; t = 0;
  }
  
  return {
    dirColor: c1.dirColor.clone().lerp(c2.dirColor, t),
    dirIntensity: THREE.MathUtils.lerp(c1.dirIntensity, c2.dirIntensity, t),
    hemiSky: c1.hemiSky.clone().lerp(c2.hemiSky, t),
    hemiGround: c1.hemiGround.clone().lerp(c2.hemiGround, t),
    hemiIntensity: THREE.MathUtils.lerp(c1.hemiIntensity, c2.hemiIntensity, t),
    ambientIntensity: THREE.MathUtils.lerp(c1.ambientIntensity, c2.ambientIntensity, t),
    fogColor: c1.fogColor.clone().lerp(c2.fogColor, t),
    fogNear: THREE.MathUtils.lerp(c1.fogNear, c2.fogNear, t),
    fogFar: THREE.MathUtils.lerp(c1.fogFar, c2.fogFar, t),
  };
}

/* ═══════════════════════════════════════════════════════════════
   Main Lighting component
   ═══════════════════════════════════════════════════════════════ */
export default function Lighting() {
  const timeOfDay = useStore((s) => s.timeOfDay);
  const setTimeOfDay = useStore((s) => s.setTimeOfDay);
  const timePlaying = useStore((s) => s.timePlaying);
  const rainMode = useStore((s) => s.rainMode);

  const dirLightRef = useRef();
  const hemiLightRef = useRef();
  const ambientRef = useRef();
  const { scene } = useThree();

  const sunPos = useMemo(() => computeSunPosition(timeOfDay), [timeOfDay]);
  const targets = useMemo(() => getTargets(timeOfDay, rainMode), [timeOfDay, rainMode]);

  // Smooth transitions every frame
  useFrame((_, delta) => {
    if (timePlaying) {
      let newTime = timeOfDay + delta * 0.5; // 0.5 hours per real second
      if (newTime > 24) newTime = 0;
      setTimeOfDay(newTime);
    }

    const alpha = Math.min(1, delta * 2); // ~2s transition

    if (dirLightRef.current) {
      lerpColor(dirLightRef.current.color, targets.dirColor, alpha);
      dirLightRef.current.intensity = THREE.MathUtils.lerp(
        dirLightRef.current.intensity,
        targets.dirIntensity,
        alpha
      );
      dirLightRef.current.position.lerp(sunPos, alpha);
    }

    if (hemiLightRef.current) {
      lerpColor(hemiLightRef.current.color, targets.hemiSky, alpha);
      lerpColor(hemiLightRef.current.groundColor, targets.hemiGround, alpha);
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(
        hemiLightRef.current.intensity,
        targets.hemiIntensity,
        alpha
      );
    }

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        targets.ambientIntensity,
        alpha
      );
    }

    // Dynamic fog
    if (!scene.fog) {
      scene.fog = new THREE.Fog(targets.fogColor, targets.fogNear, targets.fogFar);
    } else {
      lerpColor(scene.fog.color, targets.fogColor, alpha);
      scene.fog.near = THREE.MathUtils.lerp(scene.fog.near, targets.fogNear, alpha);
      scene.fog.far = THREE.MathUtils.lerp(scene.fog.far, targets.fogFar, alpha);
    }
  });

  return (
    <group name="lighting">
      {/* ── Directional sunlight ── */}
      <directionalLight
        ref={dirLightRef}
        position={[sunPos.x, sunPos.y, sunPos.z]}
        color="#ffeedd"
        intensity={SUN_INTENSITY}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-400}
        shadow-camera-right={400}
        shadow-camera-top={400}
        shadow-camera-bottom={-400}
        shadow-camera-near={1}
        shadow-camera-far={1200}
        shadow-bias={-0.0005}
      />

      {/* ── Hemisphere light ── */}
      <hemisphereLight
        ref={hemiLightRef}
        color={HEMI_SKY_COLOR}
        groundColor={HEMI_GROUND_COLOR}
        intensity={HEMI_INTENSITY}
      />

      {/* ── Subtle ambient for deep shadows ── */}
      <ambientLight ref={ambientRef} color="#ffffff" intensity={0.15} />

      {/* ── Photorealistic HDRI Environment Reflections ── */}
      <Environment preset="city" />
    </group>
  );
}
