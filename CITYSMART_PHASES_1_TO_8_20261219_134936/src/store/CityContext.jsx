import React, { createContext, useContext } from "react";
import useCityLiveData from "../hooks/useCityLiveData";

const CityContext = createContext(null);

export function CityProvider({ children }) {
  const city = useCityLiveData(60000);

  return (
    <CityContext.Provider value={city}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  const value = useContext(CityContext);

  if (!value) {
    throw new Error("useCity must be used inside CityProvider");
  }

  return value;
}
