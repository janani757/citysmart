export function prioritizeCityIncidents(incidents = []) {
  const rank = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3
  };

  return [...incidents].sort((a, b) =>
    (rank[String(a.priority || "LOW").toUpperCase()] ?? 4) -
    (rank[String(b.priority || "LOW").toUpperCase()] ?? 4)
  );
}

export function getEmergencySummary(incidents = [], vehicles = []) {
  return {
    totalIncidents: incidents.length,
    activeIncidents: incidents.filter(x =>
      !["RESOLVED", "CLOSED"].includes(
        String(x.status || "").toUpperCase()
      )
    ).length,
    availableVehicles: vehicles.filter(x =>
      String(x.status || "").toUpperCase() === "AVAILABLE"
    ).length
  };
}
