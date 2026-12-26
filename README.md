# SightAhead — Software Prototype

A software-first road-hazard monitoring prototype with:
- Next.js App Router frontend (dark command-center UI)
- FastAPI backend
- MongoDB event persistence (optional during local UI development)
- Simulated roadside units, LoRa message flow, oncoming-vehicle and stopped-vehicle scenarios

> This is a simulation. It does not connect to physical sensors or prove real-world detection accuracy.

## Project structure

```text
sightahead-prototype/
├── frontend/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── .env.local.example
│   └── package.json
└── backend/
    ├── app/
    │   ├── __init__.py
    │   └── main.py
    ├── .env.example
    └── requirements.txt
```

## Requirements

- Node.js 20.9+ (recommended for current Next.js)
- Python 3.10+
- MongoDB Community Server locally, or a MongoDB Atlas connection string

## 1. Start MongoDB

Local MongoDB default:
`mongodb://127.0.0.1:27017`

Or use your MongoDB Atlas connection string.

## 2. Start the FastAPI backend

Open a terminal in `backend/`:

### Windows PowerShell
```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

### macOS / Linux
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs  
Health check: http://localhost:8000/api/health

If MongoDB is unavailable, the API still runs with in-memory event storage. Set `MONGODB_URI` in `.env` to enable persistence.

## 3. Start the Next.js frontend

Open a second terminal in `frontend/`:

```bash
npm install
```

Copy `.env.local.example` to `.env.local`:
```powershell
Copy-Item .env.local.example .env.local
```
(or `cp .env.local.example .env.local` on macOS/Linux)

Then:
```bash
npm run dev
```

Open http://localhost:3000

## 4. Try the scenarios

Use the scenario buttons in the dashboard:
- **Oncoming vehicle** — simulates a vehicle detected from the opposite direction and a warning relayed between roadside units.
- **Stopped vehicle** — simulates a vehicle remaining inside the monitored stretch beyond a configured threshold.
- **Clear road** — clears active simulated hazards.

The dashboard calls the FastAPI backend. Each scenario creates an event record and updates the dashboard.

## API endpoints

- `GET /api/health` — service and database status
- `GET /api/dashboard` — unit status, counters, active alerts, recent events
- `POST /api/simulate` — run a named simulation scenario
- `GET /api/events` — recent event history
- `POST /api/reset` — clear active simulated state

Example:
```bash
curl -X POST http://localhost:8000/api/simulate \
  -H "Content-Type: application/json" \
  -d '{"scenario":"oncoming"}'
```

## Important next steps before a real-world pilot

1. Replace simulated sensor events with validated sensor input.
2. Define and test direction/entry/exit logic for the selected road geometry.
3. Add authentication, role-based access and audit logs.
4. Validate false-positive and missed-detection rates in a controlled test environment.
5. Obtain road-authority approval before any roadside installation.

No accident reduction, sensor accuracy, or field deployment claims should be made from this software simulation alone.
