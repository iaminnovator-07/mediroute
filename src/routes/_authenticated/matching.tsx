import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Radar,
  MapPin,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  Package,
  Siren,
  Pill,
  Sparkles,
  ShieldCheck,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { LiveMap } from "@/components/LiveMap";
import {
  cancelRequest,
  getRequest,
  reserveResponse,
  subscribe,
  type LiveRequest,
  type PharmacyResponse,
} from "@/lib/live-requests";
import { doc, setDoc, serverTimestamp, onSnapshot, collection } from "firebase/firestore";
import { db, getPatientOrdersCol, getPharmacyIncomingRequestsCol } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/matching")({
  validateSearch: (s: Record<string, unknown>) => ({ id: (s.id as string) ?? "" }),
  component: Matching,
});

function Matching() {
  const { id } = Route.useSearch();
  const { user } = useAuth();
  const nav = useNavigate();
  const [req, setReq] = useState<LiveRequest | undefined>(() => getRequest(id));
  const [tick, setTick] = useState(0);
  const [liveResponses, setLiveResponses] = useState<PharmacyResponse[]>([]);

  useEffect(() => {
    // Production: Real-time listener for pharmacy responses in Firestore
    if (user) {
      const unsubFirestore = onSnapshot(
        doc(db, "patients", user.uid, "medicine_requests", id),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as LiveRequest;
            const responses = data.acceptedResponses || [];
            setLiveResponses(responses);
            setReq((prev) => ({
              ...(prev || data),
              ...data,
              responses,
            }));
          }
        },
      );

      const t = setInterval(() => setTick((x) => x + 1), 1000);
      return () => {
        unsubFirestore();
        clearInterval(t);
      };
    }
  }, [id, user]);

  const elapsed = req ? Math.max(0, Math.floor((Date.now() - req.createdAt) / 1000)) : 0;
  const sortedResponses = useMemo(() => {
    const base = liveResponses.length > 0 ? liveResponses : req?.responses || [];
    return [...base]
      .filter((r) => r.status !== "rejected")
      .sort((a, b) => {
        if (b.availability !== a.availability) return b.availability - a.availability;
        return a.etaMin - b.etaMin;
      });
  }, [req, tick]);

  if (!req) {
    return (
      <div className="p-10 text-center">
        <div className="text-white/60 text-sm">Request not found.</div>
        <button onClick={() => nav({ to: "/upload" })} className="mt-4 text-electric text-sm">
          Start a new search →
        </button>
      </div>
    );
  }

  async function reserve(r: PharmacyResponse) {
    if (!user) return;
    try {
      await reserveResponse(req!.id, user.uid, r.pharmacyId, r.totalPrice, r.etaMin);
      toast.success(`Reserved at ${r.pharmacyName}`);
    } catch (e) {
      console.error("Failed to reserve:", e);
      toast.error("Failed to process reservation");
    }
  }

  async function cancel() {
    if (!user) return;
    await cancelRequest(req!.id, user.uid);
    toast("Request cancelled");
    nav({ to: "/upload" });
  }

  const isEmergency = req.emergency;

  return (
    <div className={`min-h-screen ${isEmergency ? "bg-emergency/[0.03]" : ""}`}>
      <div className="p-6 md:p-10">
        <PageHeader
          eyebrow={isEmergency ? "EMERGENCY MATCH" : "LIVE MATCHING"}
          title={isEmergency ? "Priority broadcast active" : "Finding nearby pharmacies"}
          subtitle={
            isEmergency
              ? `Critical medicines detected — ${req.emergencyReason}. Pharmacies notified within 5 km.`
              : "We're broadcasting your prescription to nearby partner pharmacies in real time."
          }
        >
          <button
            onClick={cancel}
            className="text-xs text-white/60 hover:text-white px-3 py-2 rounded-full glass"
          >
            Cancel request
          </button>
        </PageHeader>

        {/* Live map + radar */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-6">
          <div className="lg:col-span-3">
            <LiveMap
              origin={req.origin}
              pharmacies={sortedResponses.map((r) => ({
                id: r.pharmacyId,
                name: r.pharmacyName,
                lat: r.lat,
                lng: r.lng,
                emergency: r.emergency,
              }))}
              selectedId={req.selectedPharmacyId ?? sortedResponses[0]?.pharmacyId ?? null}
              height={340}
            />
          </div>
          <div className="lg:col-span-2 glass-strong rounded-3xl p-6 relative overflow-hidden min-h-[300px] flex flex-col justify-center items-center">
            <RadarVisual emergency={isEmergency} matched={sortedResponses.length} />
            <div className="mt-6 text-center relative z-10">
              <div
                className={`text-xs tracking-[0.3em] uppercase ${isEmergency ? "text-emergency" : "text-electric"}`}
              >
                {req.status === "reserved" ? "Reserved" : "Broadcasting"}
              </div>
              <div className="font-display text-2xl font-semibold text-white mt-2">
                {sortedResponses.length} pharmac{sortedResponses.length === 1 ? "y" : "ies"}{" "}
                responded
              </div>
              <div className="text-xs text-white/50 mt-1">
                {elapsed}s elapsed · {req.meds.length} medicines requested
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 mb-8">
          <div className="glass rounded-3xl p-6">
            <div className="text-xs tracking-[0.3em] uppercase text-emerald mb-2">Prescription</div>
            <div className="font-semibold text-white text-lg">{req.patientName}</div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {req.meds.map((m) => (
                <div key={m.name} className="flex items-center gap-3 p-3 rounded-xl glass-strong">
                  <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center">
                    <Pill className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white truncate">{m.name}</div>
                    <div className="text-xs text-white/50 truncate">{m.dose}</div>
                  </div>
                  <div className="text-[10px] text-emerald font-mono">
                    {Math.round(m.confidence * 100)}%
                  </div>
                </div>
              ))}
            </div>
            {isEmergency && (
              <div className="mt-4 flex items-center gap-2 text-sm text-emergency">
                <Siren className="h-4 w-4 animate-pulse" />
                Emergency mode active · 24/7 pharmacies prioritized
              </div>
            )}
          </div>
        </div>

        {/* Live responses */}
        <div className="flex items-end justify-between mb-3">
          <div>
            <div className="text-xs tracking-[0.3em] uppercase text-electric">Live responses</div>
            <div className="text-lg font-semibold text-white mt-1">
              {req.status === "reserved" ? "Reservation confirmed" : "Choose a pharmacy"}
            </div>
          </div>
          {sortedResponses.length === 0 && (
            <div className="text-xs text-white/50 flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" /> Waiting for first match…
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <AnimatePresence>
            {sortedResponses.map((r, i) => (
              <motion.div
                key={r.pharmacyId}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35, delay: i === 0 ? 0 : 0.05 }}
                className={`relative glass-strong rounded-2xl p-5 overflow-hidden ${
                  req.selectedPharmacyId === r.pharmacyId
                    ? "border-emerald/60 glow-blue"
                    : r.emergency
                      ? "border-emergency/30"
                      : "border-white/10"
                }`}
              >
                {req.selectedPharmacyId === r.pharmacyId && (
                  <div className="absolute top-3 right-3 text-[10px] tracking-widest text-emerald flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> RESERVED
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <div
                    className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                      r.emergency ? "gradient-emergency" : "gradient-primary"
                    }`}
                  >
                    {r.emergency ? (
                      <Siren className="h-5 w-5 text-white" />
                    ) : (
                      <Sparkles className="h-5 w-5 text-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white truncate">{r.pharmacyName}</div>
                    <div className="text-xs text-white/50 truncate">{r.address}</div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  <Metric
                    label="Avail"
                    value={`${Math.round(r.availability * 100)}%`}
                    accent={
                      r.availability === 1
                        ? "text-emerald"
                        : r.availability >= 0.5
                          ? "text-electric"
                          : "text-emergency"
                    }
                  />
                  <Metric label="Total" value={`₹${r.totalPrice}`} />
                  <Metric label="ETA" value={`${r.etaMin}m`} accent="text-emerald" />
                  <Metric label="Dist" value={`${r.distanceKm}km`} />
                </div>

                {r.missingItems.length > 0 && (
                  <div className="mt-3 text-[11px] text-emergency/80 flex items-start gap-1">
                    <XCircle className="h-3 w-3 mt-0.5 shrink-0" />
                    Missing: {r.missingItems.join(", ")}
                  </div>
                )}

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => reserve(r)}
                    disabled={req.status === "reserved"}
                    className="flex-1 gradient-primary text-white rounded-xl py-2.5 text-sm font-medium glow-blue disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Package className="h-3.5 w-3.5" />
                    {req.selectedPharmacyId === r.pharmacyId ? "Reserved" : "Reserve"}
                  </button>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2.5 glass rounded-xl text-sm text-white hover:bg-white/10 flex items-center gap-1"
                  >
                    <MapPin className="h-3.5 w-3.5" /> Navigate
                  </a>
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px] text-white/40">
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-emerald" /> {r.rating ?? "—"}
                    <Clock className="h-3 w-3 ml-2" /> Replied{" "}
                    {Math.max(1, Math.round((Date.now() - r.respondedAt) / 1000))}s ago
                  </span>
                  {r.delivery && (
                    <span className="flex items-center gap-1 text-electric">
                      <Truck className="h-3 w-3" /> Delivery available
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {sortedResponses.length === 0 && <SkeletonCard />}
        </div>

        {req.status === "reserved" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 glass rounded-3xl p-6 flex items-center gap-4"
          >
            <div className="h-12 w-12 rounded-2xl gradient-primary flex items-center justify-center">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1">
              <div className="text-white font-semibold">Your medicines are being prepared.</div>
              <div className="text-xs text-white/60 mt-1">
                You'll get a notification when ready. Tap navigate to head over.
              </div>
            </div>
            <button
              onClick={() => nav({ to: "/orders" })}
              className="text-sm text-white px-4 py-2 rounded-full glass hover:bg-white/10 flex items-center gap-1"
            >
              View orders <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="glass rounded-lg py-2">
      <div className={`text-sm font-semibold ${accent ?? "text-white"}`}>{value}</div>
      <div className="text-[10px] tracking-widest text-white/40 uppercase">{label}</div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="glass-strong rounded-2xl p-5 min-h-[220px] flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="h-6 w-6 animate-spin text-electric mx-auto" />
        <div className="text-xs text-white/40 mt-3">Pharmacies are reviewing your request…</div>
      </div>
    </div>
  );
}

function RadarVisual({ emergency, matched }: { emergency: boolean; matched: number }) {
  const color = emergency ? "oklch(0.70 0.22 25)" : "oklch(0.72 0.19 240)";
  return (
    <div className="relative h-48 w-48">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute inset-0 rounded-full border"
          style={{ borderColor: color }}
          animate={{ scale: [0.4, 1.4], opacity: [0.6, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
        />
      ))}
      <div
        className="absolute inset-[36%] rounded-full"
        style={{ background: color, boxShadow: `0 0 40px ${color}` }}
      />
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(from 0deg, ${color}55, transparent 30%, transparent 100%)`,
          mask: "radial-gradient(circle, transparent 30%, black 32%)",
          WebkitMask: "radial-gradient(circle, transparent 30%, black 32%)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
      />
      {/* Matched dots */}
      {Array.from({ length: matched }).map((_, i) => {
        const angle = (i * 73) % 360;
        const r = 60 + (i % 3) * 14;
        const x = 96 + Math.cos((angle * Math.PI) / 180) * r;
        const y = 96 + Math.sin((angle * Math.PI) / 180) * r;
        return (
          <motion.span
            key={i}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute h-2.5 w-2.5 rounded-full"
            style={{
              left: x,
              top: y,
              background: "oklch(0.78 0.18 165)",
              boxShadow: "0 0 12px oklch(0.78 0.18 165)",
              transform: "translate(-50%, -50%)",
            }}
          />
        );
      })}
    </div>
  );
}
