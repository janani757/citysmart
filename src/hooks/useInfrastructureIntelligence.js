import { useCity } from "../store/CityContext";

export default function useInfrastructureIntelligence() {
  const city = useCity();

  const parking = city.operationalState.parking || {};
  const infrastructure = city.operationalState.infrastructure || {};

  return {
    parking,
    infrastructure,
    weather: city.liveData?.weather ?? null,
    cityMetrics: city.metrics,
    updateParking: value => city.updateModule("parking", value),
    updateInfrastructure: value => city.updateModule("infrastructure", value)
  };
}
