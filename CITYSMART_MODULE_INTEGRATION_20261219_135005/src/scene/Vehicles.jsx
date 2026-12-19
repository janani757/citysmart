import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  VEHICLE_COUNTS,
  VEHICLE_COLORS,
} from '../config/constants.js';
import useStore from '../store/useStore.js';
import { generateRoadSplines } from '../utils/roadSplines.js';
import { initVehicles, updateVehicles, TOTAL_VEHICLES } from '../utils/trafficSim.js';
import { computeEmissions } from '../utils/co2Model.js';
import { signalStates } from '../scene/TrafficSignals.jsx';

const VEHICLE_MODEL_URL = '/models/generic_passenger_car_pack.glb';
const VEHICLE_VARIANT = 'sedan';
const ROAD_CONTACT_Y = 0.045;
const STATS_INTERVAL = 0.5;

const VEHICLE_TARGET_LENGTH = {
  car: 4.2,
  auto: 3.2,
  bus: 5.6,
  bike: 2.1,
};

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _renderPos = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _flatTan = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _headlightQuat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _headlightScale = new THREE.Vector3();
const _color = new THREE.Color();
const _headlightPos = new THREE.Vector3();

let _lastStatsUpdate = 0;

function createHeadlightGeometry() {
  return new THREE.PlaneGeometry(1, 1);
}

function normalizeName(name = '') {
  return name.toLowerCase().replace(/[\s_-]+/g, '');
}

function getSourceRoot(scene) {
  return scene.getObjectByName('RootNode') || scene;
}

function getWorldBox(object) {
  return new THREE.Box3().setFromObject(object);
}

function unionObjectBoxes(objects) {
  const box = new THREE.Box3();
  for (const object of objects) {
    box.union(getWorldBox(object));
  }
  return box;
}

function inferRole(meshName, parentName) {
  const name = normalizeName(`${parentName} ${meshName}`);
  if (name.includes('glass')) return 'glass';
  if (name.includes('optic') || name.includes('light')) return 'optic';
  if (name.includes('wheel')) return 'wheel';
  return 'body';
}

function findVehicleNodes(scene, variant) {
  scene.updateWorldMatrix(true, true);

  const root = getSourceRoot(scene);
  const variantKey = normalizeName(variant);
  const children = root.children.length ? root.children : scene.children;

  const bodyCandidates = children.filter((child) => {
    const name = normalizeName(child.name);
    return name.includes('body') && name.includes(variantKey);
  });

  const bodyNode = bodyCandidates[0] || children
    .filter((child) => normalizeName(child.name).includes('body'))
    .sort((a, b) => {
      const aSize = getWorldBox(a).getSize(new THREE.Vector3());
      const bSize = getWorldBox(b).getSize(new THREE.Vector3());
      return (bSize.x * bSize.y * bSize.z) - (aSize.x * aSize.y * aSize.z);
    })[0];

  if (!bodyNode) {
    throw new Error(`No vehicle body found in ${VEHICLE_MODEL_URL}`);
  }

  const bodyBox = getWorldBox(bodyNode);
  const bodySize = bodyBox.getSize(new THREE.Vector3());
  const wheelMargin = Math.max(0.45, Math.min(bodySize.x, bodySize.z) * 0.25);

  const wheelNodes = children.filter((child) => {
    const name = normalizeName(child.name);
    if (!name.includes('wheel')) return false;

    const wheelBox = getWorldBox(child);
    const center = wheelBox.getCenter(new THREE.Vector3());

    return center.x >= bodyBox.min.x - wheelMargin &&
      center.x <= bodyBox.max.x + wheelMargin &&
      center.z >= bodyBox.min.z - wheelMargin &&
      center.z <= bodyBox.max.z + wheelMargin;
  });

  return [bodyNode, ...wheelNodes];
}

