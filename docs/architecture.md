# Eco-Nexa AI System Architecture

This document describes the implementation visible in the current source tree. It does not assume separate `frontend/routes`, `frontend/services`, or Socket.IO handler modules. The API endpoint reference is in [`docs/API.md`](./API.md), which points to the canonical [`backend/API_DOCS.md`](../backend/API_DOCS.md).

## System overview

The application has a React/Vite single-page frontend and a Node.js/Express backend. Express and Socket.IO share one HTTP server. The backend uses MySQL when it connects successfully; several repository modules have in-memory fallback paths, and weekly department submissions use a JSON file fallback. The browser calls REST endpoints and separately subscribes to Socket.IO events.

```mermaid
flowchart LR
  Browser["Browser"] --> React["React + Vite SPA<br/>frontend/src"]
  React --> Pages["Pages, shared components<br/>and React contexts"]
  Pages -->|"Axios HTTP /api"| Express["Express API<br/>backend/src/server.js"]
  Express --> Routes["Route modules"]
  Routes --> Auth["Auth middleware<br/>on selected routes"]
  Routes --> Controllers["Controllers"]
  Controllers --> Logic["Services and models"]
  Logic --> DbConfig["MySQL connection / fallback selection"]
  DbConfig -->|"connected"| MySQL[("MySQL ecocampus_ai")]
  DbConfig -->|"fallback"| Fallback["seedStore or weekly JSON file"]
  Express --- Socket["Socket.IO server<br/>attached to same HTTP server"]
  Pages <-->|"Socket.IO events"| Socket
```

## Frontend

- **Framework and entry:** React 18 with Vite. `frontend/src/main.jsx` mounts `App.jsx`; global CSS is in `frontend/src/index.css`.
- **Application structure:** route-level screens are in `src/pages/`; shared and feature-specific UI is in `src/components/`; reusable request, role, formatting, export, and socket helpers are in `src/lib/`; demo/fallback presentation data is in `src/data/`.
- **Routing:** `src/App.jsx` declares React Router routes. `/welcome` and `/login` are standalone. Dashboard routes use `ShellRoute`, which renders the shared `Layout` and checks a signed-in user's allowed route using `canAccessRoute()` from `src/lib/roles.js`. If no user is present, `ShellRoute` currently permits a guest preview. A signed-in user without route permission sees the restricted-workspace state. Unknown paths redirect to `/`.
- **API communication:** `src/lib/api.js` creates an Axios client. Its base URL is `VITE_API_URL` or `/api`, it uses a 15-second timeout, and its request interceptor attaches the token stored as `ecocampus_token`. The response interceptor unwraps normal responses and turns `{ success: false }` or HTTP failures into `ApiError` values.
- **Authentication and roles:** `AuthProvider` in `src/context/AuthContext.jsx` owns user/session state and login/register flows. `VITE_AUTH_MODE=api` uses backend authentication; if the variable is unset, the code selects demo mode. API-mode startup verifies a saved token with `/api/auth/me`. Role definitions and frontend route allowances live in `src/lib/roles.js`. Client-side route checks complement the backend middleware; they are not a replacement for server-side authorization.
- **Global state:** `App.jsx` composes `ThemeProvider`, `AuthProvider`, `CampusProvider`, `NotificationProvider`, and `CurtainRevealProvider`. Campus data, backend health, Socket.IO telemetry, and in-app toasts are managed primarily by `CampusContext`; notifications are handled by `NotificationContext`.

### Frontend request flow

```mermaid
sequenceDiagram
  actor User
  participant Page as React page/component
  participant Client as src/lib/api.js (Axios)
  participant Server as Express route/controller
  participant Logic as Service/model
  participant Store as MySQL or fallback store
  User->>Page: Open a module or submit an action
  Page->>Client: Call api method
  Client->>Client: Add Bearer token if ecocampus_token exists
  Client->>Server: HTTP request under /api
  Server->>Logic: Route invokes controller and domain logic
  Logic->>Store: Read or write data
  Store-->>Logic: Records/result
  Logic-->>Server: Controller response
  Server-->>Client: JSON or HTTP error
  Client-->>Page: Parsed data or ApiError
```

