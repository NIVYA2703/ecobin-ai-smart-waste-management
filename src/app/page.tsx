"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Trash2, LayoutDashboard, MapPin, Camera, BarChart3, Bell, Truck, FlaskConical, BookOpen, Play, Pause, Plus, User, Lock, Unlock, Wrench, Check, X, AlertTriangle, Recycle, Cpu, Video, Upload, ScanLine, RefreshCw, Droplets, Battery, Navigation } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area, PieChart, Pie, Cell, Legend } from "recharts";

const BinMap = dynamic(() => import("@/components/BinMap"), { ssr: false, loading: () => <div className="h-[420px] grid place-items-center bg-emerald-50 rounded-2xl">Loading Leaflet map…</div> });

const SAMPLE_FRAMES = [
  "https://images.pexels.com/photos/19775307/pexels-photo-19775307.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  "https://images.pexels.com/photos/5820/kuala-lumpur-sidewalk-unsplash.jpg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
];
const SAMPLE2 = "https://images.pexels.com/photos/40084463/pexels-photo-40084463.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200";

type View = "overview" | "bins" | "map" | "camera" | "analytics" | "ops" | "docs";

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [live, setLive] = useState(true);
  const [toast, setToast] = useState("");
  const [selectedBin, setSelectedBin] = useState<number | null>(null);
  const [collector, setCollector] = useState("Ravi Kumar");
  const [newBin, setNewBin] = useState({ code: "", name: "", locationName: "", zone: "Central", capacityLitres: 120, fillLevel: 20, lat: 12.9716, lng: 77.5946 });
  const [thresholdSec, setThresholdSec] = useState(20);
  const [detections, setDetections] = useState<any[]>([]);
  const [camMode, setCamMode] = useState<"sample" | "webcam" | "upload">("sample");
  const [sampleIdx, setSampleIdx] = useState(0);
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [camLog, setCamLog] = useState<string[]>(["Camera module ready. ROI = red dashed zone OUTSIDE the bin. Pedestrians passing through in < threshold are ignored."]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<any>(null);

  async function load() {
    try {
      const r = await fetch("/api/dashboard", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Failed to load");
      setData(j); setError("");
      if (!selectedBin && j.bins?.[0]) setSelectedBin(j.bins[0].id);
    } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  useEffect(() => { if (!live) return; const t = setInterval(load, 6000); return () => clearInterval(t); }, [live]);

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(""), 4200); }
  async function api(path: string, body: any, method = "POST") {
    const r = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: method === "GET" ? undefined : JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "Request failed");
    return j;
  }
  async function act(body: any, msg: string) {
    try { await api("/api/simulate", body); showToast(msg); await load(); } catch (e: any) { showToast("Error: " + e.message); }
  }

  const bins = data?.bins || [];
  const stats = data?.stats || { totalBins: 0, activeBins: 0, fullBins: 0, avgFill: 0, collectionRequired: 0, openAlerts: 0, pendingEvents: 0, faultyBins: 0, totalWasteKg30d: 0 };
  const selBin = bins.find((b: any) => b.id === selectedBin) || bins[0];

  const pieData = useMemo(() => [
    { name: "Normal", value: bins.filter((b: any) => b.fillLevel < 60 && b.sensorStatus === "online").length, color: "#059669" },
    { name: "60–79% Warning", value: bins.filter((b: any) => b.fillLevel >= 60 && b.fillLevel < 80).length, color: "#f59e0b" },
    { name: "Full / Locked ≥80%", value: bins.filter((b: any) => b.fillLevel >= 80 || b.locked).length, color: "#dc2626" },
    { name: "Sensor faulty", value: bins.filter((b: any) => b.sensorStatus === "faulty").length, color: "#7c3aed" },
  ].filter(d => d.value > 0), [bins]);

  async function startWebcam() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setCamMode("webcam"); setCamLog(l => ["✓ Webcam started (your laptop camera). No facial recognition is used.", ...l]);
    } catch { setCamLog(l => ["Webcam permission denied / unavailable — use Upload or Sample Frame instead.", ...l]); showToast("Webcam unavailable — permission denied"); }
  }
  function stopWebcam() { streamRef.current?.getTracks?.().forEach((t: any) => t.stop()); setCamMode("sample"); }

  function runDetection(sourceLabel: string) {
    // BROWSER DEMO detections are simulated overlays. Real YOLO runs in backend/ai_detector.py
    const dets = [
      { label: "person", conf: 0.94, x: 18, y: 28, w: 14, h: 52, inROI: false, dwell: 3 },
      { label: "bag / handbag", conf: 0.87, x: 58, y: 62, w: 20, h: 22, inROI: true, dwell: thresholdSec + 18 },
      { label: "bottle", conf: 0.81, x: 66, y: 78, w: 9, h: 14, inROI: true, dwell: thresholdSec + 9 },
      { label: "car (background)", conf: 0.92, x: 78, y: 18, w: 18, h: 20, inROI: false, dwell: 2 },
    ];
    setDetections(dets);
    const inROI = dets.filter(d => d.inROI && d.dwell >= thresholdSec);
    setCamLog(l => [`[${new Date().toLocaleTimeString()}] Detection run on ${sourceLabel}: ${dets.length} objects. ${inROI.length} object(s) persisted in ROI ≥ ${thresholdSec}s → candidate dumping event (needs human review). Pedestrian with 3s dwell ignored.`, ...l]);
    showToast(`AI demo: ${inROI.length} candidate(s) in ROI — review below. Simulated overlay in browser; real YOLO in FastAPI backend.`);
  }

  async function createEventFromDetection(d: any) {
    try {
      await api("/api/events", { binId: selBin?.id, objectClass: d.label + " (browser-simulated overlay)", confidence: d.conf, durationSec: d.dwell, source: camMode === "webcam" ? "manual_upload" : "simulated", notes: `Generated from ${camMode} frame in live dashboard. Object dwelled ${d.dwell}s in ROI (threshold ${thresholdSec}s). SIMULATED browser detection — for real inference run backend YOLO. Does NOT prove illegal dumping.` });
      showToast("Dumping event created — pending admin review"); await load();
    } catch (e: any) { showToast(e.message); }
  }

  if (loading && !data) return <div className="min-h-screen grid place-items-center bg-[#07130d] text-emerald-100"><div className="text-center"><Recycle className="animate-spin mx-auto mb-4" size={44} /><p className="font-semibold">Seeding SQLite-style database & loading bins…</p><p className="text-sm opacity-70">First launch creates tables + sample data automatically.</p></div></div>;

  const nav = [
    { id: "overview" as View, label: "Overview", icon: LayoutDashboard },
    { id: "bins" as View, label: "Smart Bins", icon: Trash2, badge: stats.fullBins || undefined },
    { id: "map" as View, label: "Map & Routes", icon: MapPin },
    { id: "camera" as View, label: "AI Camera", icon: Camera, badge: stats.pendingEvents || undefined },
    { id: "analytics" as View, label: "Analytics", icon: BarChart3 },
    { id: "ops" as View, label: "Alerts & Collections", icon: Bell, badge: stats.openAlerts || undefined },
    { id: "docs" as View, label: "Setup & Docs", icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-[#f2f6f3] text-slate-900 lg:flex">
      {/* SIDEBAR */}
      <aside className="lg:w-72 lg:min-h-screen bg-[#0a1f14] text-white lg:sticky lg:top-0 lg:h-screen flex lg:flex-col flex-col shrink-0">
        <div className="p-5 flex items-center gap-3 border-b border-white/10">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500 grid place-items-center shadow-lg shadow-emerald-900"><Recycle /></div>
          <div><div className="font-black leading-tight">EcoBin AI</div><div className="text-[11px] text-emerald-200/70 leading-tight">Smart Waste Mgmt • 30-Day Project<br/>2nd Yr AI &amp; ML Engineering</div></div>
        </div>
        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {nav.map(n => (
            <button key={n.id} onClick={() => setView(n.id)} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap ${view === n.id ? "bg-emerald-500 text-white shadow" : "text-emerald-100/80 hover:bg-white/10"}`}>
              <n.icon size={18} /> {n.label} {n.badge ? <span className="ml-auto bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{n.badge}</span> : null}
            </button>
          ))}
        </nav>
        <div className="hidden lg:block mt-auto p-4 space-y-3">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-xs leading-relaxed">
            <b className="text-emerald-300">⚠ Simulated hardware</b><br />All ultrasonic / proximity / lid / buzzer readings on this page are <b>SIMULATED</b> in software. No physical bin is connected in this demo.
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-xs">
            <div className="flex justify-between"><span>Live polling</span><button onClick={() => setLive(!live)} className={`px-2 py-0.5 rounded-full font-bold ${live ? "bg-emerald-500" : "bg-slate-600"}`}>{live ? "ON • 6s" : "PAUSED"}</button></div>
            <div className="mt-2 text-emerald-100/60">API: /api/dashboard<br />FastAPI (local): :8000/docs</div>
          </div>
          <button onClick={() => act({ action: "tick" }, "Simulation tick: all bins updated with simulated sensor readings")} className="w-full bg-emerald-500 hover:bg-emerald-400 font-bold py-3 rounded-xl flex items-center justify-center gap-2"><Play size={16} /> Run Simulation Tick</button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        {/* TOPBAR */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3 justify-between">
          <div>
            <h1 className="font-black text-lg sm:text-xl capitalize">{view === "ops" ? "Alerts & Collections" : view === "camera" ? "AI Camera Monitoring" : view.replace("-", " ")}</h1>
            <p className="text-xs text-slate-500">{new Date().toLocaleString("en-IN")} • Bengaluru demo network • <span className="text-emerald-600 font-bold">{data ? "● Connected to API" : "Connecting…"}</span></p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <select value={collector} onChange={e => setCollector(e.target.value)} className="border rounded-xl px-3 py-2 text-sm bg-white"><option>Ravi Kumar</option><option>Priya Nair</option><option>Aarav Sharma</option></select>
            <button onClick={load} className="border rounded-xl px-3 py-2 text-sm font-semibold flex gap-1 items-center hover:bg-slate-50"><RefreshCw size={15} /> Refresh</button>
            <button onClick={() => act({ action: "tick" }, "Tick applied — watch fill levels, lid & lock logic update")} className="bg-slate-900 text-white rounded-xl px-3 py-2 text-sm font-semibold lg:hidden">▶ Tick</button>
            <span className="hidden md:inline bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold px-2 py-1 rounded-full">SIMULATED SENSORS</span>
          </div>
        </header>

        {error && <div className="m-4 bg-red-50 border border-red-300 text-red-800 rounded-xl p-4 text-sm">⚠ {error} — check database connection. Tables auto-create on first /api/dashboard call.</div>}
        {toast && <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl max-w-sm text-sm font-semibold">{toast}</div>}

        <div className="p-4 sm:p-6 space-y-6 max-w-[1400px] mx-auto">
          {/* logic banner always visible */}
          <div className="bg-[#0a1f14] text-white rounded-3xl p-5 grid md:grid-cols-4 gap-4">
            <div><div className="text-emerald-300 text-xs font-bold tracking-widest">HYSTERESIS LOGIC</div><p className="font-black text-2xl mt-1">Lock ≥80% • Unlock ≤75%</p><p className="text-xs text-white/60">Prevents rapid lock/unlock flapping. Try adding waste past 80, then collect.</p></div>
            <div className="flex items-center gap-3"><Cpu className="text-emerald-300" /><div><b>Ultrasonic (simulated)</b><p className="text-xs text-white/60">distanceCm → fill %</p></div></div>
            <div className="flex items-center gap-3"><Navigation className="text-emerald-300" /><div><b>Proximity ≤90cm</b><p className="text-xs text-white/60">→ lid auto-opens (if not locked)</p></div></div>
            <div className="flex items-center gap-3"><Bell className="text-emerald-300" /><div><b>Buzzer + LED</b><p className="text-xs text-white/60">Red when locked/faulty, amber ≥60%</p></div></div>
          </div>

          {view === "overview" && <>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { label: "Total Bins", val: stats.totalBins, sub: `${stats.activeBins} active online`, icon: Trash2, color: "bg-emerald-600" },
                { label: "Full / Locked", val: stats.fullBins, sub: "≥80% auto-locked", icon: Lock, color: "bg-red-600" },
                { label: "Average Fill", val: `${stats.avgFill}%`, sub: `${stats.collectionRequired} bins ≥70%`, icon: Droplets, color: "bg-sky-600" },
                { label: "Open Alerts", val: stats.openAlerts, sub: `${stats.pendingEvents} dumping events pending`, icon: Bell, color: "bg-amber-600" },
              ].map(c => (
                <div key={c.label} className="bg-white rounded-3xl p-5 shadow-sm border flex justify-between">
                  <div><div className="text-xs font-bold text-slate-500 uppercase tracking-wide">{c.label}</div><div className="text-3xl font-black mt-1">{c.val}</div><div className="text-xs text-slate-500 mt-1">{c.sub}</div></div>
                  <div className={`w-11 h-11 rounded-2xl ${c.color} text-white grid place-items-center h-fit`}><c.icon size={20} /></div>
                </div>
              ))}
            </div>

            <div className="grid xl:grid-cols-3 gap-5">
              <div className="xl:col-span-2 bg-white rounded-3xl p-5 border shadow-sm">
                <div className="flex justify-between items-center"><h3 className="font-black">Bin-wise Fill Level (%)</h3><button onClick={() => setView("bins")} className="text-emerald-700 text-sm font-bold">Manage bins →</button></div>
                <div className="h-72 mt-3"><ResponsiveContainer width="100%" height="100%"><BarChart data={bins.map((b: any) => ({ name: b.code.replace("BIN-", "#"), fill: b.fillLevel, locked: b.locked }))}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis domain={[0, 100]} unit="%" /><Tooltip /><Bar dataKey="fill" radius={[8, 8, 0, 0]}>{bins.map((b: any, i: number) => <Cell key={i} fill={b.sensorStatus === "faulty" ? "#7c3aed" : b.locked ? "#dc2626" : b.fillLevel >= 60 ? "#f59e0b" : "#059669"} />)}</Bar></BarChart></ResponsiveContainer></div>
                <p className="text-[11px] text-slate-400">Red = locked ≥80% • Amber ≥60% • Purple = sensor faulty • Green = normal. Data live from /api/dashboard.</p>
              </div>
              <div className="bg-white rounded-3xl p-5 border shadow-sm">
                <h3 className="font-black">Network Health</h3>
                <div className="h-52"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" innerRadius={52} outerRadius={78} paddingAngle={3}>{pieData.map((d: any, i: number) => <Cell key={i} fill={d.color} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div>
                <div className="grid grid-cols-2 gap-2 text-center text-sm"><div className="bg-slate-50 rounded-xl p-2"><b>{stats.faultyBins}</b><div className="text-[11px] text-slate-500">Faulty sensors</div></div><div className="bg-slate-50 rounded-xl p-2"><b>{stats.totalWasteKg30d} kg</b><div className="text-[11px] text-slate-500">Collected (logged)</div></div></div>
              </div>
            </div>

            <div className="grid xl:grid-cols-3 gap-5">
              <div className="bg-white rounded-3xl p-5 border xl:col-span-1">
                <h3 className="font-black mb-3">⚠ Open Alerts</h3>
                <div className="space-y-2 max-h-80 overflow-auto pr-1">
                  {(data?.alerts || []).filter((a: any) => a.status !== "resolved").slice(0, 6).map((a: any) => (
                    <div key={a.id} className="border rounded-2xl p-3 text-sm"><b>{a.title}</b><p className="text-xs text-slate-500 mt-0.5">{a.message}</p><div className="flex gap-2 mt-2"><button onClick={async () => { await api(`/api/alerts/${a.id}`, { status: "acknowledged" }, "PATCH"); load(); }} className="bg-slate-900 text-white text-xs px-2 py-1 rounded-lg">Acknowledge</button><button onClick={async () => { await api(`/api/alerts/${a.id}`, { status: "resolved" }, "PATCH"); showToast("Alert resolved"); load(); }} className="bg-emerald-600 text-white text-xs px-2 py-1 rounded-lg">Resolve</button></div></div>
                  )) || <p className="text-sm text-slate-500">No alerts</p>}
                </div>
              </div>
              <div className="bg-white rounded-3xl p-5 border xl:col-span-1">
                <h3 className="font-black mb-1">Recent Dumping Events</h3><p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 mb-3">Detection ≠ proof of illegal dumping. Admin review required.</p>
                <div className="space-y-2 max-h-72 overflow-auto">{(data?.events || []).slice(0, 5).map((e: any) => (
                  <div key={e.id} className="flex justify-between gap-2 border rounded-2xl p-3 text-sm"><div><b>{e.objectClass}</b><div className="text-xs text-slate-500">{Math.round(e.confidence * 100)}% conf • {e.durationSec}s in ROI • {e.source}</div></div><span className={`h-fit text-[11px] font-bold px-2 py-1 rounded-full ${e.status === "pending" ? "bg-amber-100 text-amber-800" : e.status === "confirmed" ? "bg-red-100 text-red-700" : "bg-slate-100"}`}>{e.status}</span></div>
                ))}</div>
                <button onClick={() => setView("camera")} className="mt-3 w-full border-2 border-emerald-600 text-emerald-700 font-bold py-2 rounded-xl">Open AI Camera Panel</button>
              </div>
              <div className="bg-white rounded-3xl p-5 border">
                <h3 className="font-black mb-3">Collection History</h3>
                <div className="space-y-2 max-h-80 overflow-auto">{(data?.collections || []).slice(0, 6).map((c: any) => (
                  <div key={c.id} className="flex justify-between text-sm border-b pb-2"><div><b>{bins.find((b: any) => b.id === c.binId)?.code || `Bin #${c.binId}`}</b><div className="text-xs text-slate-500">{c.collectorName} • {new Date(c.collectedAt).toLocaleDateString("en-IN")}</div></div><b className="text-emerald-700">{c.wasteKg} kg</b></div>
                ))}</div>
              </div>
            </div>
          </>}

          {view === "bins" && <>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => act({ action: "tick" }, "Simulation tick applied to all online bins")} className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-bold flex gap-2 items-center"><Play size={16} /> Tick All Bins (+ simulated waste)</button>
              <button onClick={() => act({ action: "tick", amount: -5 }, "Fill reduced by 5%")} className="bg-white border px-4 py-2.5 rounded-xl font-bold">−5% All</button>
              <button onClick={() => act({ action: "dumping_sim", binId: selBin?.id }, "Simulated dumping event created — check AI Camera / Overview")} className="bg-amber-500 text-white px-4 py-2.5 rounded-xl font-bold flex gap-2"><Camera size={16} /> Simulate Dumping Event</button>
            </div>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {bins.map((b: any) => (
                <div key={b.id} className={`bg-white rounded-3xl border shadow-sm overflow-hidden ${selectedBin === b.id ? "ring-2 ring-emerald-500" : ""}`}>
                  <div className="p-4 cursor-pointer" onClick={() => setSelectedBin(b.id)}>
                    <div className="flex justify-between"><div><div className="font-black">{b.code}</div><div className="text-xs text-slate-500">{b.name}</div></div><span className={`text-[11px] font-bold px-2 py-1 rounded-full h-fit ${b.locked ? "bg-red-100 text-red-700" : b.sensorStatus === "faulty" ? "bg-violet-100 text-violet-700" : "bg-emerald-100 text-emerald-700"}`}>{b.locked ? "🔒 LOCKED" : b.sensorStatus === "faulty" ? "SENSOR FAULTY" : b.status?.toUpperCase()}</span></div>
                    <div className="flex items-end gap-3 mt-4">
                      <div className="relative w-16 h-24 bg-slate-100 rounded-b-2xl rounded-t-lg border overflow-hidden shrink-0">
                        <div className={`absolute bottom-0 w-full transition-all ${b.locked ? "bg-red-500" : b.fillLevel >= 60 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ height: `${b.fillLevel}%` }} />
                        <div className={`absolute top-0 inset-x-0 h-3 ${b.lidOpen ? "bg-emerald-300 rotate-[-18deg] origin-left shadow" : "bg-slate-700"} transition-all`} />
                        <div className="absolute inset-0 grid place-items-center font-black text-white drop-shadow">{Math.round(b.fillLevel)}%</div>
                      </div>
                      <div className="text-xs space-y-1 flex-1">
                        <div className="flex justify-between"><span className="text-slate-500">📍 {b.locationName}</span></div>
                        <div>Zone: <b>{b.zone}</b> • {b.capacityLitres}L</div>
                        <div className="grid grid-cols-2 gap-1 mt-1">
                          <span className="bg-slate-50 rounded px-1.5 py-1">Ultrasonic* <b>{b.distanceCm}cm</b></span>
                          <span className="bg-slate-50 rounded px-1.5 py-1">Proximity* <b>{b.proximityCm}cm</b></span>
                          <span className="bg-slate-50 rounded px-1.5 py-1">Lid: <b>{b.lidOpen ? "OPEN" : "closed"}</b></span>
                          <span className="bg-slate-50 rounded px-1.5 py-1 flex items-center gap-1"><span className={`w-2.5 h-2.5 rounded-full inline-block ${b.ledColor === "red" ? "bg-red-500" : b.ledColor === "amber" ? "bg-amber-500" : "bg-emerald-500"}`} /> LED {b.ledColor} {b.buzzerOn && "• 🔊 buzzer"}</span>
                        </div>
                        <div className="flex items-center gap-1 text-slate-500"><Battery size={13} /> {b.battery}% simulated battery</div>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full mt-3 overflow-hidden"><div className={`h-full ${b.fillLevel >= 80 ? "bg-red-500" : b.fillLevel >= 60 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${b.fillLevel}%` }} /></div>
                    <div className="flex justify-between text-[10px] text-slate-400 mt-1"><span>0%</span><span>75% unlock ↓</span><span className="text-red-500 font-bold">80% lock ↑</span><span>100%</span></div>
                  </div>
                  <div className="px-4 pb-4 grid grid-cols-2 gap-2">
                    <button disabled={b.locked} onClick={() => act({ action: "person", binId: b.id, present: true }, `${b.code}: person approached → lid opens (simulated)`)} className="bg-emerald-50 border border-emerald-200 text-emerald-800 py-2 rounded-xl text-xs font-bold disabled:opacity-40 flex items-center justify-center gap-1"><User size={13} /> Person Approaches</button>
                    <button onClick={() => act({ action: "person", binId: b.id, present: false }, `${b.code}: person left → lid closes`)} className="bg-white border py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1"><User size={13} /> Person Leaves</button>
                    <button disabled={b.locked} onClick={() => act({ action: "add_waste", binId: b.id, amount: 10 }, `+10% waste added to ${b.code} (simulated)`)} className="bg-slate-900 text-white py-2 rounded-xl text-xs font-bold disabled:opacity-40">+10% Waste</button>
                    <button onClick={() => act({ action: "collect", binId: b.id, collectorName: collector }, `${b.code} collected by ${collector} — fill reset to 0%, unlocked`)} className="bg-emerald-600 text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1"><Truck size={13} /> Collect Now</button>
                    <button onClick={() => act({ action: "fault", binId: b.id, faulty: b.sensorStatus !== "faulty" }, b.sensorStatus === "faulty" ? "Sensor restored online" : "Sensor FAULT injected (for testing)")} className="border py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1"><Wrench size={13} /> {b.sensorStatus === "faulty" ? "Repair Sensor" : "Inject Sensor Fault"}</button>
                    <button onClick={async () => { if (confirm(`Delete ${b.code}?`)) { await fetch(`/api/bins/${b.id}`, { method: "DELETE" }); showToast("Bin deleted"); load(); } }} className="border border-red-200 text-red-600 py-2 rounded-xl text-xs font-bold">Delete Bin</button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={async (e) => { e.preventDefault(); try { await api("/api/bins", newBin); showToast("New smart bin added — appears on map & dashboard"); setNewBin({ ...newBin, code: "", name: "" }); load(); } catch (err: any) { showToast(err.message); } }} className="bg-white rounded-3xl border p-5">
              <h3 className="font-black flex gap-2 items-center"><Plus /> Add New Smart Bin</h3>
              <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-3">
                <input required placeholder="Code BIN-011" value={newBin.code} onChange={e => setNewBin({ ...newBin, code: e.target.value })} className="border rounded-xl px-3 py-2.5" />
                <input required placeholder="Name" value={newBin.name} onChange={e => setNewBin({ ...newBin, name: e.target.value })} className="border rounded-xl px-3 py-2.5" />
                <input placeholder="Location" value={newBin.locationName} onChange={e => setNewBin({ ...newBin, locationName: e.target.value })} className="border rounded-xl px-3 py-2.5" />
                <select value={newBin.zone} onChange={e => setNewBin({ ...newBin, zone: e.target.value })} className="border rounded-xl px-3 py-2.5"><option>Central</option><option>East</option><option>North</option><option>South</option><option>West</option></select>
                <label className="text-xs">Initial fill %<input type="number" min={0} max={100} value={newBin.fillLevel} onChange={e => setNewBin({ ...newBin, fillLevel: Number(e.target.value) })} className="border rounded-xl px-3 py-2.5 w-full mt-0.5" /></label>
                <button className="bg-emerald-600 text-white font-bold rounded-xl">Add Bin</button>
              </div>
              <p className="text-xs text-slate-500 mt-2">New bins get simulated ultrasonic + proximity sensors, default coordinates near Cubbon Park (edit lat/lng in FastAPI backend). *All sensor values are simulated.</p>
            </form>
          </>}

          {view === "map" && <>
            <div className="bg-white rounded-3xl border p-4">
              <div className="flex flex-wrap justify-between gap-2 mb-3"><div><h3 className="font-black">Interactive Bin Map — Bengaluru</h3><p className="text-xs text-slate-500">Marker colour = status. Click a marker, then use controls. Tiles: OpenStreetMap / Leaflet.</p></div><div className="flex gap-3 text-xs font-bold"><span><span className="inline-block w-3 h-3 rounded-full bg-emerald-600" /> Normal</span><span><span className="inline-block w-3 h-3 rounded-full bg-amber-500" /> 60–79%</span><span><span className="inline-block w-3 h-3 rounded-full bg-red-600" /> Full/Locked</span></div></div>
              <BinMap bins={bins} onSelect={(id) => { setSelectedBin(id); showToast(`Selected ${bins.find((b: any) => b.id === id)?.code}`); }} />
            </div>
            {selBin && <div className="bg-white rounded-3xl border p-5 flex flex-wrap gap-4 items-center justify-between">
              <div><b>Selected:</b> {selBin.code} — {selBin.name} • {selBin.fillLevel}% • {selBin.locationName}</div>
              <div className="flex gap-2"><button onClick={() => act({ action: "collect", binId: selBin.id, collectorName: collector }, "Collected from map selection")} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold">Collect This Bin</button><button onClick={() => setView("bins")} className="border px-4 py-2 rounded-xl font-bold">Full Controls</button></div>
            </div>}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm"><b>Route suggestion (simulated):</b> Prioritise locked bins first: {bins.filter((b: any) => b.locked).map((b: any) => b.code).join(", ") || "none"} → then ≥70%: {bins.filter((b: any) => b.fillLevel >= 70 && !b.locked).map((b: any) => b.code).join(", ") || "none"}. In production, feed these coordinates to a routing API.</div>
          </>}

          {view === "camera" && <>
            <div className="grid xl:grid-cols-3 gap-5">
              <div className="xl:col-span-2 bg-slate-950 rounded-3xl overflow-hidden border shadow">
                <div className="flex flex-wrap gap-2 p-3 bg-slate-900 text-white items-center">
                  <span className="font-bold flex gap-2 items-center"><Video size={17} /> CAM-01 • MG Road Bin ROI</span>
                  <span className="ml-auto flex gap-1 flex-wrap">
                    <button onClick={() => { setCamMode("sample"); setDetections([]); }} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${camMode === "sample" ? "bg-emerald-500" : "bg-white/10"}`}>Sample Frame</button>
                    <button onClick={startWebcam} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${camMode === "webcam" ? "bg-red-500" : "bg-white/10"}`}>● Webcam</button>
                    <label className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${camMode === "upload" ? "bg-emerald-500" : "bg-white/10"}`}>Upload<input type="file" accept="image/*,video/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) { setUploadedUrl(URL.createObjectURL(f)); setCamMode("upload"); setDetections([]); } }} /></label>
                    {camMode === "webcam" && <button onClick={stopWebcam} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white/10">Stop</button>}
                  </span>
                </div>
                <div className="relative aspect-video bg-black">
                  {camMode === "webcam" ? <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    : camMode === "upload" && uploadedUrl ? (uploadedUrl.startsWith("blob:") && uploadedUrl.includes("") ? <img src={uploadedUrl} className="w-full h-full object-contain" alt="uploaded" /> : <img src={uploadedUrl} className="w-full h-full object-contain" alt="uploaded" />)
                    : <img src={sampleIdx === 0 ? SAMPLE_FRAMES[0] : SAMPLE2} className="w-full h-full object-cover" alt="Sample street bins frame" />}
                  {/* ROI */}
                  <div className="absolute border-2 border-dashed border-red-500 bg-red-500/10 rounded" style={{ left: "52%", top: "48%", width: "42%", height: "44%" }}>
                    <span className="absolute -top-6 left-0 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">DUMPING ZONE (ROI) — outside bin</span>
                  </div>
                  <div className="absolute border-2 border-emerald-400 bg-emerald-400/10 rounded" style={{ left: "8%", top: "52%", width: "26%", height: "40%" }}><span className="absolute -top-6 left-0 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">BIN AREA</span></div>
                  {detections.map((d: any, i: number) => (
                    <div key={i} className={`absolute border-2 rounded ${d.inROI ? "border-red-500" : "border-cyan-400"}`} style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.w}%`, height: `${d.h}%` }}>
                      <span className={`absolute -top-5 left-0 text-[10px] font-bold px-1.5 py-0.5 rounded text-white whitespace-nowrap ${d.inROI ? "bg-red-600" : "bg-cyan-600"}`}>{d.label} {Math.round(d.conf * 100)}% • {d.dwell}s{d.inROI ? " • IN ROI" : ""}</span>
                    </div>
                  ))}
                  <div className="absolute top-2 right-2 bg-black/70 text-white text-[11px] px-2 py-1 rounded font-mono">{new Date().toLocaleTimeString()} • {camMode.toUpperCase()}</div>
                </div>
                <div className="p-4 bg-slate-900 text-white flex flex-wrap gap-3 items-center">
                  <label className="text-xs">ROI persistence threshold: <b className="text-emerald-300">{thresholdSec}s</b><input type="range" min={5} max={60} value={thresholdSec} onChange={e => setThresholdSec(Number(e.target.value))} className="block w-44 accent-emerald-500" /></label>
                  <button onClick={() => runDetection(camMode)} className="bg-emerald-500 hover:bg-emerald-400 font-black px-4 py-2.5 rounded-xl flex gap-2 items-center"><ScanLine size={17} /> Run Detection</button>
                  {camMode === "sample" && <button onClick={() => setSampleIdx(sampleIdx === 0 ? 1 : 0)} className="bg-white/10 px-3 py-2.5 rounded-xl text-sm font-bold">Switch Sample Frame</button>}
                  <select value={selBin?.id || ""} onChange={e => setSelectedBin(Number(e.target.value))} className="bg-white/10 rounded-xl px-3 py-2.5 text-sm">{bins.map((b: any) => <option key={b.id} value={b.id} className="text-black">{b.code} camera zone</option>)}</select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-amber-50 border border-amber-300 rounded-3xl p-4 text-sm">
                  <b>Honest AI labelling (required)</b>
                  <ul className="list-disc ml-5 mt-1 text-xs space-y-1 text-amber-900">
                    <li><b>This browser panel:</b> detections are <b>simulated overlays</b> so the UI works without a Python server.</li>
                    <li><b>Real YOLO:</b> run <code>backend/ai_detector.py</code> (Ultralytics + OpenCV) locally — it tracks real objects across webcam/video frames.</li>
                    <li>Object detection + persistence <b>does NOT prove</b> illegal dumping. Admin must confirm/reject.</li>
                    <li>No facial recognition. Persons are detected only as class “person”.</li>
                  </ul>
                </div>
                <div className="bg-white rounded-3xl border p-4">
                  <h3 className="font-black">Detection Results</h3>
                  {detections.length === 0 ? <p className="text-sm text-slate-500 mt-2">No detection run yet. Press “Run Detection”.</p> : detections.map((d: any, i: number) => (
                    <div key={i} className={`border rounded-2xl p-3 mt-2 text-sm ${d.inROI && d.dwell >= thresholdSec ? "border-red-300 bg-red-50" : ""}`}>
                      <div className="flex justify-between"><b>{d.label}</b><span>{Math.round(d.conf * 100)}% • {d.dwell}s dwell</span></div>
                      <div className="text-xs text-slate-500">{d.inROI ? `Inside ROI for ${d.dwell}s (≥${thresholdSec}s) → candidate event` : "Outside ROI / brief pass-through → ignored"}</div>
                      {d.inROI && d.dwell >= thresholdSec && <button onClick={() => createEventFromDetection(d)} className="mt-2 bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg">Create Dumping Event from this Detection</button>}
                    </div>
                  ))}
                </div>
                <div className="bg-slate-900 text-emerald-200 rounded-3xl p-4 font-mono text-[11px] h-44 overflow-auto">{camLog.map((l, i) => <div key={i} className="mb-1.5">› {l}</div>)}</div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border p-5">
              <h3 className="font-black">Dumping Events — Admin Review</h3>
              <div className="grid md:grid-cols-2 gap-3 mt-3">
                {(data?.events || []).map((e: any) => (
                  <div key={e.id} className="border rounded-2xl p-4">
                    <div className="flex justify-between"><b>{e.objectClass}</b><span className={`text-[11px] font-bold px-2 py-1 rounded-full ${e.status === "pending" ? "bg-amber-100 text-amber-800" : e.status === "confirmed" ? "bg-red-100 text-red-700" : "bg-slate-100"}`}>{e.status.toUpperCase()}</span></div>
                    <div className="text-xs text-slate-500 mt-1">{e.cameraId} • {Math.round(e.confidence * 100)}% confidence • {e.durationSec}s in ROI<br />{new Date(e.detectedAt).toLocaleString("en-IN")} • source: <b>{e.source}</b>{e.source === "simulated" ? " (SIMULATED)" : ""}</div>
                    <p className="text-xs mt-1">{e.notes}</p>
                    {e.status === "pending" && <div className="flex gap-2 mt-2"><button onClick={async () => { await api(`/api/events/${e.id}`, { status: "confirmed" }, "PATCH"); showToast("Event confirmed — alert created for crew"); load(); }} className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex gap-1 items-center"><Check size={13} /> Confirm</button><button onClick={async () => { await api(`/api/events/${e.id}`, { status: "rejected" }, "PATCH"); showToast("Event rejected"); load(); }} className="bg-white border text-xs font-bold px-3 py-1.5 rounded-lg flex gap-1 items-center"><X size={13} /> Reject</button></div>}
                  </div>
                ))}
              </div>
            </div>
          </>}

          {view === "analytics" && <>
            <div className="grid xl:grid-cols-2 gap-5">
              <div className="bg-white rounded-3xl border p-5"><h3 className="font-black">Daily Waste Analytics (7 days)</h3><p className="text-xs text-slate-500">Avg fill from sensor readings vs kg collected (from collection logs).</p>
                <div className="h-80 mt-3"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data?.daily || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis yAxisId="left" domain={[0, 100]} unit="%" /><YAxis yAxisId="right" orientation="right" /><Tooltip /><Legend /><Area yAxisId="left" type="monotone" dataKey="avgFill" stroke="#059669" fill="#05966933" name="Avg fill %" /><Area yAxisId="right" type="monotone" dataKey="collectedKg" stroke="#0ea5e9" fill="#0ea5e933" name="Collected kg" /></AreaChart></ResponsiveContainer></div></div>
              <div className="bg-white rounded-3xl border p-5"><h3 className="font-black">Bin-wise Fill + Capacity</h3>
                <div className="h-80 mt-3"><ResponsiveContainer width="100%" height="100%"><BarChart data={bins.map((b: any) => ({ name: b.code, fill: b.fillLevel }))}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" angle={-30} textAnchor="end" height={50} /><YAxis domain={[0, 100]} unit="%" /><Tooltip /><Bar dataKey="fill" fill="#059669" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
            </div>
            <div className="bg-white rounded-3xl border p-5 overflow-x-auto">
              <h3 className="font-black mb-3">Sensor Status Panel (all readings labelled SIMULATED)</h3>
              <table className="w-full text-sm min-w-[720px]"><thead><tr className="text-left text-slate-500 border-b"><th className="py-2">Bin</th><th>Fill*</th><th>Ultrasonic*</th><th>Proximity*</th><th>Lid*</th><th>Lock</th><th>LED / Buzzer*</th><th>Sensor</th><th>Battery*</th></tr></thead>
                <tbody>{bins.map((b: any) => <tr key={b.id} className="border-b"><td className="py-2.5 font-bold">{b.code}<div className="font-normal text-xs text-slate-500">{b.name}</div></td><td>{b.fillLevel}%</td><td>{b.distanceCm} cm</td><td>{b.proximityCm} cm</td><td>{b.lidOpen ? "OPEN" : "closed"}</td><td>{b.locked ? "🔒 Yes" : "No"}</td><td><span className={`inline-block w-3 h-3 rounded-full mr-1 ${b.ledColor === "red" ? "bg-red-500" : b.ledColor === "amber" ? "bg-amber-500" : "bg-emerald-500"}`} />{b.ledColor}{b.buzzerOn ? " • ON" : ""}</td><td><span className={`px-2 py-1 rounded-full text-xs font-bold ${b.sensorStatus === "faulty" ? "bg-violet-100 text-violet-700" : "bg-emerald-100 text-emerald-700"}`}>{b.sensorStatus}</span></td><td>{b.battery}%</td></tr>)}</tbody></table>
              <p className="text-[11px] text-slate-400 mt-2">* Simulated hardware values generated by simulator.py / /api/simulate. In production these come from ESP32 + HC-SR04 via MQTT/HTTP.</p>
            </div>
          </>}

          {view === "ops" && <>
            <div className="grid xl:grid-cols-2 gap-5">
              <div className="bg-white rounded-3xl border p-5"><h3 className="font-black">All Alerts ({(data?.alerts || []).length})</h3>
                <div className="space-y-2 mt-3 max-h-[560px] overflow-auto">{(data?.alerts || []).map((a: any) => (
                  <div key={a.id} className={`border rounded-2xl p-3 text-sm ${a.status === "resolved" ? "opacity-50" : ""}`}><div className="flex justify-between gap-2"><b>{a.title}</b><span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 h-fit">{a.status}</span></div><p className="text-xs text-slate-500 mt-0.5">{a.message}</p><div className="text-[11px] text-slate-400 mt-1">{a.type} • {a.severity} • {new Date(a.createdAt).toLocaleString("en-IN")}</div>
                    {a.status !== "resolved" && <div className="flex gap-2 mt-2"><button onClick={async () => { await api(`/api/alerts/${a.id}`, { status: "acknowledged" }, "PATCH"); load(); }} className="bg-slate-900 text-white text-xs px-2.5 py-1.5 rounded-lg font-bold">Acknowledge</button><button onClick={async () => { await api(`/api/alerts/${a.id}`, { status: "resolved" }, "PATCH"); showToast("Alert resolved"); load(); }} className="bg-emerald-600 text-white text-xs px-2.5 py-1.5 rounded-lg font-bold">Resolve</button>{a.binId && <button onClick={() => act({ action: "collect", binId: a.binId, collectorName: collector }, "Collected & alert auto-resolved")} className="bg-white border text-xs px-2.5 py-1.5 rounded-lg font-bold">Collect Bin</button>}</div>}
                  </div>))}
                </div></div>
              <div className="space-y-5">
                <div className="bg-white rounded-3xl border p-5"><h3 className="font-black flex gap-2 items-center"><Truck /> Collection History</h3>
                  <div className="space-y-2 mt-3 max-h-96 overflow-auto">{(data?.collections || []).map((c: any) => <div key={c.id} className="flex justify-between border-b pb-2 text-sm"><div><b>{bins.find((b: any) => b.id === c.binId)?.code}</b> <span className="text-slate-500 text-xs">{c.collectorName} • {new Date(c.collectedAt).toLocaleString("en-IN")}</span><div className="text-xs text-slate-500">Fill {c.fillBefore}% → {c.fillAfter}% • {c.notes}</div></div><b className="text-emerald-700">{c.wasteKg} kg</b></div>)}</div></div>
                <div className="bg-slate-900 text-white rounded-3xl p-5"><h3 className="font-black">Quick Collection</h3><p className="text-xs text-white/60 mt-1">Collecting resets fill to 0% (≤75%) which unlocks the lid via hysteresis and resolves that bin&apos;s open alerts.</p>
                  <div className="flex flex-wrap gap-2 mt-3">{bins.filter((b: any) => b.fillLevel >= 60).map((b: any) => <button key={b.id} onClick={() => act({ action: "collect", binId: b.id, collectorName: collector }, `${b.code} collected`)} className="bg-emerald-500 px-3 py-2 rounded-xl text-sm font-bold">Collect {b.code} ({Math.round(b.fillLevel)}%)</button>)}{bins.filter((b: any) => b.fillLevel >= 60).length === 0 && <span className="text-sm text-white/60">No bins ≥60% right now.</span>}</div></div>
              </div>
            </div>
          </>}

          {view === "docs" && <DocsView showToast={showToast} />}
        </div>
        <footer className="px-6 pb-8 text-center text-xs text-slate-400">EcoBin AI — 30-Day Academic Project (2nd Year AI &amp; ML) • Next.js live demo in this preview mirrors the FastAPI + SQLite + YOLO backend in <b>backend/</b> • All hardware readings are SIMULATED • Data persists in the database and survives restarts.</footer>
      </main>
    </div>
  );
}

function DocsView({ showToast }: { showToast: (m: string) => void }) {
  const readme = `# EcoBin AI — Smart Waste Management System\n30-Day Academic Project | 2nd Year AI & ML Engineering\n\nSee README.md in project root and backend/ for full FastAPI + SQLite + YOLO code.\n\n## Quick start (live Next.js preview)\n- Dashboard auto-seeds 10 bins on first load.\n- Use Simulation Tick, Person Approaches, +10% Waste, Collect Now.\n\n## FastAPI backend (Windows PowerShell)\ncd backend\npython -m venv venv\n.\\venv\\Scripts\\Activate.ps1\npip install -r requirements.txt\nuvicorn main:app --reload --port 8000\n# Swagger: http://127.0.0.1:8000/docs\n# SQLite auto-created at ../data/smart_waste.db\n\n## Tests\ncd backend; pytest -q\n# Next.js logic tests mirror backend/bin_logic.py (80/75 hysteresis)\n\n## Known AI limitations\n- YOLO detects classes COCO; persistence in ROI is a heuristic, not proof of dumping.\n- Occlusion, lighting, similar objects cause false positives/negatives.\n- No facial recognition by design.\n`;
  function download() { const b = new Blob([readme], { type: "text/markdown" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "EcoBin-AI-README.md"; a.click(); showToast("README downloaded"); }
  return (
    <div className="space-y-5">
      <div className="grid md:grid-cols-3 gap-4">
        {[
          { t: "Live Preview (this site)", d: "Next.js + TypeScript + Tailwind + Recharts + Leaflet. APIs under /api/* act as the REST backend so the preview runs instantly. All buttons call real API routes and persist to the database." },
          { t: "FastAPI Backend (backend/)", d: "Complete Python code included in the repo: main.py, database.py (SQLite + SQLAlchemy), models.py, schemas.py, bin_logic.py, ai_detector.py (OpenCV + YOLO), simulator.py, routes/, tests/. Run locally on Windows — see below." },
          { t: "SQLite Requirement", d: "backend/database.py uses sqlite:///../data/smart_waste.db — zero passwords, zero cloud. Tables auto-create (create_all) + seed on first startup. (The hosted preview uses the platform DB adapter behind the same API contract.)" },
        ].map(c => <div key={c.t} className="bg-white border rounded-3xl p-5"><h3 className="font-black">{c.t}</h3><p className="text-sm text-slate-600 mt-1 leading-relaxed">{c.d}</p></div>)}
      </div>
      <div className="bg-slate-950 text-emerald-100 rounded-3xl p-5 font-mono text-xs overflow-x-auto leading-relaxed">
        <div className="flex justify-between items-center mb-2"><span className="font-bold text-white">Windows PowerShell — FastAPI + SQLite + YOLO backend</span><button onClick={download} className="bg-emerald-500 text-white px-3 py-1.5 rounded-lg font-sans font-bold text-xs">Download README.md</button></div>
        <pre>{`# 1) Backend
cd smart-waste-management\\backend
python -m venv venv
.\\venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# → Swagger UI:  http://127.0.0.1:8000/docs
# → SQLite auto-created+seeded at ..\\data\\smart_waste.db

# 2) Real YOLO detection (webcam)
python ai_detector.py --source 0 --roi 0.52,0.48,0.94,0.92 --persist-sec 20

# 3) Tests
pytest -q

# 4) Frontend (Next.js, this live app)
cd ..\\frontend   # or project root in this preview build
npm install
npm run dev      # → http://localhost:3000`}</pre>
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="bg-white border rounded-3xl p-5 text-sm space-y-2"><h3 className="font-black">API Endpoints (FastAPI &amp; Next.js mirror)</h3>
          {["GET  /api/dashboard — stats, bins, alerts, events, collections, daily analytics","GET|POST  /api/bins — list / create bin","POST /api/simulate — tick | add_waste | person | collect | fault | dumping_sim","GET  /api/alerts  •  PATCH /api/alerts/{id} — acknowledge / resolve","GET|POST  /api/events  •  PATCH /api/events/{id} — confirm / reject dumping","GET|POST  /api/collections — history / collect bin","GET  /api/analytics?binId= — sensor readings + collections","FastAPI: /docs (Swagger), /bins, /sensor-readings, /camera/*, /alerts, /collections, /analytics"].map(x => <div key={x} className="bg-slate-50 rounded-xl px-3 py-2 font-mono text-xs">{x}</div>)}
        </div>
        <div className="bg-white border rounded-3xl p-5 text-sm space-y-2"><h3 className="font-black">30-Day Plan &amp; Known Limitations</h3>
          <p><b>Weeks:</b> W1 DB + bin logic + simulator • W2 Dashboard + Leaflet/Recharts • W3 OpenCV/YOLO + ROI tracking • W4 Alerts, collections, tests, report/video.</p>
          <p><b>AI limits:</b> YOLO classifies objects; dwell-time in ROI is only a heuristic. Lighting/occlusion → false ±. Never claim detection proves illegal dumping — human review is mandatory. No facial recognition.</p>
          <p><b>Future hardware:</b> ESP32 + HC-SR04 ultrasonic, PIR/IR proximity, servo lid, buzzer/LED, MQTT or HTTP POST to FastAPI <code>/sensor-readings</code>, solar + Li-ion, GPS on collection trucks.</p>
          <p><b>Tests:</b> 80% lock, 75% unlock hysteresis, lid open/close, sensor failure (3 bad reads), alert generation, collection reset, DB CRUD, API endpoints — <code>pytest -q</code> in backend/.</p>
        </div>
      </div>
    </div>
  );
}
