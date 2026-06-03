import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Inbox,
  Package,
  BarChart3,
  Settings,
  Building2,
  LogOut,
  Radio,
} from "lucide-react";
import { signOut } from "@/lib/auth";

const items = [
  { to: "/pharmacy-dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/requests", label: "Live Requests", icon: Inbox, badge: true },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/pharmacy-settings", label: "Settings", icon: Settings },
];

export function PharmacySidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });

  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col p-4 border-r border-white/5 bg-[oklch(0.13_0.03_260)]/40">
      <Link to="/pharmacy-dashboard" className="flex items-center gap-2 px-2 py-3">
        <div className="h-9 w-9 rounded-lg gradient-emergency flex items-center justify-center glow-red">
          <Building2 className="h-4 w-4 text-white" strokeWidth={2.8} />
        </div>
        <div className="leading-tight">
          <div className="text-[10px] tracking-[0.3em] text-white/50">SYGNIX · PARTNER</div>
          <div className="text-sm font-semibold text-white">Pharmacy Console</div>
        </div>
      </Link>

      <div className="mt-3 mx-2 glass rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] text-emerald">
        <Radio className="h-3 w-3 animate-pulse" /> Live · listening for requests
      </div>

      <nav className="mt-6 flex-1 space-y-1">
        {items.map((it) => {
          const active = path === it.to;
          return (
            <Link
              key={it.to}
              to={it.to}
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                active ? "text-white" : "text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="pharm-sidebar-active"
                  className="absolute inset-0 rounded-xl glass border border-white/10"
                  transition={{ type: "spring", duration: 0.4 }}
                />
              )}
              <it.icon className="relative h-4 w-4" />
              <span className="relative flex-1">{it.label}</span>
            </Link>
          );
        })}
      </nav>

      <button
        onClick={signOut}
        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/5 transition"
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </aside>
  );
}
