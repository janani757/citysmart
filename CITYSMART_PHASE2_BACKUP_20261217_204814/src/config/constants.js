/* ═══════════════════════════════════════════════════════════════
   TWINCITY — Tunable Constants
   Change these to adjust the look & feel without touching logic.
   ═══════════════════════════════════════════════════════════════ */

// ── Post-Processing ──
export const BLOOM_INTENSITY = 0.45;
export const BLOOM_THRESHOLD = 0.82;
export const BLOOM_RADIUS = 0.65;
export const SSAO_RADIUS = 5;
export const SSAO_INTENSITY = 2.5;
export const DOF_FOCUS_DISTANCE = 0.015;
export const DOF_FOCAL_LENGTH = 0.02;
export const DOF_BOKEH_SCALE = 1.2;
export const VIGNETTE_OFFSET = 0.3;
export const VIGNETTE_DARKNESS = 0.55;

// ── Sun / Lighting ──
export const SUN_AZIMUTH = 220;        // degrees — golden-hour angle
export const SUN_ELEVATION = 15;       // degrees above horizon
export const SUN_INTENSITY = 2.2;
export const HEMI_SKY_COLOR = '#87ceeb';
export const HEMI_GROUND_COLOR = '#b97a20';
export const HEMI_INTENSITY = 0.6;

// ── Fog ──
export const FOG_COLOR_DAY = '#c8b090';
export const FOG_NEAR_DAY = 200;
export const FOG_FAR_DAY = 900;
export const FOG_COLOR_NIGHT = '#0a0a18';
export const FOG_NEAR_NIGHT = 80;
export const FOG_FAR_NIGHT = 500;
export const FOG_COLOR_RAIN = '#8a8a8a';
export const FOG_NEAR_RAIN = 60;
export const FOG_FAR_RAIN = 400;

// ── Connaught Place Geometry ──
export const CP_CENTER = [0, 0, 0];
export const CENTRAL_PARK_RADIUS = 150;
export const INNER_CIRCLE_RADIUS = 190;
export const MIDDLE_CIRCLE_RADIUS = 260;
export const OUTER_CIRCLE_RADIUS = 370;
export const INNER_ROAD_WIDTH = 18;
export const MIDDLE_ROAD_WIDTH = 12;
export const OUTER_ROAD_WIDTH = 22;
export const RADIAL_ROAD_WIDTH = 18;
export const NUM_RADIAL_ROADS = 8;
export const RADIAL_ROAD_LENGTH = 250; // extends beyond outer circle
export const BUILDING_HEIGHT = 10;     // 2 storeys ~10m
export const COLONNADE_HEIGHT = 4;     // ground-floor arcade
export const COLUMN_RADIUS = 0.25;
export const COLUMN_SPACING = 2;       // meters apart

// ── Junction / TomTom ──
export const JUNCTION_LAT = 28.6315;
export const JUNCTION_LNG = 77.2167;
export const FETCH_INTERVAL_MS = 60000;
export const TOMTOM_ZOOM = 18;

// ── Vehicle Counts (target: ~1,230 total for 60fps) ──
export const VEHICLE_COUNTS = {
  car: 600,
  auto: 250,
  bus: 80,
  bike: 300,
};

// ── Vehicle Colors ──
export const VEHICLE_COLORS = {
  car: ['#e8e8e8', '#c0c0c0', '#8a8a8a', '#2a2a2a', '#cc3333', '#3355aa', '#f0f0f0', '#444444'],
  auto: ['#e8b400', '#d4a800', '#2a8a2a', '#33aa33'],
  bus: ['#cc3333', '#bb2222', '#336633', '#2a7a2a', '#dd4444'],
  bike: ['#1a1a1a', '#333333', '#555555', '#222222', '#cc2222'],
};

// ── Simulation ──
export const BASE_SPEEDS = {    // km/h (will be scaled by congestion factor)
  car: 35,
  auto: 28,
  bus: 22,
  bike: 30,
};
export const SIGNAL_CYCLE = {
  green: 25,   // seconds
  yellow: 3,
  red: 30,
};
export const STOPPING_DISTANCE = 35;  // meters before signal
export const FOLLOWING_DISTANCE = 6;  // meters between vehicles

// ── Camera ──
export const CAMERA_INITIAL_POSITION = [280, 100, 280];
export const CAMERA_LOOK_AT = [0, 0, 0];
export const CINEMATIC_ORBIT_SPEED = 0.3; // degrees per second
export const CAMERA_MIN_POLAR = Math.PI * 0.15;
export const CAMERA_MAX_POLAR = Math.PI * 0.48;
export const CAMERA_MIN_DISTANCE = 80;
export const CAMERA_MAX_DISTANCE = 800;
