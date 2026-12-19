import { useCity } from "../store/CityContext";
import { prioritizeCityIncidents, getEmergencySummary } from "../services/emergencyIntelligence";

export default function useEmergencyIntelligence() {
  const city = useCity();
  const state = city.operationalState.emergency || {};

  const incidents = state.incidents || [];
  const vehicles = state.vehicles || [];

  return {
    incidents: prioritizeCityIncidents(incidents),
    vehicles,
    summary: getEmergencySummary(incidents, vehicles),
    traffic: city.metrics,
    update: city.updateModule,
    refresh: city.refresh
  };
}
