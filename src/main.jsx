import CityPlatformShell from "./city-platform/CityPlatformShell";
import CityIntelligencePanel from "./city-platform/CityIntelligencePanel";
import CityIntelligenceConsole from "./CityIntelligenceConsole";
import { CityPlatformProvider } from "./city-platform/CityPlatformProvider";
import { CityProvider } from "./store/CityContext";
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <CityProvider><CityPlatformProvider><CityPlatformShell /><CityIntelligencePanel /><CityIntelligenceConsole /></CityPlatformProvider></CityProvider>
  </React.StrictMode>,
);





