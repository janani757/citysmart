const PRIORITY = {
  FIRE: 1,
  MEDICAL: 1,
  ACCIDENT: 2,
  FLOOD: 2,
  ROAD_BLOCK: 3
};

export function createIncident(data) {
  const incident = {
    id: `INC-${Date.now()}-${Math.floor(Math.random()*999)}`,
    type: data.type,
    location: data.location.trim(),
    description: data.description.trim(),
    priority: PRIORITY[data.type] || 3,
    status: "REPORTED",
    createdAt: new Date().toISOString(),
    assignedVehicle: null,
    responseNotes: []
  };

  return incident;
}

export function assignEmergencyVehicle(incident, vehicles) {
  const required = incident.type === "FIRE" ? "FIRE_TRUCK" : "AMBULANCE";

  const vehicle = vehicles.find(v =>
    v.type === required && v.status === "AVAILABLE"
  );

  if (!vehicle) return null;

  return {
    ...vehicle,
    status: "DISPATCHED",
    incidentId: incident.id
  };
}

export function prioritizeIncidents(incidents) {
  return [...incidents].sort((a,b) =>
    a.priority - b.priority ||
    new Date(a.createdAt) - new Date(b.createdAt)
  );
}

export function updateIncidentStatus(incidents, id, status) {
  const allowed = [
    "REPORTED",
    "DISPATCHED",
    "RESPONDING",
    "ON_SCENE",
    "RESOLVED"
  ];

  if (!allowed.includes(status)) return incidents;

  return incidents.map(item =>
    item.id === id ? {...item, status} : item
  );
}

export function emergencySummary(incidents) {
  return {
    total: incidents.length,
    active: incidents.filter(i => i.status !== "RESOLVED").length,
    critical: incidents.filter(i => i.priority === 1 && i.status !== "RESOLVED").length,
    resolved: incidents.filter(i => i.status === "RESOLVED").length
  };
}

export function recommendEmergencyRoute(routes = []) {
  return routes
    .filter(r =>
      Number.isFinite(Number(r.duration)) &&
      Number.isFinite(Number(r.congestion))
    )
    .map(r => ({
      ...r,
      duration: Number(r.duration),
      congestion: Number(r.congestion)
    }))
    .sort((a,b) => a.duration - b.duration);
}
