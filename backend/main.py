"""EcoBin AI — FastAPI backend (SQLite exclusively). Run: uvicorn main:app --reload --port 8000 → /docs"""
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from database import engine, Base, get_db
import models, schemas
from bin_logic import *
from simulator import simulate_tick

app = FastAPI(title="EcoBin AI — Smart Waste Management", version="1.0.0",
              description="SQLite + SQLAlchemy + simulated sensors + YOLO candidate events. All hardware readings are SIMULATED unless posted by real devices to /sensor-readings.")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"], allow_methods=["*"], allow_headers=["*"])

SEED_BINS = [
    ("BIN-001","MG Road Smart Bin","MG Road, Bengaluru",12.9755,77.6050,240,86,"Central","online"),
    ("BIN-002","Indiranagar Metro Bin","Indiranagar Metro Gate 2",12.9784,77.6408,120,62,"East","online"),
    ("BIN-003","Koramangala Park Bin","Koramangala Park Entrance",12.9352,77.6245,120,34,"South","online"),
    ("BIN-004","Whitefield Tech Park Bin","ITPL Main Gate",12.9878,77.7360,240,91,"East","online"),
    ("BIN-005","Cubbon Park Bin","Cubbon Park — Library Side",12.9718,77.5946,120,18,"Central","online"),
    ("BIN-006","Hebbal Lake Bin","Hebbal Lake Parking",13.0459,77.5985,180,55,"North","faulty"),
    ("BIN-007","HSR Layout Market Bin","HSR Sector 2 Market",12.9121,77.6446,120,73,"South","online"),
    ("BIN-008","Malleshwaram Bin","8th Cross Malleshwaram",13.0035,77.5695,120,8,"North","online"),
    ("BIN-009","Electronic City Bin","Neeladri Road, E-City",12.8399,77.6738,240,47,"South","online"),
    ("BIN-010","Majestic Bus Stand Bin","Platform 4",12.9768,77.5709,240,79,"Central","online"),
]

@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)  # auto-create SQLite tables
    db = next(get_db())
    if db.query(models.Bin).count() == 0:
        user = models.User(name="Aarav Sharma (Student)", email="aarav@student.edu", role="admin")
        db.add(user); db.flush()
        for code,name,loc,lat,lng,cap,fill,zone,sensor in SEED_BINS:
            locked = apply_hysteresis(fill, False)
            b = models.Bin(code=code,name=name,location_name=loc,lat=lat,lng=lng,capacity_litres=cap,
                           fill_level=fill,zone=zone,sensor_status=sensor,locked=locked,buzzer_on=locked,
                           led_color=led_for_fill(fill,sensor,locked),distance_cm=distance_from_fill(fill),
                           status="locked" if locked else ("faulty" if sensor=="faulty" else "active"),owner_id=user.id)
            db.add(b); db.flush()
            db.add(models.SensorReading(bin_id=b.id,fill_level=fill,distance_cm=b.distance_cm,proximity_cm=230,locked=locked,source="simulated"))
            if locked: db.add(models.Alert(bin_id=b.id,type="full",severity="critical",title=f"FULL — {name} auto-locked",message=f"{fill}% ≥80% lock threshold (SIMULATED).",status="open"))
            if sensor=="faulty": db.add(models.Alert(bin_id=b.id,type="sensor_failure",severity="warning",title=f"Sensor failure — {name}",message="Ultrasonic sensor unstable (SIMULATED fault).",status="open"))
        db.commit()
    db.close()

def get_bin(db, bin_id):
    b = db.query(models.Bin).get(bin_id)
    if not b: raise HTTPException(404, "Bin not found")
    return b

