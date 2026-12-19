"""Pure bin logic — unit-tested in tests/test_bin_logic.py. Mirrors src/lib/binLogic.ts."""
LOCK_THRESHOLD = 80.0
UNLOCK_THRESHOLD = 75.0
BIN_HEIGHT_CM = 100.0
PROXIMITY_TRIGGER_CM = 90.0

def fill_from_distance(distance_cm: float, height_cm: float = BIN_HEIGHT_CM) -> float:
    return round((1 - max(0.0, min(height_cm, distance_cm)) / height_cm) * 100, 1)

def distance_from_fill(fill_pct: float, height_cm: float = BIN_HEIGHT_CM) -> float:
    return round(height_cm * (1 - max(0.0, min(100.0, fill_pct)) / 100), 1)

def apply_hysteresis(fill_pct: float, currently_locked: bool) -> bool:
    """Lock at >=80, unlock only at <=75. Prevents flapping."""
    if not currently_locked and fill_pct >= LOCK_THRESHOLD: return True
    if currently_locked and fill_pct <= UNLOCK_THRESHOLD: return False
    return currently_locked

def lid_should_open(proximity_cm: float, locked: bool) -> bool:
    return (not locked) and proximity_cm <= PROXIMITY_TRIGGER_CM

def led_for_fill(fill_pct: float, sensor_status: str, locked: bool) -> str:
    if sensor_status != "online": return "red"
    if locked or fill_pct >= LOCK_THRESHOLD: return "red"
    if fill_pct >= 60: return "amber"
    return "green"

def sensor_is_faulty(distance_cm, consecutive_failures: int = 1) -> bool:
    return distance_cm is None or distance_cm < 0 or consecutive_failures >= 3

def waste_kg(fill_pct: float, capacity_litres: int, density: float = 0.18) -> float:
    return round(fill_pct / 100 * capacity_litres * density, 1)
