/* ═══════════════════════════════════════════════════════════════
   trafficSim.js — Pure simulation engine (no React)
   Manages 1230 vehicles across Connaught Place road splines.
   ═══════════════════════════════════════════════════════════════ */

import {
  VEHICLE_COUNTS,
  BASE_SPEEDS,
  STOPPING_DISTANCE,
  FOLLOWING_DISTANCE,
} from '../config/constants.js';

/* ── Derived constants ──────────────────────────────────────── */

// Convert km/h to m/s
const BASE_SPEEDS_MS = {
  car:  BASE_SPEEDS.car  / 3.6,
  auto: BASE_SPEEDS.auto / 3.6,
  bus:  BASE_SPEEDS.bus  / 3.6,
  bike: BASE_SPEEDS.bike / 3.6,
};

const VEHICLE_TYPES = ['car', 'auto', 'bus', 'bike'];
const TOTAL_VEHICLES =
  VEHICLE_COUNTS.car + VEHICLE_COUNTS.auto +
  VEHICLE_COUNTS.bus + VEHICLE_COUNTS.bike;

// Acceleration / deceleration (m/s²)
const DECEL = 4.0;
const ACCEL = 2.5;

// Speed threshold for "idling"
const IDLE_THRESHOLD = 2.0; // m/s

