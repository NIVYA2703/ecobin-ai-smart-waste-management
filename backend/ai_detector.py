"""
Real AI module: OpenCV + Ultralytics YOLO.
- Webcam (source 0) or uploaded video file.
- ROI = polygon/rectangle OUTSIDE the bin (dumping zone).
- Naive tracking by class+proximity across frames; dwell time in ROI >= persist_sec
  creates a *candidate* DumpingEvent. Detection does NOT prove illegal dumping.
- No facial recognition.

Usage:
  python ai_detector.py --source 0 --persist-sec 20
  python ai_detector.py --source street.mp4 --persist-sec 15 --bin-id 1
Install first: pip install -r requirements.txt  (downloads yolov8n.pt on first run)
"""
import argparse, time
import cv2

def in_roi(cx, cy, roi):
    x1, y1, x2, y2 = roi
    return x1 <= cx <= x2 and y1 <= cy <= y2

def run(source=0, persist_sec=20, roi=(0.52, 0.48, 0.94, 0.92), bin_id=None, model_path="yolov8n.pt"):
    from ultralytics import YOLO
    model = YOLO(model_path)
    cap = cv2.VideoCapture(source)
    if not cap.ok: raise SystemExit(f"Cannot open source {source!r}. Allow webcam permission or pass a video path.")
    tracks = {}  # key -> {"first_seen": t, "label":, "conf":, "cx":, "cy":}
    events = []
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)) or 1280
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)) or 720
    roi_px = (int(roi[0]*w), int(roi[1]*h), int(roi[2]*w), int(roi[3]*h))
    print(f"ROI(px)={roi_px} persist>={persist_sec}s — press q to quit. NOTE: candidate != proof of dumping.")
    while True:
        ok, frame = cap.read()
        if not ok: break
        results = model.track(frame, persist=True, verbose=False)[0]
        now = time.time()
        cv2.rectangle(frame, (roi_px[0], roi_px[1]), (roi_px[2], roi_px[3]), (0, 0, 255), 2)
        cv2.putText(frame, "DUMPING ZONE ROI", (roi_px[0]+6, roi_px[1]-8), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0,0,255), 2)
        seen = set()
        if results.boxes is not None:
            for box in results.boxes:
                cls = int(box.cls[0]); conf = float(box.conf[0]); label = model.names[cls]
                x1,y1,x2,y2 = [int(v) for v in box.xyxy[0]]
                cx, cy = (x1+x2)//2, (y1+y2)//2
                key = f"{label}-{cx//60}-{cy//60}"
                seen.add(key)
                if key not in tracks:
                    tracks[key] = {"first_seen": now, "label": label, "conf": conf}
                dwell = now - tracks[key]["first_seen"]
                color = (0,0,255) if (in_roi(cx,cy,roi_px) and dwell>=persist_sec) else (0,255,0)
                cv2.rectangle(frame,(x1,y1),(x2,y2),color,2)
                cv2.putText(frame,f"{label} {conf:.2f} {dwell:.0f}s",(x1,max(18,y1-6)),cv2.FONT_HERSHEY_SIMPLEX,0.55,color,2)
                if label != "person" and in_roi(cx,cy,roi_px) and dwell >= persist_sec and key not in [e["key"] for e in events]:
                    ev = {"key":key,"bin_id":bin_id,"camera_id":"CAM-01","object_class":label,
                          "confidence":round(conf,2),"duration_sec":round(dwell,1),"source":"yolo",
                          "notes":"YOLO + ROI persistence candidate. Requires admin review — does NOT prove illegal dumping."}
                    events.append(ev); print("CANDIDATE EVENT:", ev)
        tracks = {k:v for k,v in tracks.items() if k in seen}
        cv2.imshow("EcoBin AI — YOLO (q to quit)", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"): break
    cap.release(); cv2.destroyAllWindows()
    return events

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--source", default="0", help="0=webcam or video path")
    p.add_argument("--persist-sec", type=float, default=20)
    p.add_argument("--roi", default="0.52,0.48,0.94,0.92")
    p.add_argument("--bin-id", type=int, default=None)
    a = p.parse_args()
    src = int(a.source) if a.source.isdigit() else a.source
    run(src, a.persist_sec, tuple(float(x) for x in a.roi.split(",")), a.bin_id)
