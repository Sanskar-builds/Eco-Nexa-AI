# Eco-Nexa AI — Frontend Architecture & Structure

Active frontend application built with **React 18 + Vite 6 + Tailwind CSS v4 + Socket.IO Client**.

## Directory Structure (`frontend/src/`)

| Folder | Role | Key Contents |
|---|---|---|
| `pages/` | Top-level route views | `OverviewPage`, `ElectricityPage`, `WaterPage`, `WastePage`, `AiPage`, `LeaderboardPage`, `ImpactPage`, `CarbonFootprintPage`, `ActionsPage`, `NotificationsPage`, `SettingsPage`, `WeeklyDepartmentDataPage`, `LoginPage`, `WelcomePage` |
| `components/` | Reusable & feature UI | `Layout.jsx`, `DataSourceSwitch.jsx`, `DepartmentEmptyState.jsx`, `CommandPalette.jsx`, `ThemeToggle.jsx`, `ui/`, `ai/`, `electricity/`, `water/`, `waste/`, `leaderboard/`, `actions/`, `login/`, `liquid-glass/`, `effects/`, `widgets/` |
| `context/` | Global React state | `AuthContext.jsx`, `CampusContext.jsx` (global `DummySensor Data` ↔ `Department Data` switch + Socket.IO), `NotificationContext.jsx`, `ThemeContext.jsx`, `CurtainRevealContext.jsx` |
| `lib/` | API, Socket, RBAC & utilities | `api.js` (Axios client), `socket.js`, `roles.js` (RBAC & route permissions), `format.js`, `carbonFactors.js`, `aiChatStorage.js`, `waterTankMeta.js`, `exports.js` |
| `data/` | DummySensor / simulated datasets | `electricityDemoData.js`, `electricityHeatmapData.js`, `waterDemoData.js`, `wasteDemoData.js`, `wasteSmartData.js`, `leaderboardDemoData.js`, `demoNotifications.js` |
| `App.jsx` & `main.jsx` | Router, providers & entry | Route definitions (`ShellRoute` RBAC guard) and React root mount |

> **Structure Note:** The existing `pages/`, `components/`, `context/`, and `lib/` layout is already modularized by domain inside `components/<feature>/`. Moving files into `modules/` or `layouts/` is intentionally avoided to preserve clean import stability.

## `next-app/` Directory Decision

- **Status:** **Unused UI scaffold** (Vite + TypeScript + React 19 + shadcn boilerplate, `version: 0.0.1`).
- **Role:** Not connected to `backend/` REST APIs, Socket.IO streams, or `Eco-Nexa-AI` routes.
- **Decision:** Keep `frontend/` as the sole active frontend application. Do not run or deploy `next-app/` for production; it can be archived or removed later without affecting the app.

## Scripts

```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run lint     # Parse & validate all JS/JSX files + imports
npm test         # Run automated frontend unit & RBAC flow tests
npm run build    # Production Vite bundle check
```
