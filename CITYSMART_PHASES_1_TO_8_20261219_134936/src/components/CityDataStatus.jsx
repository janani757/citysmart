import React from "react";
import { useCity } from "../store/CityContext";

export default function CityDataStatus() {
  const { data, loading, error } = useCity();

  const liveCount = [
    data?.traffic?.status,
    data?.weather?.status
  ].filter(status => status === "live").length;

  return (
    <div className="city-data-status">
      <span className="city-status-dot" />
      <span>
        {loading ? "CONNECTING CITY FEEDS" :
          error ? "CITY FEED DEGRADED" :
          `${liveCount} LIVE CITY FEEDS`}
      </span>
    </div>
  );
}
