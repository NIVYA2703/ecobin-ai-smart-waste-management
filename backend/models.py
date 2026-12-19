from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    role = Column(String, default="admin")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    bins = relationship("Bin", back_populates="owner")

class Bin(Base):
    __tablename__ = "bins"
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    location_name = Column(String, default="Campus")
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    capacity_litres = Column(Integer, default=120)
    fill_level = Column(Float, default=0.0)
    status = Column(String, default="active", index=True)  # active|full|locked|faulty|maintenance
    sensor_status = Column(String, default="online")       # online|faulty|offline
    lid_open = Column(Boolean, default=False)
    locked = Column(Boolean, default=False)
    buzzer_on = Column(Boolean, default=False)
    led_color = Column(String, default="green")
    proximity_cm = Column(Float, default=240.0)
    distance_cm = Column(Float, default=90.0)
    battery = Column(Integer, default=92)
    zone = Column(String, default="Central", index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    owner = relationship("User", back_populates="bins")
    readings = relationship("SensorReading", back_populates="bin", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="bin", cascade="all, delete-orphan")
    events = relationship("DumpingEvent", back_populates="bin")
    collections = relationship("CollectionLog", back_populates="bin", cascade="all, delete-orphan")

class SensorReading(Base):
    __tablename__ = "sensor_readings"
    __table_args__ = (Index("ix_readings_bin_time", "bin_id", "recorded_at"),)
    id = Column(Integer, primary_key=True, index=True)
    bin_id = Column(Integer, ForeignKey("bins.id"), nullable=False, index=True)
    fill_level = Column(Float, nullable=False)
    distance_cm = Column(Float, nullable=False)
    proximity_cm = Column(Float, nullable=False)
    lid_open = Column(Boolean, default=False)
    locked = Column(Boolean, default=False)
    sensor_health = Column(String, default="ok")
    source = Column(String, default="simulated")  # always label simulated hardware
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())
    bin = relationship("Bin", back_populates="readings")

class DumpingEvent(Base):
    __tablename__ = "dumping_events"
    id = Column(Integer, primary_key=True, index=True)
    bin_id = Column(Integer, ForeignKey("bins.id"), nullable=True, index=True)
    camera_id = Column(String, default="CAM-01")
    object_class = Column(String, nullable=False)
    confidence = Column(Float, nullable=False)
    duration_sec = Column(Float, default=0.0)
    status = Column(String, default="pending", index=True)  # pending|confirmed|rejected
    source = Column(String, default="yolo")  # yolo|simulated|manual_upload
    notes = Column(String, default="")
    detected_at = Column(DateTime(timezone=True), server_default=func.now())
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    bin = relationship("Bin", back_populates="events")

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, index=True)
    bin_id = Column(Integer, ForeignKey("bins.id"), nullable=True, index=True)
    type = Column(String, nullable=False)  # full|collection_required|sensor_failure|improper_disposal
    severity = Column(String, default="warning")
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    status = Column(String, default="open", index=True)  # open|acknowledged|resolved
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    bin = relationship("Bin", back_populates="alerts")

class CollectionLog(Base):
    __tablename__ = "collection_logs"
    id = Column(Integer, primary_key=True, index=True)
    bin_id = Column(Integer, ForeignKey("bins.id"), nullable=False, index=True)
    collector_name = Column(String, default="Ravi Kumar")
    collected_at = Column(DateTime(timezone=True), server_default=func.now())
    fill_before = Column(Float, nullable=False)
    fill_after = Column(Float, default=0.0)
    waste_kg = Column(Float, default=0.0)
    notes = Column(String, default="")
    bin = relationship("Bin", back_populates="collections")
