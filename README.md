# EcoBin AI — Smart Waste Management System

**30-Day Academic Project • 2nd Year Artificial Intelligence \& Machine Learning Engineering**

> Software-only simulation: \*\*no physical hardware required.\*\* All ultrasonic/proximity/lid/buzzer/LED readings are labelled \*\*SIMULATED\*\* unless a real ESP32 posts to `/sensor-readings`.

## Overview

Monitors virtual smart bins, simulates ultrasonic fill + proximity sensors with automatic lid \& 80%/75% hysteresis locking, detects *candidate* improper dumping with OpenCV+YOLO ROI persistence, and gives administrators a dashboard (map, charts, alerts, collections) to manage waste collection efficiently.

## Features

* 10 seeded smart bins (Bengaluru demo network) — live add/delete, fill simulation, person-approach lid logic
* **Hysteresis:** lock at ≥80%, unlock only at ≤75% after collection (buzzer + red LED when locked)
* AI camera panel: webcam / upload / sample frame, ROI outside bin, dwell-time threshold, pedestrian pass-through ignored, admin confirm/reject. **No facial recognition. Detection ≠ proof of illegal dumping.**
* Dashboard: total/active/full bins, average fill, collection-required, open alerts, Leaflet map, Recharts bin-wise + daily/weekly analytics, collection history, sensor status panel
* Alerts (full, collection-required, sensor-failure, improper-disposal, low-battery) with acknowledge/resolve; collections reset fill \& resolve alerts
* SQLite database (SQLAlchemy) in `data/smart\_waste.db`, auto-created + seeded on first startup, persists after restart

## Tech Stack

|Layer|Tech|
|-|-|
|Frontend (live preview)|Next.js 16, React, TypeScript, Tailwind CSS, Recharts, Leaflet, Lucide|
|Frontend (repo layout)|`frontend/` = same Next.js app (see Folder Structure)|
|Backend|Python FastAPI, SQLite, SQLAlchemy ORM, Pydantic|
|AI|OpenCV, Ultralytics YOLO (`yolov8n.pt`, downloads on first run)|
|Tests|pytest (backend) — bin logic, hysteresis, lid, sensor failure, alerts, collection reset, DB, API|

**Database: SQLite exclusively. No PostgreSQL/MySQL/MongoDB/cloud DB, no passwords.**

## Architecture \& Folder Structure

```
smart-waste-management/
├── frontend/            # Next.js app (in the hosted preview build this lives at repo root: src/)
│   └── src/app/page.tsx # dashboard, bins, map, camera, analytics, ops, docs views
├── backend/
│   ├── main.py          # FastAPI app, routes, startup seeding, Swagger (/docs)
│   ├── database.py      # SQLite engine (../data/smart\_waste.db)
│   ├── models.py        # User, Bin, SensorReading, DumpingEvent, Alert, CollectionLog (+FKs, indexes)
│   ├── schemas.py       # Pydantic validation
│   ├── bin\_logic.py     # 80/75 hysteresis, lid, LED, fill↔distance (pure, tested)
│   ├── ai\_detector.py   # OpenCV+YOLO webcam/video, ROI tracking, dwell events
│   ├── simulator.py     # simulated ultrasonic/proximity readings
│   ├── routes/          # (routes live in main.py for this compact academic build; see README note)
│   ├── tests/test\_bin\_logic.py
│   └── requirements.txt
├── data/                # smart\_waste.db auto-created here (gitignored)
├── README.md
├── .env.example
└── .gitignore
```

DB relations: `users 1—N bins`, `bins 1—N sensor\_readings/alerts/events/collections`, all FKs indexed, timestamps on every table.

## Windows Installation (PowerShell)

### Backend — FastAPI + SQLite + YOLO

```powershell
cd smart-waste-management\\backend
python -m venv venv
.\\venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# Swagger UI:  http://127.0.0.1:8000/docs
# SQLite auto-created + seeded at ..\\data\\smart\_waste.db on first startup
```

First YOLO run downloads `yolov8n.pt` (\~6 MB) automatically.

### Real AI detection (webcam or video file)

