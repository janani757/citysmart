import { useCallback, useEffect, useRef } from 'react';
import DEMO_DATA from '../config/demoData';
import { FETCH_INTERVAL_MS } from '../config/constants';
import {
  createDemoWeather,
  createRealtimeSnapshot,
  fetchLiveTraffic,
  fetchLiveWeather,
} from '../services/realtimeFeeds';
import useStore from '../store/useStore';

function addHistoryPoint(addSpeedHistoryEntry, traffic) {
  addSpeedHistoryEntry({
    time: Date.now(),
    currentSpeed: traffic.currentSpeed,
    freeFlowSpeed: traffic.freeFlowSpeed,
  });
}

export default function useTrafficData() {
  const dataMode = useStore((s) => s.dataMode);
  const setDataMode = useStore((s) => s.setDataMode);
  const applyRealtimeSnapshot = useStore((s) => s.applyRealtimeSnapshot);
  const applyReplaySnapshot = useStore((s) => s.applyReplaySnapshot);
  const setRealtimeStatus = useStore((s) => s.setRealtimeStatus);
  const replayIndex = useStore((s) => s.replayIndex);
  const addSpeedHistoryEntry = useStore((s) => s.addSpeedHistoryEntry);
  const intervalRef = useRef(null);

  const applyDemo = useCallback(
    (message = 'Demo feed active') => {
      const fetchedAt = Date.now();
      const traffic = { ...DEMO_DATA };
      const weather = createDemoWeather(fetchedAt);
      const snapshot = createRealtimeSnapshot({ traffic, weather, source: 'demo', fetchedAt });

      applyRealtimeSnapshot(snapshot);
      setRealtimeStatus({
        traffic: 'demo',
        weather: 'demo',
        source: 'demo',
        message,
      });
      addHistoryPoint(addSpeedHistoryEntry, traffic);
    },
    [addSpeedHistoryEntry, applyRealtimeSnapshot, setRealtimeStatus]
  );

  const fetchLive = useCallback(async () => {
    const key = import.meta.env.VITE_TOMTOM_KEY;
    if (!key) {
      setDataMode('demo');
      applyDemo('Missing TomTom key, using demo feed');
      return;
    }

    const fetchedAt = Date.now();
    setRealtimeStatus({
      traffic: 'loading',
      weather: 'loading',
      source: 'live',
      message: 'Refreshing live feeds',
    });

    const [trafficResult, weatherResult] = await Promise.allSettled([
      fetchLiveTraffic(),
      fetchLiveWeather(),
    ]);

    const traffic =
      trafficResult.status === 'fulfilled' ? trafficResult.value : { ...DEMO_DATA };
    const weather =
      weatherResult.status === 'fulfilled' ? weatherResult.value : createDemoWeather(fetchedAt);
    const source =
      trafficResult.status === 'fulfilled' || weatherResult.status === 'fulfilled' ? 'live' : 'demo';
    const snapshot = createRealtimeSnapshot({ traffic, weather, source, fetchedAt });

    applyRealtimeSnapshot(snapshot);
    setRealtimeStatus({
      traffic: trafficResult.status === 'fulfilled' ? 'live' : 'demo',
      weather: weatherResult.status === 'fulfilled' ? 'live' : 'demo',
      source,
      message: source === 'live' ? 'Live feeds connected' : 'Live feeds unavailable, using demo',
    });
    addHistoryPoint(addSpeedHistoryEntry, traffic);
  }, [addSpeedHistoryEntry, applyDemo, applyRealtimeSnapshot, setDataMode, setRealtimeStatus]);

  useEffect(() => {
    const key = import.meta.env.VITE_TOMTOM_KEY;
    if (!key) {
      setDataMode('demo');
    }
  }, [setDataMode]);

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (dataMode === 'replay') {
      applyReplaySnapshot(replayIndex);
      return undefined;
    }

    if (dataMode === 'demo') {
      applyDemo();
      intervalRef.current = setInterval(() => applyDemo(), FETCH_INTERVAL_MS);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }

    fetchLive();
    intervalRef.current = setInterval(fetchLive, FETCH_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [applyDemo, applyReplaySnapshot, dataMode, fetchLive, replayIndex]);
}
