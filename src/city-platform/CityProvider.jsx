import React, {
  createContext, useCallback, useContext,
  useEffect, useMemo, useState
} from "react";
import { fetchCityLive, API } from "./api";

const Context = createContext(null);

export function CityProvider({ children }) {
  const [live, setLive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const data = await fetchCityLive();
      setLive(data);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 45000);
    return () => clearInterval(timer);
  }, [refresh]);

  const value = useMemo(() => ({ live, loading, error, refresh, api: API }), [
    live, loading, error, refresh
  ]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useCity() {
  const value = useContext(Context);
  if (!value) throw new Error("useCity requires CityProvider");
  return value;
}
