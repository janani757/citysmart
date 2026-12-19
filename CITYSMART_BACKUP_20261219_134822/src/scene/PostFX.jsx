import React, { useMemo, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import {
  EffectComposer,
  Bloom,
  Vignette,
  BrightnessContrast,
  HueSaturation,
} from '@react-three/postprocessing';
import { N8AO } from '@react-three/postprocessing';
import useStore from '../store/useStore';
import {
  BLOOM_INTENSITY,
  BLOOM_THRESHOLD,
  SSAO_RADIUS,
  SSAO_INTENSITY,
  DOF_FOCUS_DISTANCE,
  DOF_FOCAL_LENGTH,
  DOF_BOKEH_SCALE,
  VIGNETTE_OFFSET,
  VIGNETTE_DARKNESS,
} from '../config/constants';

export default function PostFX() {
  const nightMode = useStore((s) => s.nightMode);
  const rainMode = useStore((s) => s.rainMode);
  const { camera } = useThree();
  const dofRef = useRef();

  const settings = useMemo(() => {
    let bloomInt = BLOOM_INTENSITY;
    let brightness = 0.02;
    let contrast = 0.05;
    let saturation = 0.08;
    let hue = 0.02;

    if (nightMode) {
      bloomInt *= 1.5;
      brightness = -0.03;
    }

    if (rainMode) {
      saturation = -0.05;
      contrast = 0.08;
    }

    return { bloomInt, brightness, contrast, saturation, hue };
  }, [nightMode, rainMode]);

  // Depth of Field was removed to keep vehicles crisp.

  return (
    <EffectComposer multisampling={8}>
      <Bloom
        luminanceThreshold={BLOOM_THRESHOLD}
        intensity={settings.bloomInt}
        mipmapBlur
      />
      <N8AO
        aoRadius={SSAO_RADIUS}
        intensity={SSAO_INTENSITY}
      />
      {/* DepthOfField removed due to blurriness issues */}
      <Vignette
        offset={VIGNETTE_OFFSET}
        darkness={VIGNETTE_DARKNESS}
      />
      <BrightnessContrast
        brightness={settings.brightness}
        contrast={settings.contrast}
      />
      <HueSaturation
        hue={settings.hue}
        saturation={settings.saturation}
      />
    </EffectComposer>
  );
}
