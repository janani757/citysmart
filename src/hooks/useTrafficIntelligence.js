import { useCity } from "../store/CityContext";

export default function useTrafficIntelligence() {
  const city = useCity();

  return {
    traffic: city.liveData?.traffic ?? null,
    speed: city.metrics.speed,
    freeFlowSpeed: city.metrics.freeFlowSpeed,
    congestion: city.metrics.congestion,
    status: city.metrics.trafficStatus,
    loading: city.loading,
    refresh: city.refresh
  };
}