## Backend

- **Entry point and server:** `backend/src/server.js` loads environment variables, creates the Express app and Node HTTP server, attaches Socket.IO to that server, configures CORS/JSON parsing, registers system endpoints and API routers, then initializes the database before listening on `PORT` (default `5000`). The server starts the waste and water/power simulators and weekly-report scheduler after initialization resolves.
- **Routes and controllers:** `src/routes/` maps HTTP methods and paths to controller functions in `src/controllers/`. The route groups cover auth, electricity, water, waste, impact, actions, rankings (mounted at both `/api/rankings` and `/api/ranking`), AI, and department data. `server.js` also defines `/api/health`, `/api/departments`, and `/api/overview`. See [`docs/API.md`](./API.md) for the reference entry point and route audit.
- **Middleware:** `src/middleware/authMiddleware.js` verifies Bearer JWTs and provides role authorization. Route declarations apply it to selected auth/user routes and all department-data routes; other route declarations do not attach it at router level. Some controllers also perform their own user/department checks.
- **Business logic:** domain work is split between `src/services/` and `src/models/`. Examples include tracking, AI/reporting, actions, impact, rankings, and weekly department data. Controllers coordinate request parsing, service/model calls, HTTP responses, and some Socket.IO emissions. `src/scripts/` contains the scheduled telemetry simulators; `src/data/seedStore.js` holds the in-memory demo store.

### Authentication and role flow

```mermaid
flowchart TD
  User["User"] --> Login["Login page"]
  Login --> AuthContext["AuthProvider"]
  AuthContext --> Mode{"VITE_AUTH_MODE=api?"}
  Mode -->|"No / unset"| Demo["Create local demo session"]
  Mode -->|"Yes"| LoginAPI["POST /api/auth/login or /api/auth/google"]
  LoginAPI --> AuthController["authController verifies account"]
  AuthController --> Token["Return user and JWT"]
  Token --> Persist["Persist user and token in localStorage"]
  Demo --> Persist
  Persist --> Route["React Router ShellRoute"]
  Route --> FrontCheck["canAccessRoute for signed-in user"]
  FrontCheck --> Request["Axios sends Bearer token when present"]
  Request --> Middleware["authenticateToken on protected backend routes"]
  Middleware --> RoleCheck["authorizeRoles where configured"]
  RoleCheck --> Handler["Controller / service"]
```

The diagram represents the API-mode path and the separate demo-session path present in `AuthContext`. On the backend, the auth controller signs JWTs; `authenticateToken` returns `401` for missing or invalid/expired tokens, and `authorizeRoles` returns `403` when a configured role check fails. Route-level middleware coverage is selective, as described above.

## Database and persistence

- **Connection/configuration:** `backend/src/config/db.js` uses `mysql2/promise`. `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` configure the pool. If `DB_HOST` is absent, or pool acquisition/ping fails, `isMySqlConnected()` stays false and `server.js` still starts in demo mode. When MySQL connects, initialization also creates `weekly_department_records` if it does not already exist.
- **Core schema:** `database/schema.sql` defines `departments`, `electricity_records`, `water_records`, `waste_records`, and `users`. Electricity, water, and waste records reference `departments(id)` with cascading deletes. `users.department_id` references departments and becomes `NULL` on department deletion.
- **Feature schema:** `database/actions.sql` defines `complaints` and `action_history`; `action_history.complaint_id` references `complaints(id)` with cascading deletes. `database/impact.sql` defines `impact_records`, and `database/ranking.sql` defines `rankings`. `backend/src/db/weekly_department_records.sql` defines the weekly submission table; the equivalent creation statement is also run by DB initialization. In these SQL definitions, `impact_records.department_id`, `rankings.department_id`, and weekly-record department/user IDs do not declare foreign keys.
- **Module access:** `trackingService` reads/writes departments and electricity, water, and waste records. `authController` handles user persistence. The action, complaint, impact, and ranking models use the MySQL pool when connected and the in-memory `seedStore` otherwise. `departmentDataService` uses `weekly_department_records` with MySQL; without MySQL it reads/writes `backend/src/data/departmentSubmissions.json`. The generated weekly dashboard is built from those submitted records and is kept separate from the general demo records.
- **Seed data:** `database/seed.sql` provides MySQL seed rows. `backend/src/data/seedStore.js` provides the runtime in-memory demo records. The two are separate fallback sources, not a replication/synchronization mechanism.

