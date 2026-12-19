import React from "react";
import { useCity } from "../store/CityContext";

export default function CityDataStatus() {
  const { liveData, loading, feedError, metrics } = useCity();

  const count = [
    liveData?.traffic?.status,
    liveData?.weather?.status
  ].filter(value => value === "live").length;

  return (
    <div className="city-data-status">
      <span className="city-status-dot" />
      <span>
        {loading ? "CONNECTING CITY" :
          feedError ? "FEED DEGRADED" :
          `${count} LIVE FEEDS`}
      </span>
      <span className="city-data-speed">
        {metrics.speed === null ? "--" : `${metrics.speed} km/h`}
      </span>
    </div>
  );
}
