# EcoCampus AI — Backend API Reference

Base URL: `http://localhost:5000/api`

## Quick Start
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
> **Hackathon Mode:** If MySQL or `GEMINI_API_KEY` is not configured yet, the backend automatically runs with realistic in-memory seeded campus data and rule-based AI fallbacks so the frontend team is never blocked.

---

## Endpoints

### System & Overview
- `GET /api/health` — Server, DB mode (`mysql` or `in-memory-demo`), and AI status
- `GET /api/departments` — List campus departments
- `GET /api/overview` — Combined Electricity, Water, and Waste summary for the Admin Dashboard

### Authentication (`/api/auth`)
- `POST /api/auth/login` — `{ email, password }` (Demo accounts: `admin@ecocampus.edu` / `password123`, `student@ecocampus.edu` / `password123`)
- `POST /api/auth/register` — `{ name, email, password, role, department_id }`
- `GET /api/auth/me` — Bearer token required

### 1. Electricity Tracking (`/api/electricity`)
- `GET /api/electricity?department_id=1&month=2026-12` — Monthly/department/room records + unusual alerts
- `POST /api/electricity` — `{ department_id, room_number, month, kwh_used, baseline_kwh }`

### 2. Water Tracking (`/api/water`)
- `GET /api/water?department_id=1&leakage_only=true` — Tank levels, consumption, wastage, leakage alerts
- `POST /api/water` — `{ department_id, tank_name, tank_level_percent, liters_consumed, liters_wasted, leakage_detected }`

### 3. Waste Management (`/api/waste`)
- `GET /api/waste?department_id=1` — Wet/dry/recyclable waste in kg + recycling opportunities
- `POST /api/waste` — `{ department_id, wet_waste_kg, dry_waste_kg, recyclable_kg, notes }`

### 4 & 8. AI Analysis, Monthly Reports & Chatbot (`/api/ai`)
- `GET /api/ai/analysis` — Unusual consumption detection, recommendations, next-month forecast
- `GET /api/ai/report?month=2026-12` — Monthly sustainability report & comparisons
- `POST /api/ai/chat` — `{ message }` — Sustainability Q&A chatbot

### 5. Green Leaderboard (`/api/rankings`)
- `GET /api/rankings/leaderboard?month=2026-12` — Department & class-wise ranking, eco scores, badges, rewards
- `POST /api/rankings` — `{ department_id, class_or_room, month, electricity_score, water_score, waste_score, action_bonus }`

### 6. Impact Calculator (`/api/impact`)
- `GET /api/impact` — Saved impact scenarios + estimated vs verified totals
- `POST /api/impact/calculate` — Live preview `{ baseline_kwh, proposed_electricity_reduction_pct, baseline_water_liters, proposed_water_reduction_pct }`
- `POST /api/impact` — Save a new scenario
- `PATCH /api/impact/:id/verify` — `{ verified_kwh_saved, verified_water_saved_liters }`

### 7. Action Management (`/api/actions`)
- `GET /api/actions/complaints?status=Pending&category=leaking_tap` — List complaints
- `POST /api/actions/complaints` — `{ title, category, description, department_id, location, reported_by, priority }`
- `PATCH /api/actions/complaints/:id/assign` — `{ assigned_to, remarks, updated_by }`
- `PATCH /api/actions/complaints/:id/status` — `{ status: "Pending" | "In Progress" | "Resolved", remarks, updated_by }`
- `GET /api/actions/history?complaint_id=1` — Resolution history

### Real-time Socket.IO Events
- `iot:electricity` — Emitted when a new electricity reading is posted
- `iot:water` — Emitted when a new water reading is posted
- `iot:waste` — Emitted when a new waste log is posted
- `action:new_complaint` — Emitted when a new complaint is logged
- `action:updated` — Emitted when a complaint is assigned or status changes