function determineForwardYaw(bodyNode, sourceBox) {
  const sourceSize = sourceBox.getSize(new THREE.Vector3());
  const lengthAxis = sourceSize.z >= sourceSize.x ? 'z' : 'x';
  const axisComponent = lengthAxis === 'z' ? 'z' : 'x';

  let forwardSign = 1;
  const glassNode = [];
  bodyNode.traverse((child) => {
    if (normalizeName(child.name).includes('glass')) {
      glassNode.push(child);
    }
  });

  if (glassNode.length > 0) {
    const bodyCenter = getWorldBox(bodyNode).getCenter(new THREE.Vector3());
    const glassCenter = unionObjectBoxes(glassNode).getCenter(new THREE.Vector3());
    const cabinOffset = glassCenter[axisComponent] - bodyCenter[axisComponent];

    if (Math.abs(cabinOffset) > 0.001) {
      forwardSign = cabinOffset > 0 ? -1 : 1;
    }
  }

  if (lengthAxis === 'x') {
    return forwardSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  }

  return forwardSign > 0 ? 0 : Math.PI;
}

function makeMaterial(sourceMaterial, role) {
  const material = sourceMaterial?.isMaterial
    ? sourceMaterial.clone()
    : new THREE.MeshStandardMaterial({
      color: role === 'wheel' ? '#1b1b1b' : '#ffffff',
      roughness: 0.62,
      metalness: role === 'body' ? 0.18 : 0.04,
    });

  if (role === 'glass') {
    material.transparent = true;
    material.depthWrite = false;
    material.opacity = Math.min(material.opacity ?? 0.65, 0.72);
  }

  material.needsUpdate = true;
  return material;
}

function collectRawParts(sourceNodes, normalizeMatrix) {
  const rawParts = [];

  for (const sourceNode of sourceNodes) {
    sourceNode.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;

      child.castShadow = true;
      child.receiveShadow = true;

      const role = inferRole(child.name, sourceNode.name);
      const geometry = child.geometry.clone();
      geometry.applyMatrix4(child.matrixWorld);
      geometry.applyMatrix4(normalizeMatrix);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      rawParts.push({
        role,
        geometry,
        material: makeMaterial(Array.isArray(child.material) ? child.material[0] : child.material, role),
      });
    });
  }

  return rawParts;
}

function mergeRawParts(rawParts) {
  const groups = new Map();

  for (const part of rawParts) {
    const key = `${part.role}:${part.material.name || part.material.uuid}`;
    if (!groups.has(key)) {
      groups.set(key, {
        role: part.role,
        material: part.material,
        geometries: [],
      });
    }
    groups.get(key).geometries.push(part.geometry);
  }

  return Array.from(groups.values()).flatMap((group, index) => {
    const geometry = group.geometries.length === 1
      ? group.geometries[0]
      : mergeGeometries(group.geometries, false);

    if (!geometry) {
      return group.geometries.map((fallbackGeometry, fallbackIndex) => ({
        key: `${index}-${fallbackIndex}`,
        role: group.role,
        geometry: fallbackGeometry,
        material: group.material,
      }));
    }

    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    for (const unusedGeometry of group.geometries) {
      if (unusedGeometry !== geometry) unusedGeometry.dispose();
    }

    return [{
      key: `${index}`,
      role: group.role,
      geometry,
      material: group.material,
    }];
  });
}

function buildVehicleModel(scene) {
  const sourceNodes = findVehicleNodes(scene, VEHICLE_VARIANT);
  const bodyNode = sourceNodes[0];
  const sourceBox = unionObjectBoxes(sourceNodes);
  const sourceSize = sourceBox.getSize(new THREE.Vector3());
  const sourceCenter = sourceBox.getCenter(new THREE.Vector3());

  const normalizeMatrix = new THREE.Matrix4().makeTranslation(
    -sourceCenter.x,
    -sourceBox.min.y,
    -sourceCenter.z,
  );

  const rawParts = collectRawParts(sourceNodes, normalizeMatrix);
  const parts = mergeRawParts(rawParts);
  const length = Math.max(sourceSize.x, sourceSize.z);
  const height = sourceSize.y;

  return {
    parts,
    length,
    height,
    forwardYaw: determineForwardYaw(bodyNode, sourceBox),
  };
}

