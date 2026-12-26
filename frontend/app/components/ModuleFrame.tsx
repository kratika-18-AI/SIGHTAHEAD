import Sidebar from "./Sidebar";
import { Clock3 } from "lucide-react";
export default function ModuleFrame({ title, kicker, children }: { title: string; kicker: string; children: React.ReactNode }) {
  return <div className="shell"><Sidebar/><main className="main"><header className="topbar"><div><div className="eyebrow">{kicker}</div><h1>{title}</h1></div><div className="top-actions"><div className="live-pill"><span className="pulse-dot"/> SIMULATION MODE</div><div className="date-chip"><Clock3 size={15}/> Demo workspace</div></div></header>{children}<footer className="footer"><span>© 2026 SIGHTAHEAD · ROAD SAFETY INNOVATION</span><span><span className="pulse-dot"/> SIMULATED DATA ONLY</span></footer></main></div>;
}
