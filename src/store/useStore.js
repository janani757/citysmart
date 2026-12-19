/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   Global Zustand Store â€” single source of truth for app state
   â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { initialParkingLots, initialAssets } from '../phase4/infrastructureEngine';
import { initialEnvironment } from '../phase5/environmentEngine';
import DEMO_DATA from '../config/demoData';
import {
  DEFAULT_ADAPTIVE_PLAN,
  DEFAULT_WEATHER,
  getCongestionRatio,
} from '../services/realtimeFeeds';

const MAX_REPLAY_SNAPSHOTS = 24;

function appendSnapshot(history, snapshot) {
  const nextHistory = [...history, snapshot];
  if (nextHistory.length > MAX_REPLAY_SNAPSHOTS) nextHistory.shift();
  return nextHistory;
}

const useStore = create(persist((set, get) => ({
  // â”€â”€ Traffic Data â”€â”€
  trafficData: { ...DEMO_DATA },
  setTrafficData: (data) => set({ trafficData: data }),

  // â”€â”€ Data Mode â”€â”€
  dataMode: 'live', // 'live' | 'demo' | 'replay'
  setDataMode: (mode) => set({ dataMode: mode }),

  // â”€â”€ Realtime Feeds â”€â”€
  weatherData: { ...DEFAULT_WEATHER },
  setWeatherData: (weatherData) => set({ weatherData }),

  incidents: [],
  setIncidents: (incidents) => set({ incidents }),
  // Shared Emergency Management state
  emergencyVehicles: [
    { id: "AMB-001", type: "AMBULANCE", name: "Ambulance 01", status: "AVAILABLE" },
    { id: "AMB-002", type: "AMBULANCE", name: "Ambulance 02", status: "AVAILABLE" },
    { id: "FIRE-001", type: "FIRE_TRUCK", name: "Fire Truck 01", status: "AVAILABLE" },
    { id: "FIRE-002", type: "FIRE_TRUCK", name: "Fire Truck 02", status: "AVAILABLE" }
  ],
  emergencyIncidents: [],

  setEmergencyVehicles: (value) => set((s) => ({
    emergencyVehicles: typeof value === "function"
      ? value(s.emergencyVehicles)
      : value
  })),

  setEmergencyIncidents: (value) => set((s) => ({
    emergencyIncidents: typeof value === "function"
      ? value(s.emergencyIncidents)
      : value
  })),

  // Shared Parking and Infrastructure state
  parkingLots: initialParkingLots,
  infrastructureAssets: initialAssets,

  setParkingLots: (value) => set((s) => ({
    parkingLots: typeof value === "function"
      ? value(s.parkingLots)
      : value
  })),

  setInfrastructureAssets: (value) => set((s) => ({
    infrastructureAssets: typeof value === "function"
      ? value(s.infrastructureAssets)
      : value
  })),

  // Shared Environmental state
  environmentAreas: initialEnvironment,

  setEnvironmentAreas: (value) => set((s) => ({
    environmentAreas: typeof value === "function"
      ? value(s.environmentAreas)
      : value
  })),

  adaptivePlan: { ...DEFAULT_ADAPTIVE_PLAN },
  setAdaptivePlan: (adaptivePlan) => set({ adaptivePlan }),

  realtimeStatus: {
    traffic: 'idle',
    weather: 'idle',
    source: 'live',
    updatedAt: null,
    nextFetchAt: null,
    message: 'Waiting for feed',
  },
  setRealtimeStatus: (status) =>
    set((s) => ({ realtimeStatus: { ...s.realtimeStatus, ...status } })),

  replaySnapshots: [],
  replayIndex: 0,
  setReplayIndex: (replayIndex) =>
    set((s) => ({
      replayIndex: Math.max(0, Math.min(replayIndex, Math.max(0, s.replaySnapshots.length - 1))),
    })),
  applyRealtimeSnapshot: (snapshot) =>
    set((s) => {
      const replaySnapshots = appendSnapshot(s.replaySnapshots, snapshot);
      return {
        trafficData: snapshot.traffic,
        weatherData: snapshot.weather,
        incidents: snapshot.incidents,
        adaptivePlan: snapshot.adaptivePlan,
        replaySnapshots,
        replayIndex: replaySnapshots.length - 1,
        realtimeStatus: {
          ...s.realtimeStatus,
          source: snapshot.source,
          updatedAt: snapshot.fetchedAt,
          nextFetchAt: snapshot.nextFetchAt,
          message: snapshot.source === 'live' ? 'Live feeds connected' : 'Demo feed active',
        },
      };
    }),
  applyReplaySnapshot: (index) =>
    set((s) => {
      if (!s.replaySnapshots.length) return {};
      const replayIndex = Math.max(0, Math.min(index, s.replaySnapshots.length - 1));
      const snapshot = s.replaySnapshots[replayIndex];
      return {
        dataMode: 'replay',
        trafficData: snapshot.traffic,
        weatherData: snapshot.weather,
        incidents: snapshot.incidents,
        adaptivePlan: snapshot.adaptivePlan,
        replayIndex,
        realtimeStatus: {
          ...s.realtimeStatus,
          source: 'replay',
          updatedAt: snapshot.fetchedAt,
          nextFetchAt: null,
          message: `Replay snapshot ${replayIndex + 1}/${s.replaySnapshots.length}`,
        },
      };
    }),

  // â”€â”€ Visual Modes â”€â”€
  nightMode: false,
  toggleNight: () => {
    const isNight = !get().nightMode;
    set({
      nightMode: isNight,
      timeOfDay: isNight ? 21.0 : 12.0
    });
  },

  rainMode: false,
  toggleRain: () => set((s) => ({ rainMode: !s.rainMode })),

  cinematicMode: false,
  toggleCinematic: () => set((state) => ({ cinematicMode: !state.cinematicMode, droneMode: false, followingVehicle: null })),

  droneMode: false,
  toggleDrone: () => set((state) => ({ droneMode: !state.droneMode, cinematicMode: false, followingVehicle: null })),

  hologramMode: false,
  setHologramMode: (val) => set({ hologramMode: val }),
  toggleHologram: () => set((s) => ({ hologramMode: !s.hologramMode })),

  // â”€â”€ Time of Day (0.0 to 24.0 hours) â”€â”€
  timeOfDay: 17.0, // default golden hour
  setTimeOfDay: (time) => {
    const isNight = time < 5.5 || time > 19.5;
    set({ timeOfDay: time, nightMode: isNight });
  },

  timePlaying: false,
  toggleTimePlaying: () => set((s) => ({ timePlaying: !s.timePlaying })),

  // â”€â”€ POV Vehicle Tracking â”€â”€
  followingVehicle: null, // { type, index }
  setFollowingVehicle: (vehicle) => set({ followingVehicle: vehicle, cinematicMode: false, droneMode: false }),
  
  // Mutable objects for per-frame tracking (no React re-renders)
  trackedPos: { x: 0, y: 0, z: 0 },
  trackedTan: { x: 0, y: 0, z: 0 },

  // â”€â”€ Speed History (max 30 entries for line chart) â”€â”€
  speedHistory: [],
  addSpeedHistoryEntry: (entry) => set((s) => {
    const newHistory = [...s.speedHistory, entry];
    if (newHistory.length > 30) newHistory.shift();
    return { speedHistory: newHistory };
  }),

  // â”€â”€ Sim Speed â”€â”€
  simSpeed: 1,
  cycleSimSpeed: () =>
    set((s) => {
      const speeds = [1, 10, 60];
      const idx = speeds.indexOf(s.simSpeed);
      return { simSpeed: speeds[(idx + 1) % speeds.length] };
    }),

  // â”€â”€ Junction Panel â”€â”€
  showJunctionPanel: false,
  toggleJunctionPanel: () =>
    set((s) => ({ showJunctionPanel: !s.showJunctionPanel })),

  // â”€â”€ Simulation Stats (updated every frame by sim engine) â”€â”€
  simStats: {
    networkHealth: 49,
    avgFlow: 0,
    avgDelay: 0,
    co2: 0,
    fuel: 0,
    idlingCount: 0,
    totalVehicles: 0,
  },
  setSimStats: (stats) => set({ simStats: stats }),

  // â”€â”€ Congestion Factor (derived from traffic data) â”€â”€
  getCongestionFactor: () => {
    const { trafficData, weatherData, incidents } = get();
    const baseCongestion = getCongestionRatio(trafficData);
    const wetRoadPenalty =
      (weatherData.precipitationMm ?? 0) > 0.2 || (weatherData.rainMm ?? 0) > 0.2 ? 0.88 : 1;
    const incidentPenalty = Math.min(
      0.35,
      incidents.reduce((sum, incident) => sum + (incident.impact ?? 0), 0)
    );
    return Math.max(0.08, Math.min(1, baseCongestion * wetRoadPenalty * (1 - incidentPenalty)));
  },
}), {
  name: "citysmart-operations-v1",
  version: 1,
  partialize: (state) => ({
    emergencyVehicles: state.emergencyVehicles,
    emergencyIncidents: state.emergencyIncidents,
    parkingLots: state.parkingLots,
    infrastructureAssets: state.infrastructureAssets,
    environmentAreas: state.environmentAreas
  })
}));
export default useStore;
