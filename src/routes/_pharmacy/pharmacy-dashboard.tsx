/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  CheckCircle2,
  IndianRupee,
  Package,
  Inbox,
  Siren,
  ArrowRight,
  Activity,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { useActivePharmacy } from "@/lib/pharmacy-state";
import { DEMO_HOSPITALS } from "@/lib/demo-data";
import type { LiveRequest } from "@/lib/live-requests";
import { onSnapshot, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";

export const Route = createFileRoute("/_pharmacy/pharmacy-dashboard")({
  component: PharmacyDashboard,
});

function PharmacyDashboard() {
  const { active, pharmacies, select } = useActivePharmacy();
  const [requests, setRequests] = useState<LiveRequest[]>([]);
  const [inv, setInv] = useState<any[]>([]);

  useEffect(() => {
    if (!active) return;
    const unsubReqs = onSnapshot(
      collection(db, "pharmacies", active.id, "incoming_requests"),
      (snap) => {
        const data = snap.docs.map((d) => {
          const docData = d.data();
          return {
            id: d.id,
            userId: docData.patientId,
            patientName: docData.patientName,
            meds: docData.medicines,
            emergency: docData.urgency === "high",
            origin: { lat: 0, lng: 0 },
            distance: docData.distance,
            status: docData.status as any,
            createdAt: docData.createdAt?.toMillis() || Date.now(),
            responses: [
              {
                pharmacyId: active.id,
                status: docData.status,
                totalPrice: docData.estimatedTotal || 0,
                etaMin: 15,
              },
            ] as any,
            prescription: docData.prescription,
          } as LiveRequest;
        });
        setRequests(data);
      },
    );

    const unsubInv = onSnapshot(collection(db, "pharmacies", active.id, "inventory"), (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setInv(data);
    });

    return () => {
      unsubReqs();
      unsubInv();
    };
  }, [active]);

  const incoming = useMemo(() => {
    if (!active) return [];
    return requests.filter(
      (r) => (r.status as string) === "pending" || (r.status as string) === "broadcasting",
    );
  }, [requests, active]);

  const accepted = active ? requests.filter((r) => (r.status as string) === "accepted") : [];
  const emergencies = incoming.filter((r) => r.emergency).length;
  const earnings = accepted.reduce((s, r) => {
    const my = r.responses.find((x) => x.pharmacyId === active!.id);
    return s + (my?.totalPrice ?? 0);
  }, 0);
  const stockValue = inv.reduce((s, i) => s + i.stock * Number(i.price), 0);
  const connectedHospitals = active
    ? DEMO_HOSPITALS.filter((hospital) => hospital.connectedPharmacyIds.includes(active.id))
    : [];

  return (
    <div className="p-6 md:p-10">
      <PageHeader
        eyebrow="PARTNER · OVERVIEW"
        title="Pharmacy Console"
        subtitle="Operational view across your store. Live requests, inventory & earnings — synced across the MediRoute network."
      >
        <select
          value={active?.id ?? ""}
          onChange={(e) => select(e.target.value)}
          className="glass rounded-xl px-4 py-2.5 text-sm text-white bg-transparent focus:outline-none"
        >
          {pharmacies.map((p) => (
            <option key={p.id} value={p.id} className="bg-[oklch(0.16_0.04_260)]">
              {p.name}
            </option>
          ))}
        </select>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <Stat
          icon={Inbox}
          label="Incoming"
          value={incoming.length}
          accent={incoming.length > 0 ? "text-emergency animate-pulse" : undefined}
        />
        <Stat
          icon={Siren}
          label="Emergencies"
          value={emergencies}
          accent={emergencies > 0 ? "text-emergency" : undefined}
        />
        <Stat icon={CheckCircle2} label="Accepted" value={accepted.length} />
        <Stat icon={IndianRupee} label="Earnings" value={`₹${earnings.toLocaleString()}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Link
          to="/requests"
          className="lg:col-span-2 group relative glass rounded-2xl p-6 overflow-hidden hover:border-white/20 transition"
        >
          <div className="absolute -top-20 -right-20 h-48 w-48 rounded-full gradient-emergency opacity-25 blur-3xl group-hover:opacity-40 transition" />
          <div className="relative">
            <div className="text-xs tracking-[0.3em] uppercase text-emergency mb-2 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emergency animate-pulse" /> Live now
            </div>
            <div className="font-display text-2xl font-semibold text-white">
              {incoming.length} request{incoming.length === 1 ? "" : "s"} waiting
            </div>
            <div className="text-sm text-white/60 mt-1">
              Review, price & confirm pickup ETA. New requests broadcast instantly.
            </div>
            <div className="mt-5 inline-flex items-center gap-2 text-sm text-white">
              Open live requests{" "}
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
            </div>
          </div>
        </Link>

        <Link to="/inventory" className="glass rounded-2xl p-6 hover:border-white/20 transition">
          <div className="text-xs tracking-[0.3em] uppercase text-electric mb-2 flex items-center gap-2">
            <Package className="h-3 w-3" /> Inventory
          </div>
          <div className="font-display text-xl font-semibold text-white">
            ₹{(stockValue / 1000).toFixed(1)}k value
          </div>
          <div className="text-xs text-white/50 mt-1">{inv.length} SKUs in stock</div>
          <div className="mt-5 text-sm text-white/80 inline-flex items-center gap-1">
            Manage stock <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </Link>
      </div>

      <div className="mt-10 text-xs text-white/30 flex items-center gap-2">
        <Activity className="h-3 w-3" /> Real-time sync · MediRoute Partner Network
      </div>
      {connectedHospitals.length > 0 && (
        <div className="mt-8 glass rounded-2xl p-6 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-white/50">Hospital Network</div>
              <div className="text-lg font-semibold text-white">Connected Hospitals</div>
            </div>
            <div className="text-xs text-white/50">Working alerts routed live</div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {connectedHospitals.map((hospital) => (
              <div key={hospital.id} className="glass rounded-2xl p-4">
                <div className="font-semibold text-white">{hospital.name}</div>
                <div className="text-xs text-white/50 mt-1">{hospital.address}</div>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.15em]">
                  <span className="rounded-full bg-white/5 px-2 py-1 text-white/70">{hospital.hours}</span>
                  <span className={`rounded-full px-2 py-1 ${hospital.openNow ? "bg-emerald/10 text-emerald" : "bg-white/10 text-white/70"}`}>
                    {hospital.openNow ? "Open now" : "Closed"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  accent?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-5"
    >
      <div className="flex items-center gap-2 text-white/50 text-xs">
        <Icon className={`h-3.5 w-3.5 ${accent ?? ""}`} /> {label}
      </div>
      <div className={`text-2xl font-bold mt-2 ${accent ?? "text-gradient-primary"}`}>{value}</div>
    </motion.div>
  );
}

void Bell;
