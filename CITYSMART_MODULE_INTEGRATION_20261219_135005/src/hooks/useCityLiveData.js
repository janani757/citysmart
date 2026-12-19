import { useEffect, useState } from "react";
import {
  getCityLiveData,
  buildCityMetrics
} from "../services/cityLiveService";

export default function useCityLiveData(refreshMs = 60000) {
  const [data, setData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    let timer;

    async function refresh() {
      try {
        const result = await getCityLiveData();

        if (!active) return;

        setData(result);
        setMetrics(buildCityMetrics(result));
        setError(null);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    refresh();
    timer = window.setInterval(refresh, refreshMs);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [refreshMs]);

  return { data, metrics, loading, error };
}
