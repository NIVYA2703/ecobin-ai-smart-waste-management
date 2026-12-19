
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
=======
# EcoBin AI – Smart Waste Management System

An intelligent waste monitoring and management platform designed to improve waste collection efficiency through smart-bin monitoring, sensor simulation, automated alerts, and camera-based improper-disposal event review.

**Academic Project | Artificial Intelligence and Machine Learning | 2026**

---

## Project Overview

EcoBin AI is a Smart Waste Management System that provides a centralized dashboard to monitor smart dustbins, track their fill levels, identify bins requiring collection, and manage waste-disposal events.

The system uses a Next.js frontend, FastAPI backend, and SQLite database. It currently supports software-based sensor and camera simulations, with provision for future physical hardware and real-time computer vision integration.

## Key Features

### 1. Smart Bin Monitoring
- Monitor multiple smart bins from a centralized dashboard.
- View bin fill levels, locations, and operational status.
- Add, update, and delete bins.
- Simulate waste accumulation and person-proximity events.

### 2. Automatic Bin Locking
- Bin automatically locks when the fill level reaches 80%.
- Bin unlocks when its fill level is reduced to 75% or below.
- Locked-bin status is reflected through simulated LED and buzzer indicators.
- Prevents further simulated lid opening when a bin is full.

### 3. AI Camera Monitoring
- Camera interface for monitoring potential improper waste disposal.
- Supports the project's camera demonstration and event workflow.
- Candidate events can be reviewed by an administrator.
- Administrators can confirm or reject reported events.
- No facial recognition is used.

**Note:** Browser-based camera detections are currently simulated. Full real-time YOLO-based detection and physical camera integration remain future development work. A detected event is not proof of illegal disposal and requires human review.

### 4. Alerts and Notifications
- Full-bin alerts.
- Collection-required alerts.
- Sensor-failure alerts.
- Improper-disposal event alerts.
- Alert acknowledgement and resolution.

### 5. Waste Collection Management
- Record waste collection operations.
- Track fill levels before and after collection.
- Reset bin fill levels after collection.
- Maintain collection history.

### 6. Dashboard and Analytics
- Total, active, full, locked, and faulty bin statistics.
- Average bin fill level.
- Interactive bin location map.
- Waste monitoring charts.
- Collection history and analytics.

---

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | Next.js 16, React, TypeScript |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Maps | Leaflet |
| Icons | Lucide |
| Backend | Python, FastAPI |
| Database | SQLite |
| ORM | SQLAlchemy |
| Validation | Pydantic |
| Computer Vision Foundation | OpenCV |
| Testing | Pytest |
| Version Control | Git and GitHub |
>>>>>>> 9d64427307f074b728671d8a0f191b76a1f8e0c0

**Database architecture:** SQLite is the project's database. No PostgreSQL, MySQL, or cloud database is required.

<<<<<<< HEAD
## Architecture \& Folder Structure

=======
---

## System Architecture

```mermaid
flowchart TD
    A[Smart Bin Sensors - Simulated] --> B[FastAPI Backend]
    C[Camera Events - Simulated] --> B
    B --> D[Bin Monitoring Logic]
    D --> E[SQLite Database]
    E --> B
    B --> F[Next.js API Routes]
    F --> G[EcoBin AI Dashboard]
    G --> H[Monitoring and Analytics]
    G --> I[Alerts and Events]
    G --> J[Waste Collection Management]
>>>>>>> 9d64427307f074b728671d8a0f191b76a1f8e0c0
```

---

## Project Structure

```text
ecobin-ai-smart-waste-management/
│
├── backend/
<<<<<<< HEAD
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
=======
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── bin_logic.py
│   ├── ai_detector.py
│   ├── simulator.py
│   ├── requirements.txt
│   └── tests/
│       └── test_bin_logic.py
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   └── BinMap.tsx
│   └── lib/
│       └── binLogic.ts
│
>>>>>>> 9d64427307f074b728671d8a0f191b76a1f8e0c0
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
└── README.md
```
<<<<<<< HEAD

