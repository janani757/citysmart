import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

const CityContext = createContext(null);

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "https://citysmart.onrender.com";

export function CityPlatformProvider({ children }) {
  const [live, setLive] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setError("");
      const response = await fetch(`${API_BASE}/api/city/live`);
      if (!response.ok) throw new Error(`Live API HTTP ${response.status}`);

      const data = await response.json();
      setLive(data);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      setError(err.message || "City data unavailable");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshRecords = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/city/records?limit=100`);
      if (!response.ok) return;
      setRecords(await response.json());
    } catch {
      // Records remain unavailable until backend connection returns.
    }
  }, []);

  const saveRecord = useCallback(async (kind, payload) => {
    const response = await fetch(`${API_BASE}/api/city/records`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, payload })
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || "Could not save record");
    }

    const result = await response.json();
    await refreshRecords();
    return result;
  }, [refreshRecords]);

  useEffect(() => {
    refresh();
    refreshRecords();

    const timer = window.setInterval(() => {
      refresh();
      refreshRecords();
    }, 45000);

    return () => window.clearInterval(timer);
  }, [refresh, refreshRecords]);

  const value = useMemo(() => ({
    apiBase: API_BASE,
    live,
    records,
    loading,
    error,
    lastUpdated,
    refresh,
    refreshRecords,
    saveRecord
  }), [
    live, records, loading, error, lastUpdated,
    refresh, refreshRecords, saveRecord
  ]);

  return (
    <CityContext.Provider value={value}>
      {children}
    </CityContext.Provider>
  );
}

export function useCityPlatform() {
  const context = useContext(CityContext);
  if (!context) {
    throw new Error("useCityPlatform must be used inside CityPlatformProvider");
  }
  return context;
}
