import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Upload,
  MapPinned,
  Siren,
  ShieldCheck,
  Pill,
  Bell,
  ArrowRight,
  Activity,
} from "lucide-react";
import { collection, getCountFromServer } from "firebase/firestore";
import { db, getPatientPrescriptionsCol, getPatientOrdersCol } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { DEMO_PHARMACIES } from "@/lib/demo-data";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ rx: 0, orders: 0, pharm: DEMO_PHARMACIES.length });

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const rxQ = getPatientPrescriptionsCol(user.uid);
        const ordQ = getPatientOrdersCol(user.uid);
        const phQ = collection(db, "users", "pharmacies");

        const [rx, orders, pharm] = await Promise.all([
          getCountFromServer(rxQ).catch(() => ({ data: () => ({ count: 0 }) })),
          getCountFromServer(ordQ).catch(() => ({ data: () => ({ count: 0 }) })),
          getCountFromServer(phQ).catch(() => ({
            data: () => ({ count: DEMO_PHARMACIES.length }),
          })),
        ]);

        setStats({
          rx: rx.data().count,
          orders: orders.data().count,
          pharm: pharm.data().count,
        });
      } catch (e) {
        console.error("Dashboard stats query error:", e);
      }
    })();
  }, [user]);

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  })();
  const name = user?.displayName || user?.email?.split("@")[0] || "there";

  const actions = [
    {
      to: "/hospital-select",
      icon: Upload,
      title: "Upload Prescription",
      body: "Select hospital first",
      color: "from-electric/40",
    },
    {
      to: "/nearby",
      icon: MapPinned,
      title: "Find Nearby",
      body: "500+ pharmacies",
      color: "from-emerald/40",
    },
    {
      to: "/emergency",
      icon: Siren,
      title: "Emergency",
      body: "Urgent discovery",
      color: "from-emergency/50",
    },
    {
      to: "/verify",
      icon: ShieldCheck,
      title: "Verify Medicine",
      body: "Authenticity scan",
      color: "from-emerald/40",
    },
  ];

  return (
    <div className="p-6 md:p-10">
      <PageHeader
        eyebrow="Dashboard"
        title={`${greeting}, ${name}.`}
        subtitle="Your healthcare command center."
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { v: stats.rx, l: "Prescriptions" },
          { v: stats.orders, l: "Active Orders" },
          { v: stats.pharm, l: "Pharmacies" },
          { v: "AI", l: "Verification" },
        ].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass rounded-2xl p-5"
          >
            <div className="text-2xl font-bold text-gradient-primary">{s.v}</div>
            <div className="text-xs text-white/60 mt-1">{s.l}</div>
          </motion.div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
        {actions.map((a, i) => (
          <motion.div
            key={a.to}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
          >
            <Link
              to={a.to}
              className="group relative block glass rounded-2xl p-5 overflow-hidden hover:border-white/20 transition"
            >
              <div
                className={`absolute -top-16 -right-16 h-32 w-32 rounded-full bg-gradient-to-br ${a.color} to-transparent blur-3xl opacity-60 group-hover:opacity-100 transition`}
              />
              <div className="relative">
                <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center mb-4">
                  <a.icon className="h-5 w-5 text-white" />
                </div>
                <div className="font-semibold text-white">{a.title}</div>
                <div className="text-xs text-white/60 mt-1 flex items-center gap-1">
                  {a.body}{" "}
                  <ArrowRight className="h-3 w-3 ml-auto opacity-60 group-hover:translate-x-1 transition" />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-xs tracking-[0.3em] uppercase text-electric mb-1">Live</div>
              <div className="text-lg font-semibold text-white">Active Prescriptions</div>
            </div>
            <Link to="/orders" className="text-xs text-white/60 hover:text-white">
              View all →
            </Link>
          </div>
          <div className="space-y-3">
            {[
              { name: "Augmentin 625", status: "Found · 3 pharmacies" },
              { name: "Pan 40", status: "Reserved at Apollo" },
              { name: "Crocin Advance", status: "Ready for pickup" },
            ].map((r) => (
              <div key={r.name} className="flex items-center gap-3 p-3 rounded-xl glass-strong">
                <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center">
                  <Pill className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <div className="text-sm text-white">{r.name}</div>
                  <div className="text-xs text-white/50">{r.status}</div>
                </div>
                <span className="h-2 w-2 rounded-full bg-emerald animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="h-4 w-4 text-emerald" />
            <div className="text-lg font-semibold text-white">Reminders</div>
          </div>
          <div className="space-y-3">
            {[
              { t: "Pan 40", d: "After breakfast · 09:00" },
              { t: "Glycomet 500", d: "After dinner · 21:30" },
            ].map((r) => (
              <div key={r.t} className="p-3 rounded-xl glass-strong">
                <div className="text-sm text-white">{r.t}</div>
                <div className="text-xs text-white/50">{r.d}</div>
              </div>
            ))}
          </div>
          <Link
            to="/emergency"
            className="mt-5 block text-center gradient-emergency text-white rounded-xl py-3 text-sm font-medium glow-red hover:opacity-90 transition"
          >
            <Siren className="inline h-4 w-4 mr-2" /> Emergency Mode
          </Link>
        </div>
      </div>

      <div className="mt-10 text-xs text-white/30 flex items-center gap-2">
        <Activity className="h-3 w-3" /> All systems operational · MediRoute AI by SYGNIX
      </div>
    </div>
  );
}
