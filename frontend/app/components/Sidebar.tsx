"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, MapPin, TriangleAlert, Radio, Gauge, ShieldCheck, ChevronRight } from "lucide-react";

const items = [
  { href: "/", label: "Command center", icon: Activity },
  { href: "/simulation", label: "Road simulation", icon: MapPin },
  { href: "/hazards", label: "Hazard events", icon: TriangleAlert },
  { href: "/devices", label: "Device network", icon: Radio },
  { href: "/analytics", label: "Safety analytics", icon: Gauge },
];
export default function Sidebar() {
  const pathname = usePathname();
  return <aside className="sidebar">
    <Link href="/" className="brand"><div className="brand-mark"><ShieldCheck size={23}/></div><div><div className="brand-name">SIGHT<span>AHEAD</span></div><div className="brand-sub">ROAD SAFETY NETWORK</div></div></Link>
    <div className="nav-label">WORKSPACE</div>
    {items.map(({href,label,icon:Icon}) => <Link key={href} href={href} className={`nav-item ${pathname === href ? "active" : ""}`}><Icon size={17}/>{label}{href === "/simulation" && <span className="soon">LIVE</span>}</Link>)}
    <div className="sidebar-bottom"><div className="system-card"><div className="system-card-top"><span className="pulse-dot"/> SYSTEM STATUS</div><div className="system-card-title">Simulation environment</div><div className="system-card-desc">Software demo · No physical sensors</div></div><div className="profile"><div className="avatar">SA</div><div><b>Site Operator</b><small>Demo workspace</small></div><ChevronRight size={16}/></div></div>
  </aside>;
}
