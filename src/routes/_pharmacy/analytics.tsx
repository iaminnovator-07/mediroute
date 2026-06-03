/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, Siren, TrendingUp, IndianRupee } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { useActivePharmacy } from "@/lib/pharmacy-state";
import type { LiveRequest } from "@/lib/live-requests";
import { onSnapshot, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";

export const Route = createFileRoute("/_pharmacy/analytics")({
  component: Analytics,
});

function Analytics() {
  const { active } = useActivePharmacy();
  const [requests, setRequests] = useState<LiveRequest[]>([]);

  useEffect(() => {
    if (!active) return;
    const unsub = onSnapshot(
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
    return () => unsub();
  }, [active]);

  const data = useMemo(() => {
    if (!active)
      return {
        total: 0,
        accepted: 0,
        rejected: 0,
        emergency: 0,
        revenue: 0,
        topMeds: [] as { name: string; n: number }[],
      };
    const mine = requests.filter((r) => r.responses.some((x) => x.pharmacyId === active.id));
    const accepted = mine.filter(
      (r) => r.responses.find((x) => x.pharmacyId === active.id)?.status === "accepted",
    );
    const rejected = mine.filter(
      (r) => r.responses.find((x) => x.pharmacyId === active.id)?.status === "rejected",
    );
    const emergency = mine.filter((r) => r.emergency).length;
    const revenue = accepted.reduce(
      (s, r) => s + (r.responses.find((x) => x.pharmacyId === active.id)?.totalPrice ?? 0),
      0,
    );
    const counts = new Map<string, number>();
    mine.forEach((r) =>
      r.meds.forEach((m) => counts.set(m.name, (counts.get(m.name) ?? 0) + (m.qty ?? 1))),
    );
    const topMeds = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, n]) => ({ name, n }));
    return {
      total: mine.length,
      accepted: accepted.length,
      rejected: rejected.length,
      emergency,
      revenue,
      topMeds,
    };
  }, [requests, active]);

  const max = Math.max(1, ...data.topMeds.map((t) => t.n));

  return (
    <div className="p-6 md:p-10">
      <PageHeader
        eyebrow="ANALYTICS"
        title="Performance & demand"
        subtitle="Daily insights on requests, acceptance rate and the medicines patients ask for most."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <KPI icon={BarChart3} label="Requests" value={data.total} />
        <KPI icon={TrendingUp} label="Accepted" value={data.accepted} accent="text-emerald" />
        <KPI icon={Siren} label="Emergencies" value={data.emergency} accent="text-emergency" />
        <KPI icon={IndianRupee} label="Revenue" value={`₹${data.revenue.toLocaleString()}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass rounded-2xl p-6">
          <div className="text-xs tracking-[0.3em] uppercase text-electric mb-3">
            Top requested medicines
          </div>
          {data.topMeds.length === 0 ? (
            <div className="text-sm text-white/50 py-10 text-center">
              No data yet. Accept a few requests to populate analytics.
            </div>
          ) : (
            <div className="space-y-3 mt-4">
              {data.topMeds.map((t, i) => (
                <div key={t.name}>
                  <div className="flex items-center justify-between text-xs text-white/70 mb-1">
                    <span className="truncate">{t.name}</span>
                    <span className="text-white/40">{t.n} units</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(t.n / max) * 100}%` }}
                      transition={{ delay: i * 0.05, duration: 0.6 }}
                      className="h-full gradient-primary"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="text-xs tracking-[0.3em] uppercase text-emerald mb-3">
            Acceptance rate
          </div>
          <div className="font-display text-5xl font-bold text-gradient-primary">
            {data.total === 0
              ? "—"
              : Math.round((data.accepted / Math.max(1, data.accepted + data.rejected)) * 100) +
                "%"}
          </div>
          <div className="text-xs text-white/50 mt-2">
            {data.accepted} accepted · {data.rejected} rejected
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 text-center">
            <div className="glass-strong rounded-xl py-3">
              <div className="text-lg font-semibold text-emerald">{data.accepted}</div>
              <div className="text-[10px] tracking-widest uppercase text-white/40">Won</div>
            </div>
            <div className="glass-strong rounded-xl py-3">
              <div className="text-lg font-semibold text-emergency">{data.rejected}</div>
              <div className="text-[10px] tracking-widest uppercase text-white/40">Lost</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function KPI({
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
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 text-white/50 text-xs">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className={`text-2xl font-bold mt-2 ${accent ?? "text-gradient-primary"}`}>{value}</div>
    </div>
  );
}
