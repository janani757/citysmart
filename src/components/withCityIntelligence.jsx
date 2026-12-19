import React from "react";
import { useCity } from "../store/CityContext";

export function withCityIntelligence(Component, moduleName) {
  function ConnectedModule(props) {
    const city = useCity();

    return (
      <Component
        {...props}
        cityData={city.liveData}
        cityMetrics={city.metrics}
        cityLoading={city.loading}
        cityFeedError={city.feedError}
        cityOperations={city.operationalState}
        updateCityModule={(value) => city.updateModule(moduleName, value)}
        refreshCityData={city.refresh}
      />
    );
  }

  ConnectedModule.displayName = `CityConnected(${Component.displayName || Component.name || moduleName})`;

  return ConnectedModule;
}