DB relations: `users 1—N bins`, `bins 1—N sensor\_readings/alerts/events/collections`, all FKs indexed, timestamps on every table.
=======
>>>>>>> 9d64427307f074b728671d8a0f191b76a1f8e0c0

The SQLite database is automatically created in the `data/` directory when the backend starts. Database files are excluded from Git.

---

## Installation and Setup

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/NIVYA2703/ecobin-ai-smart-waste-management.git
cd ecobin-ai-smart-waste-management
```

### 2. Start the FastAPI Backend

Open a terminal:

<<<<<<< HEAD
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

=======
```powershell
cd backend

python -m venv venv

.\venv\Scripts\Activate.ps1

pip install -r requirements.txt

python -m uvicorn main:app --reload --port 8000
```

Backend URL:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

### 3. Start the Next.js Frontend

Open a second terminal in the project root:

```powershell
npm install

npm run dev
```

Frontend URL:

`http://localhost:3000`

The frontend connects to the FastAPI backend using the `BACKEND_URL` environment variable.

For local development, create a `.env.local` file in the project root:

```env
BACKEND_URL=http://127.0.0.1:8000
```

### 4. Verify the Backend

Open:

`http://127.0.0.1:8000/`

The backend should return a successful health response.

---

## Bin Monitoring Logic

EcoBin AI uses a threshold-based bin locking mechanism.

| Fill Level | Bin Behaviour |
|---|---|
| Below 80% | Bin can operate normally |
| 80% or above | Bin automatically locks |
| 75% or below | Bin can unlock again |

The 80% locking and 75% unlocking thresholds create hysteresis, preventing repeated lock/unlock changes around a single threshold.

---

## Testing

Run backend tests from the `backend` directory:

```powershell
python -m pytest tests -q
```

The current backend test suite includes tests for the bin monitoring logic.

---

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend health check |
| GET | `/dashboard` | Dashboard information |
| GET / POST | `/bins` | Retrieve or create bins |
| PATCH | `/bins/{id}` | Update a bin |
| DELETE | `/bins/{id}` | Delete a bin |
| GET | `/alerts` | Retrieve alerts |
| PATCH | `/alerts/{id}` | Update alert status |
| GET / POST | `/collections` | Collection records |
| GET / POST | `/camera/events` | Camera event management |
| PATCH | `/camera/events/{id}` | Review camera events |
| POST | `/simulate` | Simulate bin operations |
| GET | `/analytics` | Analytics information |

---

## Current Development Status

**Implemented**
- Next.js dashboard and navigation.
- FastAPI backend.
- SQLite database integration.
- Smart-bin monitoring and simulation.
- Automatic locking threshold logic.
- Alert management.
- Waste collection records.
- Analytics and map interface.
- Camera event review workflow.
- Backend tests.

**Future Enhancements**
- ESP32-based smart-bin hardware integration.
- HC-SR04 ultrasonic fill-level sensors.
- PIR or IR proximity sensors.
- Servo-controlled physical dustbin lid.
- Physical LED and buzzer integration.
- Real-time YOLO computer vision integration.
- Live camera-based improper-disposal detection.
- IoT communication and remote monitoring.
- Optimized waste collection routes.

---

## Hardware Integration – Future Scope

The proposed hardware implementation may include:

- ESP32 microcontroller.
- HC-SR04 ultrasonic sensor.
- PIR/IR proximity sensor.
- Servo motor.
- Buzzer and LED indicators.
- Camera module.
- Suitable power supply.

These components are planned for future integration. The current project demonstrates the software workflow through simulation.

---

## Author

**Nivya J**

Artificial Intelligence and Machine Learning Engineering Student

GitHub: [NIVYA2703](https://github.com/NIVYA2703)

Project Repository: [EcoBin AI – Smart Waste Management System](https://github.com/NIVYA2703/ecobin-ai-smart-waste-management)

---

*EcoBin AI – Making Waste Management Smarter, One Bin at a Time.*