### Verified data relationships

```mermaid
erDiagram
  departments ||--o{ electricity_records : has
  departments ||--o{ water_records : has
  departments ||--o{ waste_records : has
  departments o|--o{ users : assigns
  complaints ||--o{ action_history : tracks
  departments ||..o{ rankings : "joined in queries; no FK declared"
  departments ||..o{ impact_records : "department_id; no FK declared"
  departments ||..o{ weekly_department_records : "department_id; no FK declared"
```

Solid relationships above are declared as foreign keys in SQL. Dashed relationships indicate a department identifier or application-level join, not a declared database foreign key. The weekly table also stores submitter identifiers/details but has no declared user foreign key.

## Socket.IO and live updates

- **Server initialization:** `server.js` creates `SocketIOServer` using the same HTTP server as Express and `CLIENT_ORIGIN` for CORS (default `*`). It stores the Socket.IO instance on the Express app as `io`. The server connection handler logs connect/disconnect; the `backend/src/sockets/` directory currently has no handler implementation beyond its placeholder file.
- **Event producers:** resource controllers emit `iot:electricity`, `iot:water`, and `iot:waste` after successful create operations. Simulators emit `electricity-live-data`, `water-live-data`, and `waste-live-data` on their configured intervals; water/power logic can also emit `water-leakage-alert` and `classroom-power-alert`. Action controllers emit `action:new_complaint` and `action:updated`; department data writes emit `department_data:updated`. The AI service emits `report:weekly-updated` after weekly report refresh.
- **Frontend connection and consumers:** `src/lib/socket.js` lazily creates one Socket.IO client using `VITE_SOCKET_URL` (otherwise Socket.IO's default origin), preferring websocket then polling and allowing three reconnect attempts. `CampusContext` subscribes to connection state, resource/live telemetry, alert, action, and department-data events; handlers update live state/events and refresh department data where applicable. `NotificationContext` subscribes to selected resource, alert, and action events to create in-app notifications.
- **Observed event coverage:** a frontend listener for `report:weekly-updated` was not found in `CampusContext` or `NotificationContext`; no automatic client-side weekly-report update from that event is documented here. The frontend subscribes to events; no client-to-server business event emission was found in the inspected client socket helper/context code.

```mermaid
flowchart LR
  Sim["Backend telemetry simulators"] --> Emit["Socket.IO io.emit"]
  Controllers["Resource/action/department controllers"] --> Emit
  Services["Weekly report service"] --> Emit
  Emit -->|"named events"| SocketServer["Socket.IO on HTTP server"]
  SocketServer --> Client["frontend/src/lib/socket.js"]
  Client --> Campus["CampusContext<br/>telemetry, alerts, refreshes"]
  Client --> Notifications["NotificationContext<br/>in-app notifications"]
  Campus --> Views["Dashboard and module views"]
  Notifications --> Views
```

## Verification boundaries

This overview is based on the checked-in frontend/backend source, SQL files, and environment examples. A live MySQL server, actual production environment values, and production Socket.IO deployment were not inspected. SQL relationships are reported only where the repository declares them; runtime joins are identified separately. No claim is made that every backend route requires authentication.
