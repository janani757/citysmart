import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  getCityLiveData,
  createCityMetrics
} from "../services/cityLiveService";

const CityContext = createContext(null);

const STORAGE_KEY = "citysmart_operational_state_v1";

function readStoredState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function CityProvider({ children }) {
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState(null);
  const [operationalState, setOperationalState] = useState(readStoredState);

  const refresh = useCallback(async () => {
    try {
      const result = await getCityLiveData();
      setLiveData(result);
      setFeedError(null);
    } catch (error) {
      setFeedError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(operationalState));
    } catch (error) {
      console.error("City state persistence failed", error);
    }
  }, [operationalState]);

  const updateModule = useCallback((module, value) => {
    setOperationalState(previous => ({
      ...previous,
      [module]: typeof value === "function"
        ? value(previous[module])
        : value
    }));
  }, []);

  const metrics = useMemo(
    () => createCityMetrics(liveData || {}),
    [liveData]
  );

  const value = useMemo(() => ({
    liveData,
    metrics,
    loading,
    feedError,
    operationalState,
    updateModule,
    refresh
  }), [
    liveData,
    metrics,
    loading,
    feedError,
    operationalState,
    updateModule,
    refresh
  ]);

  return (
    <CityContext.Provider value={value}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  const context = useContext(CityContext);
  if (!context) {
    throw new Error("useCity requires CityProvider");
  }
  return context;
}
