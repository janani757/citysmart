import { useCity } from "../store/CityContext";

export default function useDigitalTwinIntelligence() {
  const city = useCity();

  return {
    trafficSpeed: city.metrics.speed,
    congestion: city.metrics.congestion,
    temperature: city.metrics.temperature,
    rainfall: city.metrics.rainfall,
    trafficAvailable: city.metrics.trafficLive,
    weatherAvailable: city.metrics.weatherLive,
    cityData: city.liveData,
    refresh: city.refresh
  };
}
