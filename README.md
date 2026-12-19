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

**Database architecture:** SQLite is the project's database. No PostgreSQL, MySQL, or cloud database is required.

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
```

---

## Project Structure

```text
ecobin-ai-smart-waste-management/
│
├── backend/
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
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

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
