import { useCity } from "../store/CityContext";

export default function useModuleIntelligence(moduleName) {
  const city = useCity();

  const moduleState =
    city.operationalState[moduleName] ?? {};

  const update = value =>
    city.updateModule(moduleName, value);

  return {
    ...city,
    moduleState,
    update
  };
}
