import React, { createContext, useContext, useEffect, useState } from "react";
import { authenticate, verifySession } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("city_token"));
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function check() {
      if (token) {
        try {
          const result = await verifySession(token);
          if (active) {
            if (result) setUser(result.user);
            else {
              localStorage.removeItem("city_token");
              setToken(null);
            }
          }
        } catch {
          if (active) setUser(null);
        }
      }
      if (active) setReady(true);
    }
    check();
    return () => { active = false; };
  }, [token]);

  async function login(email, password) {
    const result = await authenticate("login", email, password);
    localStorage.setItem("city_token", result.token);
    setToken(result.token);
    setUser(result.user);
    return result;
  }

  async function register(email, password) {
    const result = await authenticate("register", email, password);
    localStorage.setItem("city_token", result.token);
    setToken(result.token);
    setUser(result.user);
    return result;
  }

  function logout() {
    localStorage.removeItem("city_token");
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{
      token, user, ready, login, register, logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth requires AuthProvider");
  return value;
}
