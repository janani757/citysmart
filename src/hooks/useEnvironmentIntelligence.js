import { useCity } from "../store/CityContext";
import { classifyEnvironment } from "../services/environmentIntelligence";

export default function useEnvironmentIntelligence() {
  const city = useCity();

  return {
    weather: city.liveData?.weather ?? null,
    metrics: city.metrics,
    assessment: classifyEnvironment(city.metrics),
    loading: city.loading,
    refresh: city.refresh
  };
}
