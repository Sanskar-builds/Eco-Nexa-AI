# EcoCampus AI API Reference

The existing API reference is maintained in [`backend/API_DOCS.md`](../backend/API_DOCS.md). That file remains the canonical source for the documented quick start, endpoint examples, request fields, and demo-mode notes. This page links to it so the reference is available from the repository's `docs/` directory without creating a second copy that can drift.

## Route audit

The route files and `backend/src/server.js` were checked against the canonical reference. The server mounts the feature routers below `/api`; the existing reference documents the main endpoints, but it does not yet list every route currently registered in the code.

### Additional registered routes not listed in `backend/API_DOCS.md`

- **Authentication:** `POST /api/auth/google`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`; `GET` and `POST /api/auth/users`; `GET /api/auth/admin-only`; `GET /api/auth/staff-only`.
- **Electricity:** `GET /api/electricity/unusual`, `/appliances`, `/schedules`, and `/classroom-alerts`; `POST /api/electricity/schedules` and `/classroom-check`.
- **Water:** `GET /api/water/leakages` and `/tanks`.
- **Impact:** `GET /api/impact/summary` and `PUT /api/impact/:id/verify` (the latter is an alias alongside the documented `PATCH` method).
- **Actions:** `GET /api/actions/`; `POST /api/actions/complaint`; `PUT` aliases for `/:id/assign`, `/complaints/:id/assign`, `/:id/status`, and `/complaints/:id/status`; `GET /api/actions/qr/:room` and `/whatsapp-logs`; `POST /api/actions/qr/:room`, `/whatsapp-alert`, and `/demo-incident`.
- **Rankings:** `GET /api/rankings/`, `/departments`, `/department/:id`, `/classes`, and `/rewards`. The server also mounts the same router at `/api/ranking`.
- **AI:** `GET /api/ai/suggestions`, `/report/monthly`, `/report/weekly`, `/report/full`, and `/report/export`; `POST /api/ai/suggestions`, `/report/weekly/refresh`, and `/waste-analysis`.
- **Department data:** `GET /api/department-data/` and `/dashboard`; `POST /api/department-data/`; `PUT /api/department-data/:id`.

## Authentication confirmed in route middleware

- `GET /api/auth/me` requires a Bearer token.
- `GET` and `POST /api/auth/users` require a Bearer token and the `admin` or `main_admin` role.
- `/api/auth/admin-only` requires a Bearer token and the `admin` or `main_admin` role; `/api/auth/staff-only` requires a Bearer token and the `admin` or `staff` role.
- Every `/api/department-data` route requires a Bearer token.
- The other listed route declarations do not attach `authenticateToken` middleware at the router level. Controller-level checks may still apply to specific operations.
- The shared authentication middleware returns `401` for missing or invalid/expired tokens and `403` for a role denial. The server's fallback handlers return `404` for unmatched routes and `500` for unhandled errors.

## Documentation gaps

The canonical reference does not yet describe the additional routes listed above. It also does not define response schemas or enumerate endpoint-specific error responses in one place. Controller response shapes and validation errors vary, so those details need a separate controller-level documentation pass before they can be stated consistently. No request payloads or response behavior for the additional routes are inferred on this page.
