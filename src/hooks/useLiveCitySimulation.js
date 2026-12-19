import { useCity } from "../store/CityContext";
import { runCityScenario } from "../services/scenarioEngine";

export default function useLiveCitySimulation() {
  const city = useCity();

  function simulate(scenario) {
    return runCityScenario({
      metrics: city.metrics,
      scenario
    });
  }

  return {
    baseline: city.metrics,
    simulate,
    weather: city.liveData?.weather ?? null,
    refresh: city.refresh
  };
}
