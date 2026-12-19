import DEMO_DATA from '../config/demoData';
import {
  FETCH_INTERVAL_MS,
  JUNCTION_LAT,
  JUNCTION_LNG,
  TOMTOM_ZOOM,
} from '../config/constants';

export const DEFAULT_WEATHER = {
  temperatureC: 32,
  humidityPct: 48,
  precipitationMm: 0,
  rainMm: 0,
  windKph: 8,
  weatherCode: 1,
  label: 'Clear',
  source: 'demo',
  updatedAt: null,
};

export const DEFAULT_ADAPTIVE_PLAN = {
  priority: 'normal',
  recommendation: 'Maintain coordinated signal cycle.',
  suggestedGreenDeltaSec: 0,
  expectedDelayReductionPct: 0,
  expectedCo2ReductionPct: 0,
  confidence: 0.74,
};

const WEATHER_LABELS = [
  { codes: [0], label: 'Clear' },
  { codes: [1, 2, 3], label: 'Cloudy' },
  { codes: [45, 48], label: 'Fog' },
  { codes: [51, 53, 55, 56, 57], label: 'Drizzle' },
  { codes: [61, 63, 65, 66, 67, 80, 81, 82], label: 'Rain' },
  { codes: [95, 96, 99], label: 'Storm' },
];

export const TOMTOM_URL = (key) =>
  `https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/${TOMTOM_ZOOM}/json?key=${key}&point=${JUNCTION_LAT},${JUNCTION_LNG}`;

export const WEATHER_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${JUNCTION_LAT}&longitude=${JUNCTION_LNG}` +
  '&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&timezone=auto';

export function getWeatherLabel(code) {
  const found = WEATHER_LABELS.find((item) => item.codes.includes(code));
  return found?.label ?? 'Mixed';
}

export function normalizeTraffic(flow) {
  return {
    currentSpeed: flow?.currentSpeed ?? DEMO_DATA.currentSpeed,
    freeFlowSpeed: flow?.freeFlowSpeed ?? DEMO_DATA.freeFlowSpeed,
    currentTravelTime: flow?.currentTravelTime ?? DEMO_DATA.currentTravelTime,
    freeFlowTravelTime: flow?.freeFlowTravelTime ?? DEMO_DATA.freeFlowTravelTime,
    confidence: flow?.confidence ?? DEMO_DATA.confidence,
    roadClosure: flow?.roadClosure ?? false,
    frc: flow?.frc ?? DEMO_DATA.frc,
  };
}

export async function fetchLiveTraffic() {
  const key = import.meta.env.VITE_TOMTOM_KEY;
  if (!key) {
    throw new Error('Missing TomTom API key');
  }

  const res = await fetch(TOMTOM_URL(key));
  if (!res.ok) {
    throw new Error(`TomTom ${res.status}`);
  }

  const data = await res.json();
  return normalizeTraffic(data?.flowSegmentData);
}

export async function fetchLiveWeather() {
  const res = await fetch(WEATHER_URL);
  if (!res.ok) {
    throw new Error(`Weather ${res.status}`);
  }

  const data = await res.json();
  const current = data?.current ?? {};
  const weatherCode = current.weather_code ?? DEFAULT_WEATHER.weatherCode;

  return {
    temperatureC: Math.round(current.temperature_2m ?? DEFAULT_WEATHER.temperatureC),
    humidityPct: Math.round(current.relative_humidity_2m ?? DEFAULT_WEATHER.humidityPct),
    precipitationMm: Number(current.precipitation ?? 0),
    rainMm: Number(current.rain ?? 0),
    windKph: Math.round(current.wind_speed_10m ?? DEFAULT_WEATHER.windKph),
    weatherCode,
    label: getWeatherLabel(weatherCode),
    source: 'live',
    updatedAt: Date.now(),
  };
}

export function createDemoWeather(time = Date.now()) {
  const hour = new Date(time).getHours();
  const eveningHumidity = hour >= 17 || hour <= 6 ? 8 : 0;
  return {
    ...DEFAULT_WEATHER,
    temperatureC: 29 + ((hour + 3) % 7),
    humidityPct: 44 + eveningHumidity,
    precipitationMm: 0,
    rainMm: 0,
    windKph: 6 + (hour % 5),
    label: 'Demo clear',
    source: 'demo',
    updatedAt: time,
  };
}

export function createDerivedIncidents(traffic, weather, time = Date.now()) {
  const incidents = [];
  const congestion = getCongestionRatio(traffic);
  const delay = Math.max(0, (traffic.currentTravelTime ?? 0) - (traffic.freeFlowTravelTime ?? 0));

  if (traffic.roadClosure) {
    incidents.push({
      id: 'road-closure',
      type: 'closure',
      severity: 'high',
      title: 'Road closure detected',
      location: 'Connaught Place segment',
      impact: 0.28,
      updatedAt: time,
    });
  }

  if (congestion < 0.45 || delay > 90) {
    incidents.push({
      id: 'queue-pressure',
      type: 'congestion',
      severity: congestion < 0.32 ? 'high' : 'medium',
      title: 'Queue pressure rising',
      location: 'Inner and middle circle approaches',
      impact: congestion < 0.32 ? 0.22 : 0.14,
      updatedAt: time,
    });
  }

  if ((weather.precipitationMm ?? 0) > 0.2 || (weather.rainMm ?? 0) > 0.2) {
    incidents.push({
      id: 'weather-rain',
      type: 'weather',
      severity: 'medium',
      title: 'Wet-road speed reduction',
      location: 'Network-wide',
      impact: 0.12,
      updatedAt: time,
    });
  }

  return incidents;
}

export function createAdaptivePlan(traffic, weather, incidents) {
  const congestion = getCongestionRatio(traffic);
  const hasHighIncident = incidents.some((incident) => incident.severity === 'high');
  const rainPenalty = (weather.precipitationMm ?? 0) > 0.2 || (weather.rainMm ?? 0) > 0.2 ? 1 : 0;

  if (traffic.roadClosure || hasHighIncident) {
    return {
      priority: 'critical',
      recommendation: 'Extend green on radial exits and protect blocked approaches.',
      suggestedGreenDeltaSec: 12,
      expectedDelayReductionPct: 21,
      expectedCo2ReductionPct: 14,
      confidence: 0.82,
    };
  }

  if (congestion < 0.55 || rainPenalty) {
    return {
      priority: 'elevated',
      recommendation: 'Rebalance phase split toward inbound radial queues.',
      suggestedGreenDeltaSec: rainPenalty ? 8 : 6,
      expectedDelayReductionPct: rainPenalty ? 16 : 12,
      expectedCo2ReductionPct: rainPenalty ? 10 : 8,
      confidence: 0.78,
    };
  }

  return DEFAULT_ADAPTIVE_PLAN;
}

export function createRealtimeSnapshot({ traffic, weather, source, fetchedAt = Date.now() }) {
  const incidents = createDerivedIncidents(traffic, weather, fetchedAt);
  const adaptivePlan = createAdaptivePlan(traffic, weather, incidents);

  return {
    source,
    fetchedAt,
    traffic,
    weather,
    incidents,
    adaptivePlan,
    nextFetchAt: fetchedAt + FETCH_INTERVAL_MS,
  };
}

export function getCongestionRatio(traffic) {
  if (!traffic.freeFlowSpeed || traffic.freeFlowSpeed === 0) return 0.5;
  return Math.max(0.05, Math.min(1, traffic.currentSpeed / traffic.freeFlowSpeed));
}
