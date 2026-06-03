/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Radio } from "lucide-react";
import { doc, setDoc, serverTimestamp, onSnapshot, collection } from "firebase/firestore";
import { getPharmacyAcceptedRequestsCol, getPatientOrdersCol, db } from "@/lib/firebase";
import { PageHeader } from "@/components/PageHeader";
import { RequestCard } from "@/components/RequestCard";
import { useActivePharmacy } from "@/lib/pharmacy-state";
import {
  listRequests,
  subscribe,
  pharmacyAccept,
  pharmacyReject,
  seedDemoRequestsIfEmpty,
  type LiveRequest,
} from "@/lib/live-requests";
import { toast } from "sonner";

export const Route = createFileRoute("/_pharmacy/requests")({
  component: Requests,
});

function Requests() {
  const { active, pharmacies, select } = useActivePharmacy();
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
            origin: { lat: 0, lng: 0 }, // fallback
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

  const incoming = useMemo(() => {
    if (!active) return [];
    return requests
      .filter((r) => (r.status as string) === "pending" || (r.status as string) === "broadcasting")
      .sort((a, b) => Number(b.emergency) - Number(a.emergency) || b.createdAt - a.createdAt);
  }, [requests, active]);

  const history = useMemo(() => {
    if (!active) return [];
    return requests
      .filter((r) => (r.status as string) === "accepted" || (r.status as string) === "rejected")
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 8);
  }, [requests, active]);

  return (
    <div className="p-6 md:p-10">
      <PageHeader
        eyebrow="LIVE REQUESTS"
        title="Incoming medicine requests"
        subtitle="Real-time broadcasts from nearby patients. Price, confirm pickup ETA and dispatch."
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs tracking-[0.3em] uppercase text-emergency flex items-center gap-2">
              <Radio className="h-3 w-3 animate-pulse" /> Listening
            </div>
            <div className="text-xs text-white/50">{incoming.length} pending</div>
          </div>

          <AnimatePresence>
            {incoming.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass rounded-2xl p-10 text-center text-sm text-white/50"
              >
                All caught up. New requests will appear here instantly.
              </motion.div>
            )}
            {incoming.map((r) => (
              <RequestCard
                key={r.id}
                req={r}
                pharmacyId={active!.id}
                onAccept={async (price, eta, delivery) => {
                  if (!active) return;
                  try {
                    await pharmacyAccept(r.id, active.id, { totalPrice: price, etaMin: eta, delivery });
                    await setDoc(doc(getPharmacyAcceptedRequestsCol(active.id), r.id), {
                      requestId: r.id,
                      patientName: r.patientName,
                      meds: r.meds,
                      totalPrice: price,
                      etaMin: eta,
                      delivery,
                      status: "accepted",
                      acceptedAt: serverTimestamp(),
                    });
                    const patientOrderDoc = doc(getPatientOrdersCol(r.userId), r.id);
                    await setDoc(
                      patientOrderDoc,
                      {
                        status: "ready",
                        total: price,
                        pharmacyName: active.name,
                        updatedAt: serverTimestamp(),
                      },
                      { merge: true },
                    );
                    toast.success(`Accepted request from ${r.patientName} & synced to Firestore`);
                  } catch (e) {
                    console.error("Firestore accept sync failed:", e);
                    toast.success(`Accepted request from ${r.patientName}`);
                  }
                }}
                onReject={() => {
                  pharmacyReject(r.id, active!.id);
                  toast(`Rejected request`);
                }}
              />
            ))}
          </AnimatePresence>
        </div>

        <div className="glass rounded-2xl p-6 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="h-4 w-4 text-electric" />
            <div className="text-lg font-semibold text-white">Recent activity</div>
          </div>
          <div className="space-y-2">
            {history.length === 0 && <div className="text-xs text-white/40">No activity yet.</div>}
            {history.map((r) => {
              const mine = r.responses.find((x) => x.pharmacyId === active!.id)!;
              return (
                <div key={r.id} className="p-3 rounded-xl glass-strong">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-white truncate">{r.patientName}</div>
                    <span
                      className={`text-[10px] tracking-widest uppercase ${
                        mine.status === "accepted" ? "text-emerald" : "text-emergency"
                      }`}
                    >
                      {mine.status}
                    </span>
                  </div>
                  <div className="text-xs text-white/50">
                    {r.meds.length} items · ₹{mine.totalPrice || "—"} · ETA {mine.etaMin || "—"}m
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