def apply_reading(db, b: models.Bin, r: dict):
    was_locked = b.locked
    b.fill_level = r["fill_level"]; b.distance_cm = r["distance_cm"]; b.proximity_cm = r["proximity_cm"]
    b.locked = r["locked"]; b.lid_open = r["lid_open"] and b.sensor_status=="online"
    b.buzzer_on = b.locked and b.sensor_status=="online"
    b.led_color = led_for_fill(b.fill_level, b.sensor_status, b.locked)
    b.status = "faulty" if b.sensor_status=="faulty" else ("locked" if b.locked else "active")
    db.add(models.SensorReading(bin_id=b.id, **r, source="simulated"))
    if not was_locked and b.locked:
        db.add(models.Alert(bin_id=b.id,type="full",severity="critical",title=f"FULL — {b.name} auto-locked at 80%",message=f"Fill {b.fill_level}% (SIMULATED). Unlocks only at ≤75% after collection.",status="open"))
    elif 70 <= b.fill_level < 80 and not b.locked:
        db.add(models.Alert(bin_id=b.id,type="collection_required",severity="warning",title=f"Collection required — {b.name} {b.fill_level}%",message="Approaching 80% lock threshold.",status="open"))
    db.commit(); db.refresh(b); return b

@app.get("/")
def root(): return {"service":"EcoBin AI FastAPI","docs":"/docs","database":"SQLite (../data/smart_waste.db)","note":"Hardware readings are SIMULATED"}


@app.get("/dashboard", tags=["Dashboard"])
def dashboard(db: Session = Depends(get_db)):
    """Return complete dashboard data from the single SQLite database."""
    from datetime import datetime, timedelta

    # Fetch database records
    all_bins = db.query(models.Bin).order_by(models.Bin.id).all()

    all_alerts = (
        db.query(models.Alert)
        .order_by(desc(models.Alert.created_at))
        .limit(30)
        .all()
    )

    all_events = (
        db.query(models.DumpingEvent)
        .order_by(desc(models.DumpingEvent.detected_at))
        .limit(20)
        .all()
    )

    all_collections = (
        db.query(models.CollectionLog)
        .order_by(desc(models.CollectionLog.collected_at))
        .limit(100)
        .all()
    )

    all_readings = (
        db.query(models.SensorReading)
        .order_by(desc(models.SensorReading.recorded_at))
        .limit(400)
        .all()
    )

    def iso(value):
        return value.isoformat() if value else None

    # Convert database bin fields to frontend camelCase
    bins_data = [
        {
            "id": b.id,
            "code": b.code,
            "name": b.name,
            "locationName": b.location_name,
            "lat": b.lat,
            "lng": b.lng,
            "capacityLitres": b.capacity_litres,
            "fillLevel": b.fill_level,
            "status": b.status,
            "sensorStatus": b.sensor_status,
            "lidOpen": b.lid_open,
            "locked": b.locked,
            "buzzerOn": b.buzzer_on,
            "ledColor": b.led_color,
            "proximityCm": b.proximity_cm,
            "distanceCm": b.distance_cm,
            "battery": b.battery,
            "zone": b.zone,
            "createdAt": iso(b.created_at),
            "updatedAt": iso(b.updated_at),
        }
        for b in all_bins
    ]

    alerts_data = [
        {
            "id": a.id,
            "binId": a.bin_id,
            "type": a.type,
            "severity": a.severity,
            "title": a.title,
            "message": a.message,
            "status": a.status,
            "createdAt": iso(a.created_at),
            "resolvedAt": iso(a.resolved_at),
        }
        for a in all_alerts
    ]

    events_data = [
        {
            "id": e.id,
            "binId": e.bin_id,
            "cameraId": e.camera_id,
            "objectClass": e.object_class,
            "confidence": e.confidence,
            "durationSec": e.duration_sec,
            "status": e.status,
            "source": e.source,
            "notes": e.notes,
            "detectedAt": iso(e.detected_at),
            "reviewedAt": iso(e.reviewed_at),
        }
        for e in all_events
    ]

    collections_data = [
        {
            "id": c.id,
            "binId": c.bin_id,
            "collectorName": c.collector_name,
            "collectedAt": iso(c.collected_at),
            "fillBefore": c.fill_before,
            "fillAfter": c.fill_after,
            "wasteKg": c.waste_kg,
            "notes": c.notes,
        }
        for c in all_collections[:20]
    ]

    readings_data = [
        {
            "id": r.id,
            "binId": r.bin_id,
            "fillLevel": r.fill_level,
            "distanceCm": r.distance_cm,
            "proximityCm": r.proximity_cm,
            "lidOpen": r.lid_open,
            "locked": r.locked,
            "sensorHealth": r.sensor_health,
            "source": r.source,
            "recordedAt": iso(r.recorded_at),
        }
        for r in all_readings[:120]
    ]

    # Dashboard statistics
    total_bins = len(all_bins)

    stats = {
        "totalBins": total_bins,
        "activeBins": sum(
            1 for b in all_bins
            if b.sensor_status == "online" and not b.locked
        ),
        "fullBins": sum(
            1 for b in all_bins
            if b.fill_level >= 80 or b.locked
        ),
        "lockedBins": sum(1 for b in all_bins if b.locked),
        "faultyBins": sum(
            1 for b in all_bins if b.sensor_status == "faulty"
        ),
        "avgFill": round(
            sum(b.fill_level for b in all_bins) / total_bins, 1
        ) if total_bins else 0,
        "collectionRequired": sum(
            1 for b in all_bins if b.fill_level >= 70
        ),
        "openAlerts": sum(
            1 for a in all_alerts if a.status == "open"
        ),
        "pendingEvents": sum(
            1 for e in all_events if e.status == "pending"
        ),
        "totalWasteKg30d": round(
            sum(
                c.waste_kg for c in all_collections
                if c.collected_at and
                c.collected_at >= datetime.utcnow() - timedelta(days=30)
            ), 1
        ),
    }

    # Seven-day analytics
    daily = []

    today = datetime.utcnow().date()

    for i in range(6, -1, -1):
        target_day = today - timedelta(days=i)

        day_readings = [
            r for r in all_readings
            if r.recorded_at and r.recorded_at.date() == target_day
        ]

        day_collections = [
            c for c in all_collections
            if c.collected_at and c.collected_at.date() == target_day
        ]

        avg_fill = (
            round(
                sum(r.fill_level for r in day_readings)
                / len(day_readings), 1
            )
            if day_readings else 0
        )

        collected_kg = round(
            sum(c.waste_kg for c in day_collections), 1
        )

        daily.append({
            "date": (
                f"{target_day.strftime('%a')} "
                f"{target_day.day} {target_day.strftime('%b')}"
            ),
            "avgFill": avg_fill,
            "collectedKg": collected_kg,
            "readings": len(day_readings),
        })

    return {
        "stats": stats,
        "bins": bins_data,
        "alerts": alerts_data,
        "events": events_data,
        "collections": collections_data,
        "daily": daily,
        "readings": readings_data,
    }