/* ── Seeded-ish deterministic random per vehicle ────────────── */
function pseudoRandom(seed) {
  let x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/* ═══════════════════════════════════════════════════════════════
   initVehicles(splines)
   Creates the full vehicle state array.
   Each vehicle: { splineIdx, t, speed, maxSpeed, type, colorIdx,
                   lane, speedVariance, instanceIdx }
   ═══════════════════════════════════════════════════════════════ */
export function initVehicles(splines) {
  const vehicles = new Array(TOTAL_VEHICLES);
  const numSplines = splines.length;
  let idx = 0;

  for (const type of VEHICLE_TYPES) {
    const count = VEHICLE_COUNTS[type];
    for (let i = 0; i < count; i++) {
      const splineIdx = Math.floor(pseudoRandom(idx * 3 + 1) * numSplines);
      const t = pseudoRandom(idx * 3 + 2);
      const speedVariance = 0.8 + 0.4 * pseudoRandom(idx * 3 + 3);

      vehicles[idx] = {
        splineIdx,
        t,
        speed: BASE_SPEEDS_MS[type] * speedVariance * 0.5, // start slow
        maxSpeed: BASE_SPEEDS_MS[type] * speedVariance,
        type,
        colorIdx: Math.floor(pseudoRandom(idx * 7 + 13) * 100), // will be % colors.length
        lane: 0,
        speedVariance,
        instanceIdx: i, // index within this type's InstancedMesh
      };
      idx++;
    }
  }

  return vehicles;
}

/* ═══════════════════════════════════════════════════════════════
   updateVehicles(vehicles, splines, signals, dt, congestionFactor, simSpeed)
   Mutates vehicles in-place. Returns { idlingCount, passingCount,
   idlingByType: { car, auto, bus, bike } }.
   
   signals: array of { state: 'green'|'yellow'|'red', group: number }
   ═══════════════════════════════════════════════════════════════ */

// Pre-allocated lookup for vehicles sorted by spline (reused each frame)
let _splineVehicles = null;
let _splineVehiclesLen = null;

function ensureSplineLookup(numSplines) {
  if (!_splineVehicles || _splineVehicles.length < numSplines) {
    _splineVehicles = new Array(numSplines);
    _splineVehiclesLen = new Int32Array(numSplines);
    for (let s = 0; s < numSplines; s++) {
      _splineVehicles[s] = [];
    }
  }
}

export function updateVehicles(vehicles, splines, signals, dt, congestionFactor, simSpeed) {
  const numSplines = splines.length;
  const effDt = dt * simSpeed;

  if (effDt <= 0) {
    return { idlingCount: 0, passingCount: vehicles.length, idlingByType: { car: 0, auto: 0, bus: 0, bike: 0 } };
  }

  // Clamp effective dt to avoid physics explosion on tab-return
  const clampedDt = Math.min(effDt, 0.1);

  // ── Build per-spline sorted vehicle list ──
  ensureSplineLookup(numSplines);
  for (let s = 0; s < numSplines; s++) {
    _splineVehiclesLen[s] = 0;
  }
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const s = v.splineIdx;
    if (s >= 0 && s < numSplines) {
      const arr = _splineVehicles[s];
      const len = _splineVehiclesLen[s];
      if (len >= arr.length) {
        arr.push(i);
      } else {
        arr[len] = i;
      }
      _splineVehiclesLen[s] = len + 1;
    }
  }

  // Sort each spline's vehicles by t for car-following
  for (let s = 0; s < numSplines; s++) {
    const len = _splineVehiclesLen[s];
    if (len > 1) {
      const arr = _splineVehicles[s];
      // Simple insertion sort (small N per spline, very fast)
      for (let i = 1; i < len; i++) {
        const key = arr[i];
        const keyT = vehicles[key].t;
        let j = i - 1;
        while (j >= 0 && vehicles[arr[j]].t > keyT) {
          arr[j + 1] = arr[j];
          j--;
        }
        arr[j + 1] = key;
      }
    }
  }

  // ── Update each vehicle ──
  let idlingCount = 0;
  let passingCount = 0;
  const idlingByType = { car: 0, auto: 0, bus: 0, bike: 0 };

  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const spline = splines[v.splineIdx];
    if (!spline) continue;

    const splineLen = spline.length;
    let targetSpeed = v.maxSpeed * congestionFactor;

    // ── Signal check ──
    if (signals && signals.length > 0) {
      const sg = spline.signalGroup;
      if (sg !== undefined && sg < signals.length) {
        const signal = signals[sg];
        if (signal.state === 'red' || signal.state === 'yellow') {
          // Distance to end of spline (approximation: signal is at t=1)
          const distToEnd = (1 - v.t) * splineLen;
          if (distToEnd < STOPPING_DISTANCE && distToEnd > 1) {
            // Smooth deceleration: target speed proportional to distance
            const brakeFactor = Math.max(0, distToEnd / STOPPING_DISTANCE);
            targetSpeed = targetSpeed * brakeFactor * brakeFactor;
            if (distToEnd < 3) targetSpeed = 0;
          }
        }
      }
    }

    // ── Car-following (same spline) ──
    const sIdx = v.splineIdx;
    const sArr = _splineVehicles[sIdx];
    const sLen = _splineVehiclesLen[sIdx];
    if (sLen > 1) {
      // Find this vehicle's position in the sorted list
      // Binary-ish scan — vehicles are sorted by t
      for (let k = 0; k < sLen - 1; k++) {
        if (sArr[k] === i) {
          // Vehicle ahead is k+1
          const ahead = vehicles[sArr[k + 1]];
          const gap = (ahead.t - v.t) * splineLen;
          if (gap > 0 && gap < FOLLOWING_DISTANCE) {
            // Match leader speed or slow down
            targetSpeed = Math.min(targetSpeed, ahead.speed * 0.9);
            if (gap < FOLLOWING_DISTANCE * 0.5) {
              targetSpeed = Math.min(targetSpeed, ahead.speed * 0.5);
            }
          }
          break;
        }
      }
    }

    // ── Accelerate / decelerate toward target speed ──
    if (v.speed < targetSpeed) {
      v.speed = Math.min(v.speed + ACCEL * clampedDt, targetSpeed);
    } else if (v.speed > targetSpeed) {
      v.speed = Math.max(v.speed - DECEL * clampedDt, targetSpeed);
    }

    // Clamp speed to non-negative
    if (v.speed < 0) v.speed = 0;

    // ── Advance position ──
    if (splineLen > 0) {
      v.t += (v.speed * clampedDt) / splineLen;
    }

    // ── Respawn / wrap ──
    if (v.t >= 1) {
      // Reassign to a random connected spline or random spline
      v.t = v.t - 1; // keep fractional overshoot
      if (v.t > 1) v.t = 0; // safety clamp

      // Simple: pick a new spline (could be smarter with connectivity)
      const newSpline = Math.floor(pseudoRandom(i * 31 + (performance.now() | 0)) * numSplines);
      v.splineIdx = newSpline;
      // Slight speed boost to avoid jam at t=0
      v.speed = v.maxSpeed * congestionFactor * 0.6;
    }

    // ── Stats ──
    if (v.speed < IDLE_THRESHOLD) {
      idlingCount++;
      idlingByType[v.type]++;
    } else {
      passingCount++;
    }
  }

  return { idlingCount, passingCount, idlingByType };
}

export { TOTAL_VEHICLES };
export default { initVehicles, updateVehicles, TOTAL_VEHICLES };
