import { useCity } from "../store/CityContext";
import { sendCityAssistantMessage } from "../services/cityLiveService";

export default function useCityAssistant() {
  const { liveData, metrics, operationalState } = useCity();

  async function ask(message) {
    return sendCityAssistantMessage(message, {
      city: liveData?.city,
      traffic: metrics,
      weather: liveData?.weather,
      emergency: operationalState.emergency,
      parking: operationalState.parking,
      infrastructure: operationalState.infrastructure,
      environment: operationalState.environment
    });
  }

  return { ask };
}
