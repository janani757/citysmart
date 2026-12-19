import React, { useState } from "react";
import { useAuth } from "./AuthContext";
import { useCity } from "./CityProvider";
import "./workspace.css";

export function CityLogin() {
  const auth = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await auth[mode](email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="city-auth">
      <form onSubmit={submit}>
        <h2>CitySmart Account</h2>
        <p>{mode === "login" ? "Sign in to your workspace" : "Create your account"}</p>
        <input
          type="email" required value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Email address"
        />
        <input
          type="password" required minLength={10}
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Password (10+ characters)"
        />
        {error && <p className="city-error">{error}</p>}
        <button disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Register"}</button>
        <button type="button" className="city-link" onClick={() => {
          setMode(mode === "login" ? "register" : "login");
          setError("");
        }}>
          {mode === "login" ? "Create an account" : "Back to sign in"}
        </button>
      </form>
    </div>
  );
}

export default function CityWorkspacePanel() {
  const auth = useAuth();
  const city = useCity();
  const [open, setOpen] = useState(false);

  const traffic = city.live?.traffic;
  const weather = city.live?.weather?.current;

  return (
    <>
      <button className="city-workspace-launch" onClick={() => setOpen(!open)}>
        {open ? "Close City Status" : "City Status"}
      </button>
      {open && (
        <aside className="city-workspace">
          <header>
            <b>CITYSMART INTELLIGENCE</b>
            <button onClick={city.refresh}>Refresh</button>
          </header>
          <p>{city.loading ? "Connecting..." : city.error || "Feed status updated"}</p>
          <div className="city-stat">
            <span>Traffic speed</span>
            <b>{traffic?.available ? `${traffic.current_speed_kmh} km/h` : "Unavailable"}</b>
            <small>{traffic?.source || "No traffic feed"}</small>
          </div>
          <div className="city-stat">
            <span>Congestion</span>
            <b>{traffic?.congestion_percent != null ? `${traffic.congestion_percent}%` : "Unavailable"}</b>
            <small>Derived from available traffic flow segment</small>
          </div>
          <div className="city-stat">
            <span>Temperature</span>
            <b>{weather?.temperature_2m != null ? `${weather.temperature_2m} °C` : "Unavailable"}</b>
            <small>{city.live?.weather?.source || "No weather feed"}</small>
          </div>
          <div className="city-stat">
            <span>Parking / AQI / Emergency GPS</span>
            <b>Sensor integration required</b>
            <small>Do not treat demo records as live measurements.</small>
          </div>
          <footer>
            {auth.user
              ? <><span>{auth.user.email}</span><button onClick={auth.logout}>Logout</button></>
              : <span>Guest session</span>}
          </footer>
        </aside>
      )}
    </>
  );
}
