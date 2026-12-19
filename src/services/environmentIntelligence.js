export function classifyEnvironment(metrics = {}) {
  const temperature = Number(metrics.temperature);
  const rainfall = Number(metrics.rainfall);
  const wind = Number(metrics.windSpeed);

  return {
    temperatureRisk: !Number.isFinite(temperature)
      ? "UNAVAILABLE"
      : temperature >= 40 ? "HIGH"
      : temperature >= 35 ? "MODERATE" : "NORMAL",

    rainfallRisk: !Number.isFinite(rainfall)
      ? "UNAVAILABLE"
      : rainfall >= 25 ? "HIGH"
      : rainfall >= 10 ? "MODERATE" : "LOW",

    windCondition: !Number.isFinite(wind)
      ? "UNAVAILABLE"
      : wind >= 40 ? "STRONG" : "NORMAL",

    airQuality: "NO_AQI_PROVIDER_CONNECTED"
  };
}
