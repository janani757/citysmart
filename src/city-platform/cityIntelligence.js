import { useMemo } from "react";
import { useCityPlatform } from "./CityPlatformProvider";

export function useCityModuleIntelligence() {
  const city = useCityPlatform();

  return useMemo(() => {
    const traffic = city.live?.traffic;
    const weather = city.live?.weather?.current;

    const measuredTraffic = traffic?.available === true;
    const measuredWeather = city.live?.weather?.available === true;

    return {
      traffic: {
        source: traffic?.source || "unavailable",
        available: measuredTraffic,
        speed: traffic?.current_speed_kmh ?? null,
        freeFlowSpeed: traffic?.free_flow_speed_kmh ?? null,
        congestion: traffic?.congestion_percent ?? null,
        confidence: traffic?.confidence ?? null
      },
      weather: {
        source: city.live?.weather?.source || "unavailable",
        available: measuredWeather,
        temperature: weather?.temperature_2m ?? null,
        humidity: weather?.relative_humidity_2m ?? null,
        rainfall: weather?.rain ?? null,
        windSpeed: weather?.wind_speed_10m ?? null,
        weatherCode: weather?.weather_code ?? null
      },
      emergency: {
        source: "Local application records",
        records: city.records.filter(x =>
          x.kind === "incident" || x.kind === "emergency_vehicle"
        )
      },
      infrastructure: {
        source: "Local application records",
        records: city.records.filter(x =>
          x.kind === "parking" || x.kind === "infrastructure"
        )
      },
      environment: {
        source: measuredWeather
          ? "Open-Meteo weather context; no AQI sensor connected"
          : "No live environmental sensor connected",
        weatherAvailable: measuredWeather,
        aqiAvailable: false
      },
      simulation: {
        source: "Scenario simulation",
        isRealWorldMeasurement: false
      }
    };
  }, [city]);
}

export function useCityScenarioEngine() {
  const { live } = useCityPlatform();

  return useMemo(() => {
    const traffic = live?.traffic;
    const weather = live?.weather?.current;

    const baseSpeed = traffic?.current_speed_kmh;
    const rainfall = weather?.rain ?? 0;

    return {
      baseline: {
        trafficSpeed: baseSpeed ?? null,
        rainfallMm: rainfall,
        source: "Live API baseline where available"
      },
      runScenario(scenario) {
        const speed = baseSpeed ?? 30;
        let estimatedSpeed = speed;
        let risk = "LOW";

        if (scenario === "traffic_surge") {
          estimatedSpeed = Math.max(5, speed * 0.65);
          risk = "HIGH";
        } else if (scenario === "heavy_rain") {
          estimatedSpeed = Math.max(5, speed * 0.75);
          risk = rainfall > 10 ? "HIGH" : "MODERATE";
        } else if (scenario === "road_closure") {
          estimatedSpeed = Math.max(5, speed * 0.55);
          risk = "HIGH";
        } else if (scenario === "emergency_priority") {
          estimatedSpeed = Math.min(60, speed * 1.1);
          risk = "MODERATE";
        }

        return {
          scenario,
          estimatedSpeed: Math.round(estimatedSpeed * 10) / 10,
          risk,
          source: "Simulated estimate, not a real-world prediction",
          isSimulation: true
        };
      }
    };
  }, [live]);
}