@app.get("/bins", response_model=list[schemas.BinOut], tags=["Bins"])
def list_bins(db: Session = Depends(get_db)): return db.query(models.Bin).all()

@app.post("/bins", response_model=schemas.BinOut, status_code=201, tags=["Bins"])
def create_bin(payload: schemas.BinCreate, db: Session = Depends(get_db)):
    if db.query(models.Bin).filter_by(code=payload.code).first(): raise HTTPException(400,"code exists")
    b = models.Bin(**payload.model_dump(), distance_cm=distance_from_fill(payload.fill_level), locked=apply_hysteresis(payload.fill_level,False))
    db.add(b); db.commit(); db.refresh(b); return b

@app.delete("/bins/{bin_id}", tags=["Bins"])
def delete_bin(bin_id:int, db: Session = Depends(get_db)):
    b=get_bin(db,bin_id); db.delete(b); db.commit(); return {"ok":True}


@app.patch("/bins/{bin_id}", tags=["Bins"])
def update_bin(bin_id: int, payload: dict, db: Session = Depends(get_db)):
    b = get_bin(db, bin_id)

    field_mapping = {
        "name": "name",
        "locationName": "location_name",
        "zone": "zone",
        "capacityLitres": "capacity_litres",
        "sensorStatus": "sensor_status",
        "status": "status",
        "battery": "battery",
    }

    for frontend_key, database_key in field_mapping.items():
        if frontend_key in payload:
            setattr(b, database_key, payload[frontend_key])

    if b.sensor_status == "faulty":
        b.led_color = "red"
        b.buzzer_on = False

    db.commit()
    db.refresh(b)

    return {
        "bin": {
            "id": b.id,
            "code": b.code,
            "name": b.name,
            "locationName": b.location_name,
            "lat": b.lat,
            "lng": b.lng,
            "capacityLitres": b.capacity_litres,
            "fillLevel": b.fill_level,
            "status": b.status,
            "sensorStatus": b.sensor_status,
            "lidOpen": b.lid_open,
            "locked": b.locked,
            "buzzerOn": b.buzzer_on,
            "ledColor": b.led_color,
            "proximityCm": b.proximity_cm,
            "distanceCm": b.distance_cm,
            "battery": b.battery,
            "zone": b.zone,
        }
    }


