const API =
  import.meta.env.VITE_API_BASE_URL || "https://citysmart.onrender.com";

export async function fetchCityLive() {
  const response = await fetch(`${API}/api/city/live`);
  if (!response.ok) throw new Error(`City API error ${response.status}`);
  return response.json();
}

export async function fetchCityRecords(token) {
  const response = await fetch(`${API}/api/city/records`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (!response.ok) throw new Error("Records API unavailable");
  return response.json();
}

export async function authenticate(endpoint, email, password) {
  const response = await fetch(`${API}/api/auth/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "Authentication failed");
  return data;
}

export async function verifySession(token) {
  const response = await fetch(`${API}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) return null;
  return response.json();
}

export { API };
