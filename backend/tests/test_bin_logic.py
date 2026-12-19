import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from bin_logic import *
from fastapi.testclient import TestClient

def test_fill_from_distance():
    assert fill_from_distance(100) == 0.0
    assert fill_from_distance(0) == 100.0
    assert fill_from_distance(50) == 50.0

def test_lock_at_80():
    assert apply_hysteresis(80, False) is True
    assert apply_hysteresis(79.9, False) is False
    assert apply_hysteresis(95, False) is True

def test_unlock_only_at_75():
    assert apply_hysteresis(76, True) is True   # hysteresis: stays locked
    assert apply_hysteresis(75, True) is False  # unlocks
    assert apply_hysteresis(0, True) is False

def test_lid_logic():
    assert lid_should_open(50, False) is True
    assert lid_should_open(200, False) is False
    assert lid_should_open(50, True) is False  # locked bin stays closed

def test_sensor_failure():
    assert sensor_is_faulty(None) is True
    assert sensor_is_faulty(50, consecutive_failures=3) is True
    assert sensor_is_faulty(50, consecutive_failures=1) is False

def test_collection_kgs():
    assert waste_kg(100, 100) == 18.0

def test_api_endpoints():
    from main import app
    c = TestClient(app)
    assert c.get("/").status_code == 200
    dash = c.get("/dashboard"); assert dash.status_code == 200
    assert dash.json()["stats"]["totalBins"] >= 1
    bins = c.get("/bins").json(); assert len(bins) >= 1
    bid = bins[0]["id"]
    r = c.post("/simulate", json={"action":"add_waste","bin_id":bid,"amount":10}); assert r.status_code == 200
    r = c.post("/simulate", json={"action":"person","bin_id":bid,"present":True}); assert r.status_code == 200
    r = c.post(f"/collections?bin_id={bid}", json={"collector_name":"Test"}); assert r.status_code == 200
    assert r.json()["bin"]["fill_level"] == 0
    assert c.get("/alerts").status_code == 200
    assert c.get("/camera/events").status_code == 200
    assert c.get("/analytics").status_code == 200
