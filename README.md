# CitySmart – 3D Smart City Digital Twin & Traffic Simulator

A 3D smart-city digital twin platform that visualizes and simulates urban traffic, vehicles, road networks, environmental conditions, and city infrastructure.

CitySmart combines an interactive React-based 3D frontend with a FastAPI backend to provide traffic information, city data, and an AI-powered assistant.

## 🚀 Live Demo

| Component | Link |
|---|---|
| Live Application | https://citysmart-qrcw.vercel.app |
| Backend API | https://citysmart.onrender.com |
| API Documentation | https://citysmart.onrender.com/docs |
| GitHub Repository | https://github.com/janani757/citysmart |
LIVE DEMO:https://youtu.be/fwMQNdkbWJw

## ✨ Features

- **3D City Digital Twin:** Interactive 3D visualization of Connaught Place, New Delhi.
- **Traffic Simulation:** Simulated vehicles, road networks, traffic signals, and vehicle movement.
- **Live Traffic Integration:** TomTom Traffic Flow API integration.
- **Weather & Environment:** Weather and environmental information using Open-Meteo services.
- **AI City Assistant:** AI-powered chat assistant using the Groq API.
- **Parking & Infrastructure:** City parking and infrastructure information.
- **Traffic Analytics:** Modelled fuel consumption and carbon emission estimates.
- **Simulation Controls:** Night mode, rain simulation, cinematic camera, and simulation speed controls.
- **Responsive Web Interface:** Interactive web application built with React.

> **Data transparency:** Live API information is distinguished from simulated, sample, and modelled data. Parking and infrastructure information may include sample data; the simulator does not control real-world traffic signals.

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- Three.js
- React Three Fiber
- React Three Drei
- Zustand
- JavaScript

### Backend
- Python
- FastAPI
- Uvicorn
- HTTPX
- Python-dotenv

### APIs & Services
- TomTom Traffic Flow API
- Open-Meteo API
- Groq API

### Deployment
- Vercel – Frontend
- Render – Backend
- GitHub – Source Code Management

## 🏗️ Architecture

```text
              USER
               |
               v
       React + Vite Frontend
               |
               v
        FastAPI Backend
          /     |      \
         /      |       \
     TomTom  Open-Meteo  Groq
    Traffic   Weather    AI Chat
         \      |       /
          \     |      /
          CitySmart
         Digital Twin
```

## 📂 Project Structure

```text
citysmart/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── live_city.py
│   ├── city_records.py
│   ├── city_platform.py
│   ├── auth_api.py
│   └── city_live_modules.py
│
├── src/
│   ├── components/
│   ├── services/
│   ├── config/
│   └── ...
│
├── public/
├── package.json
├── vite.config.js
├── render.yaml
└── vercel.json
```

## 💻 Local Installation

### Prerequisites

- Node.js 18+
- Python 3.11+
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/janani757/citysmart.git
cd citysmart
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Frontend Environment

Create a `.env.local` file in the project root:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

### 4. Configure Backend

Open a terminal:

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the backend environment variables in the repository root `.env` file:

```env
TOMTOM_API_KEY=your_tomtom_api_key
GROQ_API_KEY=your_groq_api_key
CITY_AUTH_SECRET=your_secure_secret
```

### 5. Start the Backend

From the `backend` directory:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend runs at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 6. Start the Frontend

Open another terminal in the project root:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## ☁️ Deployment

### Frontend – Vercel

- Connect the GitHub repository to Vercel.
- Select Vite as the framework.
- Set the build command to `npm run build`.
- Set the output directory to `dist`.
- Configure the environment variable:

```env
VITE_API_BASE_URL=https://citysmart.onrender.com
```

### Backend – Render

The backend is deployed using the repository's `render.yaml` configuration.

Environment variables:

```env
PYTHON_VERSION=3.11.9
TOMTOM_API_KEY=your_tomtom_api_key
GROQ_API_KEY=your_groq_api_key
CITY_AUTH_SECRET=your_secure_secret
CORS_ORIGINS=https://citysmart-qrcw.vercel.app
```

## 🔍 API Health Checks

| Endpoint | Purpose |
|---|---|
| `/api/health` | Backend health status |
| `/api/city/health` | City platform health |
| `/docs` | Interactive API documentation |
| `/openapi.json` | API schema |

## 🔐 Security

- API credentials are configured through environment variables.
- Backend CORS is restricted to configured frontend origins.
- Security response headers are enabled.
- Chat endpoint includes basic per-process rate limiting.

Never commit API keys or secret credentials to GitHub.

## 📌 Project Information

**Project Name:** CitySmart – 3D Smart City Digital Twin & Traffic Simulator

**Category:** Full Stack Development / Smart City / 3D Simulation

**Purpose:** To create an interactive digital representation of an urban environment that combines traffic simulation, external data integrations, environmental information, and AI-assisted city insights.

## 👩‍💻 Author

**Janani K**

GitHub: https://github.com/janani757

---

⭐ If you find this project interesting, consider starring the repository.