function VehicleFleet({ type, model, vehicles, splines, count, headlightGeo }) {
  const instancedRefs = useRef([]);
  const headlightRef = useRef();
  const nightMode = useStore((s) => s.nightMode);

  const targetLength = VEHICLE_TARGET_LENGTH[type] ?? VEHICLE_TARGET_LENGTH.car;
  const modelScale = targetLength / model.length;
  const modelHeight = model.height * modelScale;
  const headlightOffset = targetLength * 0.46;
  const headlightHeight = Math.max(0.28, modelHeight * 0.34);

  if (instancedRefs.current.length !== model.parts.length) {
    instancedRefs.current = new Array(model.parts.length).fill(null);
  }

  useEffect(() => {
    for (const mesh of instancedRefs.current) {
      if (mesh) {
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      }
    }

    if (headlightRef.current) {
      headlightRef.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
  }, [model.parts]);

  useEffect(() => {
    const palette = VEHICLE_COLORS[type];
    if (!palette) return;

    for (let partIndex = 0; partIndex < model.parts.length; partIndex++) {
      if (model.parts[partIndex].role !== 'body') continue;

      const bodyMesh = instancedRefs.current[partIndex];
      if (!bodyMesh) continue;

      for (let i = 0; i < count; i++) {
        const cIdx = Math.abs(vehicles[i]?.colorIdx ?? 0) % palette.length;
        _color.set(palette[cIdx]);
        bodyMesh.setColorAt(i, _color);
      }

      if (bodyMesh.instanceColor) {
        bodyMesh.instanceColor.needsUpdate = true;
      }
    }
  }, [count, model.parts, type, vehicles]);

  useEffect(() => {
    const mesh = headlightRef.current;
    if (!mesh) return;

    _color.set('#ffffcc');
    for (let i = 0; i < count; i++) {
      mesh.setColorAt(i, _color);
    }

    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [count]);

  useFrame(() => {
    const storeState = useStore.getState();
    const followingVehicle = storeState.followingVehicle;
    const showHeadlights = nightMode && headlightRef.current &&
      (type === 'car' || type === 'bus');

    for (let i = 0; i < count; i++) {
      const v = vehicles[i];
      const spline = splines[v.splineIdx];
      if (!spline) continue;

      const clampedT = Math.max(0, Math.min(1, v.t));
      spline.curve.getPointAt(clampedT, _pos);
      spline.curve.getTangentAt(clampedT, _tan);

      _flatTan.set(_tan.x, 0, _tan.z);
      if (_flatTan.lengthSq() < 0.000001) {
        _flatTan.set(0, 0, 1);
      } else {
        _flatTan.normalize();
      }

      const targetYaw = Math.atan2(_flatTan.x, _flatTan.z);
      _euler.set(0, targetYaw - model.forwardYaw, 0);
      _quat.setFromEuler(_euler);

      _renderPos.set(_pos.x, ROAD_CONTACT_Y, _pos.z);
      _scale.set(modelScale, modelScale, modelScale);
      _mat4.compose(_renderPos, _quat, _scale);

      for (let j = 0; j < model.parts.length; j++) {
        const imesh = instancedRefs.current[j];
        if (imesh) {
          imesh.setMatrixAt(i, _mat4);
        }
      }

      if (followingVehicle && followingVehicle.type === type && followingVehicle.index === i) {
        const trackedPos = storeState.trackedPos;
        const trackedTan = storeState.trackedTan;
        trackedPos.x = _pos.x;
        trackedPos.y = ROAD_CONTACT_Y + modelHeight * 0.5;
        trackedPos.z = _pos.z;
        trackedTan.x = _flatTan.x;
        trackedTan.y = 0;
        trackedTan.z = _flatTan.z;
      }

      if (showHeadlights) {
        _headlightPos.copy(_renderPos).addScaledVector(_flatTan, headlightOffset);
        _headlightPos.y += headlightHeight;
        _euler.set(0, targetYaw, 0);
        _headlightQuat.setFromEuler(_euler);
        _headlightScale.set(targetLength * 0.18, Math.max(0.22, modelHeight * 0.14), 1);
        _mat4.compose(_headlightPos, _headlightQuat, _headlightScale);
        headlightRef.current.setMatrixAt(i, _mat4);
      }
    }

    for (const imesh of instancedRefs.current) {
      if (imesh) {
        imesh.instanceMatrix.needsUpdate = true;
      }
    }

    if (showHeadlights && headlightRef.current) {
      headlightRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const headlightMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ffffcc',
    emissive: '#ffffaa',
    emissiveIntensity: 5,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  }), []);

  return (
    <group>
      {model.parts.map((part, idx) => (
        <instancedMesh
          key={`${part.key}-${part.role}`}
          ref={(el) => { instancedRefs.current[idx] = el; }}
          args={[part.geometry, part.material, count]}
          castShadow
          receiveShadow
          frustumCulled={false}
          onClick={(e) => {
            e.stopPropagation();
            useStore.getState().setFollowingVehicle({ type, index: e.instanceId });
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'crosshair';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        />
      ))}

      {(type === 'car' || type === 'bus') && (
        <instancedMesh
          ref={headlightRef}
          args={[headlightGeo, headlightMaterial, count]}
          frustumCulled={false}
          visible={nightMode}
        />
      )}
    </group>
  );
}

export default function Vehicles() {
  const setSimStats = useStore((s) => s.setSimStats);
  const { scene } = useGLTF(VEHICLE_MODEL_URL);
  const vehicleModel = useMemo(() => buildVehicleModel(scene), [scene]);

  const splines = useMemo(() => generateRoadSplines(), []);
  const allVehicles = useMemo(() => initVehicles(splines), [splines]);

  const vehiclesByType = useMemo(() => {
    const byType = { car: [], auto: [], bus: [], bike: [] };
    for (const v of allVehicles) {
      byType[v.type].push(v);
    }
    return byType;
  }, [allVehicles]);

  const headlightGeo = useMemo(() => createHeadlightGeometry(), []);

  useFrame((_, delta) => {
    const state = useStore.getState();
    const simSpeed = state.simSpeed;
    const congestionFactor = state.getCongestionFactor();

    const stats = updateVehicles(
      allVehicles,
      splines,
      signalStates,
      delta,
      congestionFactor,
      simSpeed,
    );

    _lastStatsUpdate += delta;
    if (_lastStatsUpdate >= STATS_INTERVAL) {
      _lastStatsUpdate = 0;

      const emissions = computeEmissions(stats.idlingCount, stats.idlingByType);
      const flowRatio = stats.passingCount / Math.max(1, TOTAL_VEHICLES);
      const networkHealth = Math.round(flowRatio * 100);

      state.setSimStats({
        networkHealth,
        avgFlow: Math.round(flowRatio * 850),
        avgDelay: Math.round((1 - flowRatio) * 45),
        co2: emissions.co2KgHr,
        fuel: emissions.fuelLHr,
        idlingCount: stats.idlingCount,
        totalVehicles: TOTAL_VEHICLES,
      });
    }
  });

  return (
    <group name="vehicles">
      <VehicleFleet
        type="car"
        model={vehicleModel}
        vehicles={vehiclesByType.car}
        splines={splines}
        count={VEHICLE_COUNTS.car}
        headlightGeo={headlightGeo}
      />
      <VehicleFleet
        type="auto"
        model={vehicleModel}
        vehicles={vehiclesByType.auto}
        splines={splines}
        count={VEHICLE_COUNTS.auto}
        headlightGeo={headlightGeo}
      />
      <VehicleFleet
        type="bus"
        model={vehicleModel}
        vehicles={vehiclesByType.bus}
        splines={splines}
        count={VEHICLE_COUNTS.bus}
        headlightGeo={headlightGeo}
      />
      <VehicleFleet
        type="bike"
        model={vehicleModel}
        vehicles={vehiclesByType.bike}
        splines={splines}
        count={VEHICLE_COUNTS.bike}
        headlightGeo={headlightGeo}
      />
    </group>
  );
}

useGLTF.preload(VEHICLE_MODEL_URL);
