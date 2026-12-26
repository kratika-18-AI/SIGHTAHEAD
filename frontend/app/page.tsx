"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity, AlertTriangle, Bell, Camera, CarFront, CheckCircle2,
  Gauge, MapPin, ParkingSquare, Radio, RefreshCw, Settings,
  ShieldCheck, Siren, TriangleAlert, User, Video, X
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type EventItem = {
  id: string;
  type: string;
  severity: string;
  message: string;
  timestamp: string;
  source: string;
};

type Dashboard = {
  status: string;
  active_alerts: number;
  vehicles_detected: number;
  avg_latency_ms: number;
  units: { id: string; name: string; status: string; signal: string; location: string }[];
  alerts: EventItem[];
  events: EventItem[];
  traffic: { label: string; count: number }[];
};

const fallback: Dashboard = {
  status: "SIMULATION",
  active_alerts: 2,
  vehicles_detected: 1470,
  avg_latency_ms: 81,
  units: [
    { id: "A", name: "Roadside Unit A", status: "ONLINE", signal: "Strong", location: "North approach" },
    { id: "B", name: "Roadside Unit B", status: "ONLINE", signal: "Strong", location: "South approach" }
  ],
  alerts: [
    { id: "1", type: "ONCOMING", severity: "HIGH", message: "Traffic Anomaly — Opposing vehicle detected", timestamp: new Date().toISOString(), source: "South District Eighth Ave" },
    { id: "2", type: "STOPPED", severity: "MEDIUM", message: "Stopped Vehicle — Lane obstruction warning", timestamp: new Date().toISOString(), source: "East District Midtown Tunnel" }
  ],
  events: [
    { id: "1", type: "ONCOMING", severity: "HIGH", message: "Traffic Anomaly", timestamp: new Date().toISOString(), source: "South District Eighth Avenue" },
    { id: "2", type: "PARKING", severity: "MEDIUM", message: "Parking Violation", timestamp: new Date().toISOString(), source: "Main Road, D Section" },
    { id: "3", type: "FLOOD", severity: "CRITICAL", message: "Flooded Tunnel Warning", timestamp: new Date().toISOString(), source: "East District Midtown Tunnel" },
    { id: "4", type: "INCIDENT", severity: "HIGH", message: "Traffic Incident", timestamp: new Date().toISOString(), source: "East Avenue Main Crossroad" }
  ],
  traffic: [
    { label: "08:00", count: 140 }, { label: "10:00", count: 290 }, { label: "12:00", count: 420 },
    { label: "14:00", count: 310 }, { label: "16:00", count: 480 }, { label: "18:00", count: 390 },
    { label: "20:00", count: 260 }
  ]
};

const peakData = [
  { t: "08", v: 120 }, { t: "10", v: 210 }, { t: "12", v: 180 },
  { t: "14", v: 245 }, { t: "16", v: 290 }, { t: "18", v: 195 }
];

const dispatchData = [
  { d: "Mon", v: 28 }, { d: "Tue", v: 42 }, { d: "Wed", v: 36 },
  { d: "Thu", v: 64 }, { d: "Fri", v: 51 }, { d: "Sat", v: 33 }
];

const navLinks = [
  { href: "/", label: "Command Center", icon: Activity },
  { href: "/simulation", label: "Road Simulation", icon: MapPin },
  { href: "/hazards", label: "Hazard Events", icon: TriangleAlert },
  { href: "/devices", label: "Device Network", icon: Radio },
  { href: "/analytics", label: "Safety Analytics", icon: Gauge },
];