@app.post("/sensor-readings", tags=["Sensor Readings"])
def post_reading(payload: schemas.ReadingCreate, db: Session = Depends(get_db)):
    """Real hardware (ESP32) OR simulator posts here."""
    b=get_bin(db,payload.bin_id)
    if sensor_is_faulty(payload.distance_cm if payload.sensor_health=="ok" else None):
        b.sensor_status="faulty"; b.led_color="red"; b.status="faulty"
        db.add(models.Alert(bin_id=b.id,type="sensor_failure",severity="warning",title=f"Sensor failure — {b.name}",message="No stable ultrasonic reading.",status="open")); db.commit()
        raise HTTPException(422,"Sensor reading flagged faulty")
    locked=apply_hysteresis(payload.fill_level,b.locked)
    return apply_reading(db,b,{"fill_level":payload.fill_level,"distance_cm":payload.distance_cm,"proximity_cm":payload.proximity_cm,"lid_open":lid_should_open(payload.proximity_cm,locked),"locked":locked,"sensor_health":"ok"})

@app.get("/sensor-readings", tags=["Sensor Readings"])
def readings(bin_id:int=None, db: Session = Depends(get_db)):
    q=db.query(models.SensorReading).order_by(desc(models.SensorReading.recorded_at)).limit(300)
    if bin_id: q=q.filter_by(bin_id=bin_id)
    return q.all()


