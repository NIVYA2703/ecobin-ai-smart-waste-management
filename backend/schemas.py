from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class BinCreate(BaseModel):
    code: str = Field(..., examples=["BIN-011"])
    name: str
    location_name: str = "Campus"
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    capacity_litres: int = Field(120, ge=20, le=5000)
    fill_level: float = Field(10, ge=0, le=100)
    zone: str = "Central"

class BinOut(BinCreate):
    id: int; status: str; sensor_status: str; lid_open: bool; locked: bool
    buzzer_on: bool; led_color: str; proximity_cm: float; distance_cm: float; battery: int
    class Config: from_attributes = True

class ReadingCreate(BaseModel):
    bin_id: int; fill_level: float = Field(..., ge=0, le=100)
    distance_cm: float; proximity_cm: float; sensor_health: str = "ok"; source: str = "simulated"

class EventCreate(BaseModel):
    bin_id: Optional[int] = None; camera_id: str = "CAM-01"; object_class: str
    confidence: float = Field(..., ge=0, le=1); duration_sec: float = 0; source: str = "yolo"; notes: str = ""

class EventReview(BaseModel):
    status: str = Field(..., pattern="^(confirmed|rejected)$"); notes: Optional[str] = None

class AlertOut(BaseModel):
    id: int; bin_id: Optional[int]; type: str; severity: str; title: str; message: str; status: str; created_at: Optional[datetime] = None
    class Config: from_attributes = True

class CollectRequest(BaseModel):
    collector_name: str = "Ravi Kumar"; notes: str = "Collected via dashboard"


class SimulateRequest(BaseModel):
    action: str = "tick"
    bin_id: Optional[int] = None
    amount: float = 10
    present: bool = True
    faulty: bool = True
    off: bool = False
    camera_id: str = "CAM-01"
    object_class: str = "bag / box (simulated)"
    confidence: float = 0.85
    duration_sec: float = 35