```powershell
cd smart-waste-management\\backend
.\\venv\\Scripts\\Activate.ps1
python ai\_detector.py --source 0 --persist-sec 20                 # laptop webcam
python ai\_detector.py --source ..\\street.mp4 --persist-sec 15 --bin-id 1
```

ROI defaults to the right-bottom rectangle (outside-bin zone). Tune with `--roi 0.52,0.48,0.94,0.92`.

### Frontend — Next.js

```powershell
cd smart-waste-management\\frontend   # hosted preview: project root (src/app)
npm install
npm run dev        # http://localhost:3000
```

> Note on the hosted preview: to run instantly without Python/Postgres, the Next.js build in this repo root serves the \*same API contract\* under `/api/\*` (dashboard, bins, simulate, alerts, events, collections, analytics) with identical bin\_logic. The Python `backend/` is the canonical FastAPI+SQLite+YOLO submission code for local Windows/VS Code use. Point the frontend at FastAPI by setting its API base to `http://127.0.0.1:8000` — endpoints mirror 1:1.

## Database Initialization

Automatic: `Base.metadata.create\_all()` + 10-bin seed on FastAPI startup (`python -c "import main"` also triggers it via TestClient in tests). Manual reset: delete `data\\smart\_waste.db` and restart — it reseeds. Data persists across restarts otherwise.

## Testing

```powershell
cd smart-waste-management\\backend
.\\venv\\Scripts\\Activate.ps1
pytest -q
```

Covers: fill↔distance, 80% lock, 75% unlock, lid open/close, sensor failure (3 bad reads), collection reset (via API), alert generation, DB operations, and API endpoints (dashboard/bins/simulate/collections/alerts/events/analytics).

## API Documentation

* FastAPI Swagger: http://127.0.0.1:8000/docs
* Key routes: `GET /dashboard`, `GET|POST /bins`, `DELETE /bins/{id}`, `POST /sensor-readings`, `GET /sensor-readings`, `POST /simulate` (tick/add\_waste/person/collect/fault), `GET|POST /collections`, `GET|PATCH /alerts/{id}`, `GET|POST /camera/events`, `PATCH /camera/events/{id}`, `GET /analytics`

## Demo Instructions (5 minutes)

1. Start backend (`uvicorn ...`) and/or open the live preview — dashboard is populated instantly.
2. **Smart Bins:** click *Person Approaches* (lid opens), *Person Leaves* (closes), *+10% Waste* repeatedly until ≥80% → bin locks, buzzer/LED red, critical alert appears.
3. **Collect Now** → fill resets to 0%, bin unlocks (≤75%), collection logged, alerts resolved.
4. **Inject Sensor Fault** on any bin → LED red, sensor-failure alert; *Repair Sensor* to restore.
5. **AI Camera:** pick Sample/Webcam/Upload → *Run Detection* → objects dwelling in the red ROI past the threshold become candidate events → *Create Event* → admin **Confirm/Reject** in the review list.
6. **Map \& Analytics:** Leaflet markers by fill colour; Recharts daily avg-fill vs collected-kg.
7. Run `pytest -q` to show tests passing.

## Known AI Detection Limitations

* YOLO knows COCO classes only; a new waste type may be misclassified (e.g. bag ↔ handbag).
* Dwell-time in ROI is a **heuristic**: a person tying a shoe, a parked scooter, or a delivery drop can false-positive; fast dumping can false-negative.
* Occlusion, rain/low light, camera shake degrade accuracy. **Ordinary object detection never proves illegal dumping** — every candidate requires human admin review (built into the UI).
* Tracking here is proximity-based (class + grid cell); production would use ByteTrack + ReID.
* Browser-panel detections in the hosted preview are **simulated overlays** (labelled as such) — real inference runs in `backend/ai\_detector.py`.

## Future Hardware Integration

ESP32 + HC-SR04 ultrasonic (fill), PIR/IR proximity (lid servo), buzzer + tri-colour LED, load cell (kg), LoRa/MQTT or HTTP POST to FastAPI `/sensor-readings`, solar + battery management, GPS-tracked collection trucks feeding route optimisation.

## .gitignore / .env

See `.env.example` (only `DATABASE\_URL` for the hosted Next.js adapter; the Python backend needs **no env vars** — SQLite file path is fixed in `database.py`).

