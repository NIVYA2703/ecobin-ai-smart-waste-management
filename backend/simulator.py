"""Simulated sensor engine — clearly labelled SIMULATED everywhere."""
import random
from bin_logic import distance_from_fill, apply_hysteresis, lid_should_open

def simulate_tick(bin_obj) -> dict:
    """One ultrasonic + proximity reading for a bin. Returns dict to persist."""
    if bin_obj.sensor_status != "online":
        return {"fill_level": bin_obj.fill_level, "distance_cm": bin_obj.distance_cm,
                "proximity_cm": bin_obj.proximity_cm, "lid_open": False, "locked": bin_obj.locked, "sensor_health": "faulty"}
    delta = round(random.uniform(-2, 12), 1)
    fill = max(0.0, min(100.0, bin_obj.fill_level + delta))
    proximity = round(random.uniform(35, 75), 1) if random.random() < 0.25 else round(random.uniform(180, 260), 1)
    locked = apply_hysteresis(fill, bin_obj.locked)
    return {"fill_level": fill, "distance_cm": distance_from_fill(fill), "proximity_cm": proximity,
            "lid_open": lid_should_open(proximity, locked), "locked": locked, "sensor_health": "ok"}
