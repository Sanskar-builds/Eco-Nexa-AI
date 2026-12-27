# 🌿 Eco-Nexa AI — Smart Campus Sustainability & Resource Management

Eco-Nexa AI is a full-stack smart campus sustainability platform for monitoring, analyzing, and reducing **Electricity**, **Water**, and **Waste** across college departments in real time.

---

## ✨ Key Features

- **Dual Data Source Mode (`DummySensor Data` ↔ `Department Data`)**
  - **DummySensor Data:** Simulated campus IoT telemetry (10s Socket.IO updates, smart dustbins, tank levels, classroom power schedules).
  - **Department Data:** Strictly isolated, persistent weekly readings submitted by department/section admins—never mixed with demo/sensor data.
- **Weekly Department Data Entry (`/department-data`)**
  - Role-scoped weekly form for **Electricity** (kWh, meter ID, peak load, off-hours, solar offset, room-wise readings), **Water** (consumed/wasted liters, tank level, recycled water, leakage), and **Waste** (wet, dry, recyclable, e-waste, composted, bin fill %).
  - Prevents negative values, detects duplicate department/week submissions (`409 Conflict`), and supports safe editing.
- **Pramsathi AI Assistant & Intelligence Center (`/ai`)**
  - Conversational AI chatbot & **Hindi / English Voice Assistant** (continuous listening with barge-in support).
  - Anomaly alerts, waste analysis, combined resource trends, next-month forecasts, and downloadable sustainability reports.
- **Green Champions Leaderboard & Impact Calculator**
  - Department eco-scores (`Electricity`, `Water`, `Waste`), badges, carbon footprint tracking (`/carbon`), and cost/CO₂ savings simulator (`/impact`).
- **Role-Based Access Control (RBAC)**
  - `Main Admin` (full access across all departments & sections), `Electricity Admin`, `Water Admin`, `Waste Admin` (section-scoped), and `Student` (read-only).
- **WhatsApp & Live Alerts**
  - Real-time Socket.IO notifications and Twilio WhatsApp alert integration for critical spikes, leakages, and full bins.

---

## 🛠️ Tech Stack

- **Frontend (`frontend/`):** React 18, Vite 6, Tailwind CSS v4, Recharts, Framer Motion, Socket.IO Client, Lucide Icons
- **Backend (`backend/`):** Node.js, Express, Socket.IO, MySQL (`mysql2`) with persistent JSON fallback, JWT (`jsonwebtoken`), `bcryptjs`, `@google/genai`
- **Database (`database/` & `backend/src/db/`):** MySQL schemas (`schema.sql`, `seed.sql`, `actions.sql`, `impact.sql`, `ranking.sql`, `weekly_department_records.sql`)

---

## 📁 Project Structure

```text
Eco-Nexa-AI/
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI, charts, liquid-glass, DataSourceSwitch
│   │   ├── context/        # AuthContext, CampusContext, ThemeContext, etc.
│   │   ├── data/           # DummySensor / simulated datasets
│   │   ├── lib/            # api.js, socket.js, roles.js, format.js
│   │   ├── pages/          # Overview, Electricity, Water, Waste, AI, WeeklyDepartmentData, etc.
│   │   └── App.jsx
│   ├── scripts/lint.mjs
│   └── tests/frontendFlows.test.mjs
├── backend/
│   └── src/
│       ├── config/         # MySQL connection & table initialization
│       ├── controllers/    # REST route handlers
│       ├── data/           # seedStore.js (demo) & departmentSubmissions.json (persistent)
│       ├── db/             # weekly_department_records.sql
│       ├── middleware/     # JWT auth & role checks
│       ├── routes/         # Express API routes
│       ├── services/       # Business logic, AI service, WhatsApp, reports
│       └── server.js       # Express + Socket.IO server
└── database/               # SQL schemas & seed files
```

---

## 🚀 Getting Started

### 1. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file inside `backend/` (optional for MySQL, Gemini AI, Google OAuth, and Twilio):
```env
PORT=5000
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_CLIENT_ID=your_google_client_id
# Optional MySQL (falls back to persistent local JSON + in-memory demo if omitted)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=ecocampus_ai
```
Start the backend server:
```bash
npm start
```
Backend runs on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### 3. Verification & Tests (Frontend)
```bash
cd frontend
npm run lint     # Validate all JS/JSX files
npm test         # Run automated RBAC & utility tests
npm run build    # Production build check
```

---

## 🔐 Demo Roles (Development)

| Role | Scope |
|---|---|
| **Main Admin** | Full access across all 12 departments & all 3 resource sections |
| **Electricity Admin** | Electricity monitoring & Electricity section weekly submissions |
| **Water Admin** | Water tank/leak monitoring & Water section weekly submissions |
| **Waste Admin** | Waste tracking, leaderboard & Waste section weekly submissions |
| **Student** | Read-only campus view (cannot submit/edit department records) |  p

---

## 🌐 Key API Endpoints

- `GET /api/health` — Backend & database status
- `GET /api/departments` — List all campus departments
- `GET /api/overview` — Campus overview metrics (DummySensor mode)
- `POST /api/auth/login` · `POST /api/auth/google` — Authentication
- `GET/POST /api/electricity`, `/api/water`, `/api/waste` — Resource telemetry
- `GET/POST/PUT /api/department-data` — Persistent weekly department submissions
- `GET /api/department-data/dashboard` — Isolated Department Data analytics bundle
- `POST /api/ai/chat` — Pramsathi AI assistant (`source: 'demo' | 'department'`)
