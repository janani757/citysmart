export const initialParkingLots = [
  { id: "P-01", name: "Central Plaza Parking", area: "Central District", capacity: 120, occupied: 86, type: "PUBLIC", ev: 12, evOccupied: 8 },
  { id: "P-02", name: "Market Street Parking", area: "Market District", capacity: 80, occupied: 62, type: "PUBLIC", ev: 8, evOccupied: 3 },
  { id: "P-03", name: "Business Hub Parking", area: "Business District", capacity: 150, occupied: 91, type: "PRIVATE", ev: 20, evOccupied: 11 },
  { id: "P-04", name: "Parkside Parking", area: "Green District", capacity: 60, occupied: 24, type: "PUBLIC", ev: 6, evOccupied: 2 }
];

export const initialAssets = [
  { id: "A-101", name: "Central Avenue Streetlight", category: "STREETLIGHT", area: "Central District", status: "OPERATIONAL", priority: "LOW" },
  { id: "A-102", name: "Market Road Traffic Signal", category: "TRAFFIC SIGNAL", area: "Market District", status: "MAINTENANCE", priority: "HIGH" },
  { id: "A-103", name: "North Road Surface", category: "ROAD", area: "North District", status: "OPERATIONAL", priority: "LOW" },
  { id: "A-104", name: "Parkside Streetlight", category: "STREETLIGHT", area: "Green District", status: "FAULT", priority: "MEDIUM" },
  { id: "A-105", name: "Business Hub Signal", category: "TRAFFIC SIGNAL", area: "Business District", status: "OPERATIONAL", priority: "LOW" }
];

export function getParkingSummary(lots) {
  const capacity = lots.reduce((sum, lot) => sum + lot.capacity, 0);
  const occupied = lots.reduce((sum, lot) => sum + lot.occupied, 0);
  const evTotal = lots.reduce((sum, lot) => sum + lot.ev, 0);
  const evOccupied = lots.reduce((sum, lot) => sum + lot.evOccupied, 0);

  return {
    capacity,
    occupied,
    available: capacity - occupied,
    occupancy: capacity ? Math.round((occupied / capacity) * 100) : 0,
    evTotal,
    evAvailable: evTotal - evOccupied
  };
}

export function reserveParking(lots, lotId) {
  return lots.map(lot => {
    if (lot.id !== lotId || lot.occupied >= lot.capacity) return lot;
    return { ...lot, occupied: lot.occupied + 1 };
  });
}

export function cancelParking(lots, lotId) {
  return lots.map(lot => {
    if (lot.id !== lotId || lot.occupied <= 0) return lot;
    return { ...lot, occupied: lot.occupied - 1 };
  });
}

export function updateAssetStatus(assets, assetId, status) {
  return assets.map(asset =>
    asset.id === assetId ? { ...asset, status } : asset
  );
}

export function addMaintenanceReport(assets, report) {
  const newAsset = {
    id: `A-${Date.now().toString().slice(-6)}`,
    ...report,
    status: "FAULT"
  };
  return [newAsset, ...assets];
}
