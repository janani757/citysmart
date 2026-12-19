<<<<<<< HEAD
# 3D Digital Twin Traffic Simulator — Connaught Place, New Delhi

A high-performance, stylized-realistic 3D digital-twin traffic simulator of Connaught Place (CP), New Delhi, built with **Vite + React + Three.js** (`@react-three/fiber`, `@react-three/drei`, and `@react-three/postprocessing`). 

It connects to live traffic speed data via the **TomTom Flow Segment API** (with automatic baked demo fallback if no key is provided) and estimates environmental/economic metrics such as fuel consumption and carbon emissions.

---

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

### Installation & Run
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the development server**:
   ```bash
   npm run dev
   ```
   This will automatically compile the project and open it in your default browser at `http://localhost:5173`.

---

## 🔑 TomTom Live Traffic Integration

To pull live speed data for Connaught Place:
1. Create a free developer account at [developer.tomtom.com](https://developer.tomtom.com/).
2. Retrieve your **Traffic Flow API key**.
3. Create a `.env` file in the root directory:
   ```bash
   cp .env.example .env
   ```
4. Add your key:
   ```env
   VITE_TOMTOM_KEY=your_actual_tomtom_api_key_here
   ```
5. Restart the server (`npm run dev`).

> [!TIP]
> **Silently Handled Fallback**: If the `.env` file is missing or your API key is invalid, the simulator automatically drops back to a baked simulation mode and shows a warning banner at the bottom of the screen.

---

## 🎨 Visual Features

- **Stylized-Realistic CP Geometry**: Concentric circles (Inner, Middle, Outer ring roads) mapped to their real-world scale, divided by 8 radial spokes into wedge sectors. Includes the central park (Rajiv Chowk) with its iconic flagpole, pathways, central pulsing fountain, and perimeter hedges.
- **Ivory White Arcades**: Signature neo-classical Georgian colonnades (A-F inner, G-P outer blocks) procedurally modeled with repeating columns, arched windows, and parapets.
- **Cinematic Rendering**:
  - **Lighting**: Soft PCF shadow map from a low-angle golden-hour sun, warm Hemisphere sky/ground bounce, and fog haze.
  - **Post-Processing**: Depth of field focal blurring, contact shadows (N8AO), subtle bloom glowing on emissive meshes, vignette, and warm tone mapping.
- **Alternative Modes**:
  - 🌙 **Night View**: Transitions to nighttime, lighting up streetlights, activating yellow vehicle headlights (glow planes), and glowing warm shop windows.
  - 🌧️ **Rain Simulation**: Darkens and increases the metallic reflectivity of roads (wet-look), animates 5,000 particle droplets, and shifts the lighting to overcast grey.
  - 🎬 **Cinematic Camera**: Smoothly rotates the orbital camera around the junction at Street/Low-Aerial level.
  - ⏩ **Sim-Speed Controls**: Toggle speed between `1×`, `10×`, and `60×`.

---

## 🏎️ High-Performance Traffic Physics

- **Hundreds of Vehicles (1,000–2,000)** rendered at **60 FPS** using standard `InstancedMesh` buffers (separated by car, auto-rickshaw, bus, and two-wheeler).
- **Zero GC Overhead**: Pre-allocated math primitives inside the frame loop prevent frame drops and lag spikes.
- **Intelligent Driving**:
  - Pathing along 112 Catmull-Rom spline lanes.
  - Signal compliance: vehicles slow down and queue behind red/yellow signals at CP's 16 intersection signal groups, then accelerate on green.
  - Basic collision avoidance: vehicles match the speed of the leading vehicle to prevent overlapping.
- **Emissions Estimations**: Idling vehicles drive estimated CO₂ (kg/hr) and fuel usage (L/hr) calculations displayed in the stats panel, labeled as "modelled estimates".

---

## ⚙️ Custom Tuning & Configuration

You can easily adjust the aesthetics or simulation settings in the configuration file:
* **[src/config/constants.js](file:///e:/JARVIS/TWINCITY/src/config/constants.js)**: Modify bloom intensity, camera parameters, sun angles, vehicle speed limits, signal timers, and instance counts.
=======
# citysmart

>>>>>>> 9168bbf05b14ee10c8670fef9854f2ff725fa4f0
