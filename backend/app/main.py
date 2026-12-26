from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

try:
    from pymongo import MongoClient, DESCENDING
    from pymongo.errors import PyMongoError
except Exception:  # Allows the app to start even if MongoDB driver is unavailable.
    MongoClient = None
    DESCENDING = -1
    PyMongoError = Exception

load_dotenv()

app = FastAPI(
    title="SightAhead API",
    description="Simulation API for a roadside hazard detection and early-warning network.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MONGO_URI = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017")
DB_NAME = os.getenv("DATABASE_NAME", "sightahead")
mongo_client = None
events_collection = None
mongo_connected = False

try:
    if MongoClient:
        mongo_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=1200)
        mongo_client.admin.command("ping")
        events_collection = mongo_client[DB_NAME]["events"]
        mongo_connected = True
except Exception:
    mongo_connected = False

memory_events: list[dict] = []
active_alerts: list[dict] = []
vehicles_detected = 128
avg_latency_ms = 184

UNITS = [
    {"id": "A", "name": "Roadside Unit A", "status": "ONLINE", "signal": "Strong", "location": "North approach"},
    {"id": "B", "name": "Roadside Unit B", "status": "ONLINE", "signal": "Strong", "location": "South approach"},
]

class ScenarioRequest(BaseModel):
    scenario: Literal["oncoming", "stopped", "clear"]

def utc_now() -> datetime:
    return datetime.now(timezone.utc)

def serialize_event(event: dict) -> dict:
    item = dict(event)
    item["timestamp"] = item["timestamp"].isoformat() if isinstance(item.get("timestamp"), datetime) else item.get("timestamp")
    item.pop("_id", None)
    return item

def save_event(event: dict) -> None:
    memory_events.insert(0, event)
    del memory_events[100:]
    if events_collection is not None:
        try:
            events_collection.insert_one(event.copy())
        except Exception:
            # In-memory state remains usable if the database becomes unavailable.
            pass

def get_recent_events(limit: int = 12) -> list[dict]:
    if events_collection is not None:
        try:
            docs = list(events_collection.find().sort("timestamp", DESCENDING).limit(limit))
            return [serialize_event(doc) for doc in docs]
        except Exception:
            pass
    return [serialize_event(e) for e in memory_events[:limit]]

def make_event(kind: str, severity: str, message: str, source: str) -> dict:
    return {
        "id": str(uuid.uuid4()),
        "type": kind,
        "severity": severity,
        "message": message,
        "source": source,
        "timestamp": utc_now(),
    }

@app.get("/")
def root():
    return {"name": "SightAhead API", "docs": "/docs", "simulation": True}

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "sightahead-api",
        "database": "connected" if mongo_connected else "memory-fallback",
        "simulation": True,
    }

@app.get("/api/dashboard")
def dashboard():
    events = get_recent_events(12)
    return {
        "status": "SIMULATION",
        "active_alerts": len(active_alerts),
        "vehicles_detected": vehicles_detected,
        "avg_latency_ms": avg_latency_ms,
        "units": UNITS,
        "alerts": [serialize_event(e) for e in active_alerts],
        "events": events,
        "traffic": [
            {"label": "08:00", "count": 12}, {"label": "09:00", "count": 18},
            {"label": "10:00", "count": 14}, {"label": "11:00", "count": 23},
            {"label": "12:00", "count": 19}, {"label": "13:00", "count": 27},
            {"label": "14:00", "count": 15},
        ],
    }

@app.post("/api/simulate")
def simulate(request: ScenarioRequest):
    global vehicles_detected, avg_latency_ms

    if request.scenario == "oncoming":
        event = make_event(
            "ONCOMING_VEHICLE", "HIGH",
            "Oncoming vehicle detected — warning relayed to Unit B",
            "Unit A → LoRa emulator → Unit B",
        )
        active_alerts.clear()
        active_alerts.append(event)
        vehicles_detected += 1
        avg_latency_ms = 176
        message = "Oncoming-vehicle scenario triggered. Unit B warning state activated."
    elif request.scenario == "stopped":
        event = make_event(
            "STOPPED_VEHICLE", "HIGH",
            "Possible stopped vehicle — zone occupancy timeout exceeded",
            "Unit A + Unit B timeout logic",
        )
        active_alerts.clear()
        active_alerts.append(event)
        vehicles_detected += 1
        avg_latency_ms = 192
        message = "Stopped-vehicle scenario triggered. Hazard warning state activated."
    else:
        active_alerts.clear()
        event = make_event(
            "ROAD_CLEAR", "CLEAR",
            "Monitored road segment clear — warning state reset",
            "SightAhead simulation engine",
        )
        avg_latency_ms = 164
        message = "Clear-road scenario triggered. Active hazard alerts cleared."

    save_event(event)
    return {"ok": True, "message": message, "event": serialize_event(event)}

@app.get("/api/events")
def events(limit: int = 20):
    if limit < 1 or limit > 100:
        raise HTTPException(status_code=400, detail="limit must be between 1 and 100")
    return {"items": get_recent_events(limit)}

@app.post("/api/reset")
def reset():
    active_alerts.clear()
    event = make_event("SYSTEM_RESET", "CLEAR", "Simulation state reset by operator", "Command center")
    save_event(event)
    return {"ok": True, "message": "Simulation reset.", "event": serialize_event(event)}