@app.post("/simulate", tags=["Simulation"])
def simulate(payload: schemas.SimulateRequest, db: Session = Depends(get_db)):
    if payload.action == "tick":
        out = [
            apply_reading(db, b, simulate_tick(b))
            for b in db.query(models.Bin).all()
        ]
        return {
            "ok": True,
            "message": "SIMULATED tick applied",
            "bins": out
        }

    if payload.action == "dumping_sim":
        if payload.bin_id:
            get_bin(db, payload.bin_id)

        event = models.DumpingEvent(
            bin_id=payload.bin_id,
            camera_id=payload.camera_id,
            object_class=payload.object_class,
            confidence=max(0, min(1, payload.confidence)),
            duration_sec=max(0, payload.duration_sec),
            status="pending",
            source="simulated",
            notes=(
                "SIMULATED dumping-zone event. "
                "This does NOT prove illegal dumping and requires admin review. "
                "Real inference requires the AI detector."
            )
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return {"event": event}

    b = get_bin(db, payload.bin_id or 0)

    if payload.action == "add_waste":
        fill = max(0, min(100, b.fill_level + payload.amount))
        locked = apply_hysteresis(fill, b.locked)
        return apply_reading(db, b, {
            "fill_level": fill,
            "distance_cm": distance_from_fill(fill),
            "proximity_cm": 55,
            "lid_open": lid_should_open(55, locked),
            "locked": locked,
            "sensor_health": "ok"
        })

    if payload.action == "person":
        prox = 42 if payload.present else 235
        locked = b.locked
        return apply_reading(db, b, {
            "fill_level": b.fill_level,
            "distance_cm": b.distance_cm,
            "proximity_cm": prox,
            "lid_open": lid_should_open(prox, locked),
            "locked": locked,
            "sensor_health": "ok"
        })

    if payload.action == "fault":
        b.sensor_status = "faulty" if payload.faulty else "online"
        b.led_color = "red" if payload.faulty else "green"
        b.status = "faulty" if payload.faulty else "active"

        if payload.faulty:
            db.add(models.Alert(
                bin_id=b.id,
                type="sensor_failure",
                severity="warning",
                title=f"Sensor failure injected - {b.name}",
                message="SIMULATED fault injection for testing.",
                status="open"
            ))

        db.commit()
        db.refresh(b)
        return {"bin": b}

    if payload.action == "collect":
        return collect(b.id, schemas.CollectRequest(), db)

    if payload.action == "maintenance":
        b.status = "active" if payload.off else "maintenance"

        if payload.off:
            b.sensor_status = "online"

        db.commit()
        db.refresh(b)
        return {"bin": b}

    raise HTTPException(400, "unknown action")


@app.post("/collections", tags=["Collections"])
def collect(bin_id:int, payload: schemas.CollectRequest = schemas.CollectRequest(), db: Session = Depends(get_db)):
    b=get_bin(db,bin_id); kg=waste_kg(b.fill_level,b.capacity_litres); before=b.fill_level
    log=models.CollectionLog(bin_id=b.id,collector_name=payload.collector_name,fill_before=before,fill_after=0,waste_kg=kg,notes=payload.notes)
    db.add(log)
    db.query(models.Alert).filter_by(bin_id=b.id,status="open").update({"status":"resolved"})
    db.commit()
    updated=apply_reading(db,b,{"fill_level":0,"distance_cm":distance_from_fill(0),"proximity_cm":240,"lid_open":False,"locked":False,"sensor_health":"ok"})
    return {"bin":updated,"log":log}

@app.get("/collections", tags=["Collections"])
def collections(db: Session = Depends(get_db)): return db.query(models.CollectionLog).order_by(desc(models.CollectionLog.collected_at)).limit(100).all()

@app.get("/alerts", tags=["Alerts"])
def alerts(db: Session = Depends(get_db)): return db.query(models.Alert).order_by(desc(models.Alert.created_at)).limit(100).all()

@app.patch("/alerts/{alert_id}", tags=["Alerts"])
def patch_alert(alert_id:int, status:str, db: Session = Depends(get_db)):
    a=db.query(models.Alert).get(alert_id)
    if not a: raise HTTPException(404,"Alert not found")
    a.status=status; db.commit(); db.refresh(a); return a

@app.get("/camera/events", tags=["Camera / AI"])
def events(db: Session = Depends(get_db)): return db.query(models.DumpingEvent).order_by(desc(models.DumpingEvent.detected_at)).all()

@app.post("/camera/events", status_code=201, tags=["Camera / AI"])
def create_event(payload: schemas.EventCreate, db: Session = Depends(get_db)):
    e=models.DumpingEvent(**payload.model_dump()); db.add(e); db.commit(); db.refresh(e); return e

@app.patch("/camera/events/{event_id}", tags=["Camera / AI"])
def review_event(event_id:int, payload: schemas.EventReview, db: Session = Depends(get_db)):
    e=db.query(models.DumpingEvent).get(event_id)
    if not e: raise HTTPException(404,"Event not found")
    e.status=payload.status; e.notes=payload.notes or e.notes
    from datetime import datetime, timezone; e.reviewed_at=datetime.now(timezone.utc)
    if payload.status=="confirmed" and e.bin_id:
        db.add(models.Alert(bin_id=e.bin_id,type="improper_disposal",severity="warning",title="Improper disposal confirmed",message=f"{e.object_class} {e.confidence:.0%} • {e.duration_sec}s in ROI. Candidate ≠ proof — admin confirmed.",status="open"))
    db.commit(); db.refresh(e); return e


@app.get("/analytics", tags=["Analytics"])
def analytics(db: Session = Depends(get_db)):
    daily_rows = (
        db.query(
            func.date(models.SensorReading.recorded_at),
            func.avg(models.SensorReading.fill_level)
        )
        .group_by(func.date(models.SensorReading.recorded_at))
        .order_by(func.date(models.SensorReading.recorded_at))
        .all()
    )

    collection_rows = (
        db.query(models.CollectionLog)
        .order_by(desc(models.CollectionLog.collected_at))
        .limit(50)
        .all()
    )

    return {
        "daily_avg_fill": [
            {
                "date": str(day),
                "avg_fill": round(float(avg_fill or 0), 1)
            }
            for day, avg_fill in daily_rows
        ],
        "collections": [
            {
                "id": c.id,
                "bin_id": c.bin_id,
                "collector_name": c.collector_name,
                "collected_at": c.collected_at.isoformat() if c.collected_at else None,
                "fill_before": c.fill_before,
                "fill_after": c.fill_after,
                "waste_kg": c.waste_kg,
                "notes": c.notes
            }
            for c in collection_rows
        ]
    }