function timeLabel(value: string) {
  try { return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
  catch { return value; }
}

export default function Home() {
  const [data, setData] = useState<Dashboard>(fallback);
  const [loading, setLoading] = useState(false);
  const [apiState, setApiState] = useState<"connected" | "offline">("offline");
  const [notice, setNotice] = useState("Preview mode active — start FastAPI for live telemetry.");
  const [busy, setBusy] = useState(false);
  const [showPopup, setShowPopup] = useState(true);
  const [clock, setClock] = useState("16:41:00");

  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString([], { hour12: false }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API}/api/dashboard`, { cache: "no-store" });
      if (!response.ok) throw new Error("API failed");
      const json = await response.json();
      setData(json);
      setApiState("connected");
      setNotice("Synced with SightAhead FastAPI engine.");
    } catch {
      setApiState("offline");
      setNotice("Backend offline — showing preview telemetry.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [refresh]);

  async function runScenario(scenario: "oncoming" | "stopped" | "clear") {
    setBusy(true);
    setShowPopup(true);
    try {
      const response = await fetch(`${API}/api/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Scenario failed");
      setNotice(result.message);
      await refresh();
    } catch {
      // Update local preview state so the UI stays interactive even offline
      const now = new Date().toISOString();
      if (scenario === "clear") {
        setData(prev => ({
          ...prev,
          active_alerts: 0,
          alerts: [],
          events: [{ id: String(Date.now()), type: "CLEAR", severity: "CLEAR", message: "Roadway cleared — normal flow restored", timestamp: now, source: "Unit A ↔ Unit B" }, ...prev.events].slice(0, 6)
        }));
      } else {
        const isHigh = scenario === "oncoming";
        const newEv: EventItem = {
          id: String(Date.now()),
          type: isHigh ? "ONCOMING" : "STOPPED",
          severity: isHigh ? "HIGH" : "MEDIUM",
          message: isHigh ? "Oncoming vehicle detected on blind curve" : "Stopped vehicle blocking south lane",
          timestamp: now,
          source: isHigh ? "Unit A · North Approach" : "Unit B · South Approach"
        };
        setData(prev => ({
          ...prev,
          active_alerts: prev.active_alerts + 1,
          alerts: [newEv, ...prev.alerts],
          events: [newEv, ...prev.events].slice(0, 6)
        }));
      }
      setNotice(`Simulated "${scenario}" scenario locally (start FastAPI to persist).`);
    } finally { setBusy(false); }
  }

  const activeAlerts = data.active_alerts ?? data.alerts.length;
  const generalIndex = Math.max(42, Math.min(98, 92 - activeAlerts * 3));
  const circumference = 2 * Math.PI * 42;
  const dashOffset = circumference - (generalIndex / 100) * circumference;

  const trafficSeries = (data.traffic?.length ? data.traffic : fallback.traffic).map((t, i) => ({
    label: t.label,
    flow: t.count,
    baseline: Math.round(t.count * 0.72 + (i % 2) * 35)
  }));

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Top Command Center Header */}
      <header className="cmd-header">
        <div className="cmd-header-left">
          <div className="cmd-logo-mark"><ShieldCheck size={20} /></div>
          <div>
            <div className="cmd-brand-text">SIGHT<span>AHEAD</span></div>
            <div className="cmd-brand-sub">ROAD SAFETY NETWORK</div>
          </div>
          <span className="status-pill live"><span className="pulse-dot" /> LIVE</span>
          <span className="status-pill ok">SYSTEM NORMAL</span>
        </div>

        <div className="cmd-header-center">
          <div className="cmd-title">SMART CITY COMMAND &amp; OPERATION CENTER</div>
          <div className="cmd-subtitle">TRAFFIC MANAGEMENT &amp; URBAN MOBILITY</div>
        </div>

        <div className="cmd-header-right">
          <span className="status-pill clock">{clock}</span>
          <button className="icon-btn" onClick={refresh} title="Refresh telemetry">
            <RefreshCw size={15} className={loading ? "spin" : ""} />
          </button>
          <button className="icon-btn" title="Notifications"><Bell size={15} /></button>
          <button className="icon-btn" title="Settings"><Settings size={15} /></button>
          <button className="icon-btn" title="Operator Profile"><User size={15} /></button>
        </div>
      </header>

      {/* Secondary Navigation Strip */}
      <nav className="cmd-nav">
        <div className="cmd-nav-links">
          {navLinks.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`cmd-nav-link ${href === "/" ? "active" : ""}`}>
              <Icon size={14} /> {label}
            </Link>
          ))}
        </div>
        <div className="cmd-api-status">
          <span style={{ color: apiState === "connected" ? "#00e676" : "#ffab00" }}>●</span>
          <span>{notice}</span>
        </div>
      </nav>

      {/* Main Command Grid */}
      <main className="cmd-grid">
        {/* LEFT COLUMN */}
        <aside className="cmd-left">
          {/* City General Index Gauge */}
          <section className="cpanel">
            <div className="cpanel-head">
              <div className="cpanel-title">CITY GENERAL INDEX: <span>{generalIndex}</span></div>
              <span className="cpanel-badge">REAL-TIME</span>
            </div>
            <div className="index-wrap">
              <div className="gauge-box">
                <svg width="108" height="108" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(0,229,255,0.14)" strokeWidth="8" />
                  <circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke="url(#gaugeGrad)" strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={circumference} strokeDashoffset={dashOffset}
                  />
                  <defs>
                    <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#00e676" />
                      <stop offset="100%" stopColor="#00e5ff" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="gauge-val">
                  <b>{generalIndex}</b>
                  <small>SCORE</small>
                </div>
              </div>
              <div className="index-stats">
                <div>
                  <div className="idx-stat-label">Daily Traffic Violations</div>
                  <div className="idx-stat-row">
                    <span className="idx-stat-num">{data.vehicles_detected.toLocaleString()}</span>
                    <span className="idx-delta down">▼ 1.38%</span>
                  </div>
                </div>
                <div>
                  <div className="idx-stat-label">Daily Active Alerts</div>
                  <div className="idx-stat-row">
                    <span className="idx-stat-num">{String(activeAlerts).padStart(2, "0")}</span>
                    <span className="idx-delta">{activeAlerts > 0 ? "ALERT" : "CLEAR"}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Traffic Flow Analytics */}
          <section className="cpanel">
            <div className="cpanel-head">
              <div className="cpanel-title">TRAFFIC FLOW <span>ANALYTICS</span></div>
              <span className="cpanel-badge">24H</span>
            </div>
            <div style={{ width: "100%", height: 118 }}>
              <ResponsiveContainer>
                <LineChart data={trafficSeries} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
                  <XAxis dataKey="label" tick={{ fill: "#7aa2c4", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#7aa2c4", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#061326", border: "1px solid #00e5ff", borderRadius: 6, fontSize: 11 }} />
                  <Line type="monotone" dataKey="flow" stroke="#00e5ff" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="baseline" stroke="#ffab00" strokeWidth={1.6} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mini-charts-row">
              <div className="mini-chart-card">
                <div className="mini-chart-label">Peak Volume</div>
                <div style={{ width: "100%", height: 62 }}>
                  <ResponsiveContainer>
                    <BarChart data={peakData}>
                      <Bar dataKey="v" fill="#00e5ff" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="mini-chart-card">
                <div className="mini-chart-label">Hazard Dispatches</div>
                <div style={{ width: "100%", height: 62 }}>
                  <ResponsiveContainer>
                    <AreaChart data={dispatchData}>
                      <Area type="monotone" dataKey="v" stroke="#ff3d57" fill="rgba(255,61,87,0.22)" strokeWidth={1.8} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          {/* Live CCTV Camera Feeds */}
          <section className="cpanel">
            <div className="cpanel-head">
              <div className="cpanel-title">LIVE <span>CCTV</span> CAMERA FEEDS</div>
              <span className="cpanel-badge">2 ACTIVE</span>
            </div>
            <div className="cctv-grid">
              <div className="cctv-card">
                <div className="cctv-grid-lines" />
                <div className="cctv-top"><span>CAM-01 · NORTH</span><span className="cctv-rec"><span className="pulse-dot" /> REC</span></div>
                <div className="cctv-road-graphic"><Video size={26} /></div>
                <div className="cctv-bottom"><span>{clock}</span><span>124 veh/h</span></div>
              </div>
              <div className="cctv-card">
                <div className="cctv-grid-lines" />
                <div className="cctv-top"><span>CAM-02 · SOUTH</span><span className="cctv-rec"><span className="pulse-dot" /> REC</span></div>
                <div className="cctv-road-graphic"><Camera size={26} /></div>
                <div className="cctv-bottom"><span>{clock}</span><span>38 km/h</span></div>
              </div>
            </div>
          </section>
        </aside>

        {/* RIGHT COLUMN: MAP + REAL-TIME LOG */}
        <section className="cmd-right">
          <div className="map-viewport">
            {/* Glowing SVG City Grid & Traffic Corridors */}
            <svg className="map-svg" viewBox="0 0 900 460" preserveAspectRatio="xMidYMid slice">
              <defs>
                <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
                  <path d="M 44 0 L 0 0 0 44" fill="none" stroke="rgba(0,229,255,0.06)" strokeWidth="1" />
                </pattern>
                <filter id="glowCyan"><feGaussianBlur stdDeviation="2.8" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
                <filter id="glowRed"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>
              <rect width="900" height="460" fill="url(#grid)" />

              {/* Secondary city blocks */}
              <g stroke="rgba(41,121,255,0.22)" strokeWidth="1.5" fill="none">
                <path d="M 0 120 L 900 320" />
                <path d="M 100 0 L 420 460" />
                <path d="M 380 0 L 760 460" />
                <path d="M 0 360 L 900 90" />
                <path d="M 240 460 L 680 0" />
              </g>

              {/* Glowing Arterial Traffic Lines */}
              <path d="M 180 460 L 480 210 L 820 40" fill="none" stroke="#00e676" strokeWidth="3.5" opacity="0.85" filter="url(#glowCyan)" />
              <path d="M 260 0 L 540 240 L 760 460" fill="none" stroke={activeAlerts > 0 ? "#ff3d57" : "#00e5ff"} strokeWidth="4" opacity="0.9" filter="url(#glowRed)" />
              <path d="M 0 240 L 460 180 L 900 280" fill="none" stroke="#ffab00" strokeWidth="2.8" opacity="0.75" />

              {/* Roadside Unit Pins */}
              <g>
                <circle cx="380" cy="185" r="7" fill="#00e5ff" filter="url(#glowCyan)" />
                <circle cx="380" cy="185" r="16" fill="none" stroke="#00e5ff" strokeWidth="1.2" opacity="0.6" />
                <text x="398" y="182" fill="#e0f2fe" fontSize="11" fontFamily="monospace">UNIT A · RADAR</text>
              </g>
              <g>
                <circle cx="660" cy="340" r="8" fill={activeAlerts > 0 ? "#ff3d57" : "#00e676"} filter="url(#glowRed)" />
                <circle cx="660" cy="340" r="24" fill={activeAlerts > 0 ? "rgba(255,61,87,0.22)" : "rgba(0,230,118,0.18)"} />
                <circle cx="660" cy="340" r="38" fill="none" stroke={activeAlerts > 0 ? "#ff3d57" : "#00e676"} strokeWidth="1" opacity="0.55" />
                <text x="684" y="344" fill="#ffe4e6" fontSize="11" fontFamily="monospace">UNIT B · WARN</text>
              </g>
            </svg>

            {/* Floating KPI Stack (Left edge of map) */}
            <div className="map-kpi-stack">
              <div className="map-kpi green">
                <div className="map-kpi-top"><span>Online Devices</span><Radio size={13} color="#00e676" /></div>
                <div className="map-kpi-val"><b>{data.units?.length || 2}</b><small>/ {data.units?.length || 2} ONLINE</small></div>
              </div>
              <div className="map-kpi amber">
                <div className="map-kpi-top"><span>Avg Alert Latency</span><CarFront size={13} color="#ffab00" /></div>
                <div className="map-kpi-val"><b>{data.avg_latency_ms}</b><small>ms</small></div>
              </div>
              <div className="map-kpi">
                <div className="map-kpi-top"><span>Available Parking</span><ParkingSquare size={13} color="#00e5ff" /></div>
                <div className="map-kpi-val"><b>511</b><small>bays</small></div>
              </div>
              <div className="map-kpi red">
                <div className="map-kpi-top"><span>Active Incidents</span><AlertTriangle size={13} color="#ff3d57" /></div>
                <div className="map-kpi-val"><b>{activeAlerts}</b><small>events</small></div>
              </div>
            </div>

            {/* Traffic Anomaly Floating Card */}
            {showPopup && (
              <div className={`anomaly-card ${activeAlerts > 0 ? "danger" : ""}`}>
                <div className="anomaly-title">
                  <span>{activeAlerts > 0 ? "Traffic Anomaly" : "Corridor Clear"}</span>
                  <button onClick={() => setShowPopup(false)} title="Close"><X size={13} color="#94a3b8" /></button>
                </div>
                <div className="anomaly-sub">
                  {activeAlerts > 0 ? "Active hazard detected on blind curve" : "All roadside units reporting normal"}
                </div>
                <div className="anomaly-preview">
                  <AlertTriangle size={20} color={activeAlerts > 0 ? "#ff3d57" : "#00e676"} />
                  <span>{activeAlerts > 0 ? "UNIT A ↔ UNIT B ALERT" : "STATUS: NOMINAL"}</span>
                </div>
              </div>
            )}

            {/* Scenario Trigger Controls (Bottom-right of map) */}
            <div className="map-layer-dock">
              <button disabled={busy} className="layer-btn danger" onClick={() => runScenario("oncoming")}>
                <CarFront size={14} color="#ff6b81" /> Trigger Oncoming
              </button>
              <button disabled={busy} className="layer-btn warning" onClick={() => runScenario("stopped")}>
                <Siren size={14} color="#ffd166" /> Trigger Stopped
              </button>
              <button disabled={busy} className="layer-btn clear" onClick={() => runScenario("clear")}>
                <CheckCircle2 size={14} color="#4ade80" /> Clear Roadway
              </button>
            </div>
          </div>

          {/* Bottom Real-Time Alarm & Incident Log */}
          <section className="cpanel">
            <div className="cpanel-head">
              <div className="cpanel-title">REAL-TIME <span>ALARM &amp; INCIDENT LOG</span></div>
              <span className="cpanel-badge">{data.events?.length || 0} RECORDS</span>
            </div>
            <div className="alarm-table-wrap">
              <table className="alarm-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Time</th>
                    <th>Location / Source</th>
                    <th>Urgency</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.events?.length ? data.events : fallback.events).slice(0, 5).map((ev) => (
                    <tr key={ev.id}>
                      <td>{ev.message}</td>
                      <td>{timeLabel(ev.timestamp)}</td>
                      <td>{ev.source}</td>
                      <td><span className={`sev-badge ${ev.severity.toLowerCase()}`}>{ev.severity}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
