"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function BinMap({ bins, onSelect }: { bins: any[]; onSelect?: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current).setView([12.95, 77.62], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
  }, []);
  useEffect(() => {
    if (!layerRef.current) return;
    layerRef.current.clearLayers();
    bins.forEach((b) => {
      const color = b.sensorStatus === "faulty" ? "#dc2626" : b.locked ? "#dc2626" : b.fillLevel >= 80 ? "#ea580c" : b.fillLevel >= 60 ? "#f59e0b" : "#059669";
      const icon = L.divIcon({ className: "", html: `<div style="background:${color};color:#fff;border:2px solid #fff;border-radius:9999px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;box-shadow:0 4px 14px rgba(0,0,0,.35)">${Math.round(b.fillLevel)}%</div>`, iconSize: [34, 34], iconAnchor: [17, 17] });
      const m = L.marker([b.lat, b.lng], { icon }).bindPopup(`<b>${b.code} — ${b.name}</b><br/>${b.locationName}<br/>Fill: <b>${b.fillLevel}%</b> • ${b.locked ? "🔒 Locked (≥80%)" : b.lidOpen ? "Lid open" : "Lid closed"}<br/>Sensor: ${b.sensorStatus} (simulated)`);
      m.on("click", () => onSelect?.(b.id));
      m.addTo(layerRef.current);
    });
  }, [bins, onSelect]);
  return <div ref={ref} className="h-[420px] w-full rounded-2xl z-0" />;
}
