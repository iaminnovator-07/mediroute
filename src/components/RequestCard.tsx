import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Siren,
  Bell,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  FileImage,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { DEMO_HOSPITALS, DEMO_PHARMACIES } from "@/lib/demo-data";
import type { LiveRequest } from "@/lib/live-requests";

export function RequestCard({
  req,
  pharmacyId,
  onAccept,
  onReject,
}: {
  req: LiveRequest;
  pharmacyId: string;
  onAccept: (price: number, eta: number, delivery: boolean) => void;
  onReject: () => void;
}) {
  const distance = req.distance ?? 2.5; // fallback
  const suggested = req.meds.reduce((s, m) => s + 80 * (m.qty ?? 1), 0);
  const hospital = req.hospitalName
    ? DEMO_HOSPITALS.find((h) => h.name === req.hospitalName)
    : undefined;

  const [price, setPrice] = useState(suggested);
  const [eta, setEta] = useState(Math.max(8, Math.round(distance * 4)));
  const [delivery, setDelivery] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [showRx, setShowRx] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const elapsed = Math.floor((now - req.createdAt) / 1000);
  const rx = req.prescription;
  const isImage = rx?.mime?.startsWith("image/");

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, x: -40 }}
      transition={{ duration: 0.35 }}
      className={`relative glass-strong rounded-2xl p-5 overflow-hidden ${
        req.emergency ? "border-emergency/50 glow-red" : "border-white/10"
      }`}
    >
      {req.emergency && (
        <div className="absolute top-0 left-0 right-0 h-1 gradient-emergency animate-pulse" />
      )}

      <div className="flex items-start gap-3">
        <div
          className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${
            req.emergency ? "gradient-emergency" : "gradient-primary"
          }`}
        >
          {req.emergency ? (
            <Siren className="h-5 w-5 text-white animate-pulse" />
          ) : (
            <Bell className="h-5 w-5 text-white" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="font-semibold text-white">{req.patientName}</div>
            {req.emergency && (
              <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-emergency/15 text-emergency">
                {req.emergencyReason ?? "Emergency"}
              </span>
            )}
            {req.aiSource === "ai" && (
              <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-electric/15 text-electric flex items-center gap-1">
                <Sparkles className="h-2.5 w-2.5" /> AI parsed
              </span>
            )}
          </div>
          <div className="text-xs text-white/50 mt-0.5 flex items-center gap-3">
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {distance.toFixed(1)} km away
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {elapsed}s ago
            </span>
          </div>
          {hospital && (
            <div className="mt-2 text-xs text-white/50 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5">
                <MapPin className="h-3 w-3" /> {hospital.name}
              </span>
              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full ${hospital.openNow ? "bg-emerald/10 text-emerald" : "bg-white/10 text-white/70"}`}>
                {hospital.hours}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Prescription preview --------------------------------------------- */}
      {rx && (
        <div className="mt-3">
          <button
            onClick={() => setShowRx((v) => !v)}
            className="w-full glass rounded-xl px-3 py-2 flex items-center gap-2 text-xs text-white/80 hover:text-white"
          >
            <FileImage className="h-3.5 w-3.5 text-electric" />
            <span className="flex-1 text-left truncate">Prescription · {rx.name}</span>
            <span className="text-white/40">{showRx ? "Hide" : "View"}</span>
          </button>
          {showRx && rx.dataUrl && (
            <div className="mt-2 rounded-xl overflow-hidden glass-strong">
              {isImage ? (
                <img
                  src={rx.dataUrl}
                  alt="Prescription"
                  className="w-full max-h-72 object-contain bg-black/40"
                />
              ) : (
                <a
                  href={rx.dataUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 py-6 text-sm text-electric"
                >
                  Open PDF in new tab <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 space-y-1.5">
        {req.meds.map((m) => (
          <div key={m.name} className="flex items-center justify-between text-sm">
            <span className="text-white/90">{m.name}</span>
            <span className="text-xs text-white/50">
              {m.dose} · qty {m.qty ?? 1}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <NumField label="Total ₹" value={price} onChange={setPrice} />
        <NumField label="ETA min" value={eta} onChange={setEta} />
        <button
          onClick={() => setDelivery((v) => !v)}
          className={`rounded-xl px-2 py-2 text-xs flex items-center justify-center gap-1 transition ${
            delivery ? "gradient-primary text-white" : "glass text-white/70"
          }`}
        >
          <Truck className="h-3.5 w-3.5" /> Delivery {delivery ? "ON" : "OFF"}
        </button>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={() => onAccept(price, eta, delivery)}
          className="flex-1 gradient-primary text-white rounded-xl py-2.5 text-sm font-medium glow-blue flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4" /> Accept request
        </button>
        <button
          onClick={onReject}
          className="px-4 py-2.5 glass rounded-xl text-sm text-white/70 hover:text-white flex items-center gap-1"
        >
          <XCircle className="h-4 w-4" /> Reject
        </button>
      </div>
    </motion.div>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="glass rounded-xl px-3 py-2 flex items-center gap-2">
      <span className="text-[10px] tracking-widest uppercase text-white/40">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full bg-transparent text-sm text-white focus:outline-none"
      />
    </label>
  );
}
