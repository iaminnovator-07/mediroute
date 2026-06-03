import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useState } from "react";
import {
  Home,
  Upload,
  MapPinned,
  Siren,
  ShieldCheck,
  ScrollText,
  Settings,
  Activity,
  LogOut,
  ShoppingBag,
} from "lucide-react";
import { signOut } from "@/lib/auth";
import { ProductsSoonModal } from "@/components/ProductsSoonModal";

const items = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/hospital-select", label: "Upload Prescription", icon: Upload },
  { to: "/nearby-pharmacies", label: "Nearby Medicines", icon: MapPinned },
  { to: "/emergency", label: "Emergency", icon: Siren, accent: "text-emergency" },
  { to: "/verify-medicine", label: "Verify Medicine", icon: ShieldCheck },
  { to: "/orders", label: "Orders", icon: ScrollText },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const [storeOpen, setStoreOpen] = useState(false);

  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col p-4 border-r border-white/5 bg-[oklch(0.13_0.05_265/0.2)] backdrop-blur-md">
      <Link to="/dashboard" className="flex items-center gap-2 px-2 py-3">
        <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center glow-blue">
          <Activity className="h-4 w-4 text-white" strokeWidth={2.8} />
        </div>
        <div className="leading-tight">
          <div className="text-[10px] tracking-[0.3em] text-white/50">SYGNIX</div>
          <div className="text-sm font-semibold text-white">MediRoute AI</div>
        </div>
      </Link>

      <nav className="mt-6 flex-1 space-y-1">
        {items.map((it) => {
          const active =
            path === it.to ||
            (it.to === "/upload-prescription" && path === "/upload") ||
            (it.to === "/nearby-pharmacies" && path === "/nearby") ||
            (it.to === "/verify-medicine" && path === "/verify");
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
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-xl glass border border-white/10"
                  transition={{ type: "spring", duration: 0.4 }}
                />
              )}
              <it.icon className={`relative h-4 w-4 ${it.accent ?? ""}`} />
              <span className="relative">{it.label}</span>
            </Link>
          );
        })}

        {/* Cinematic Hardware Store triggers ProductsSoonModal */}
        <button
          onClick={() => setStoreOpen(true)}
          className="w-full relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/60 hover:text-electric hover:bg-electric/5 transition border border-transparent hover:border-electric/20 group cursor-pointer text-left"
        >
          <ShoppingBag className="h-4 w-4 text-white/60 group-hover:text-electric transition-colors" />
          <span>Hardware Store</span>
          <span className="ml-auto text-[8px] bg-electric/15 text-electric px-1.5 py-0.5 rounded-full font-mono scale-90 group-hover:scale-95 transition-transform">
            SOON
          </span>
        </button>
      </nav>

      <button
        onClick={signOut}
        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/5 transition"
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>

      {/* Holographic Store Modal */}
      <ProductsSoonModal isOpen={storeOpen} onClose={() => setStoreOpen(false)} />
    </aside>
  );
}
