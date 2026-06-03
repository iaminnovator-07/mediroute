import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Siren, MapPin, Phone, Clock, Loader2 } from "lucide-react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEMO_PHARMACIES, type DemoPharmacy } from "@/lib/demo-data";

export const Route = createFileRoute("/_authenticated/emergency")({
  component: Emergency,
});

function Emergency() {
  const [pharmacies, setPharmacies] = useState<DemoPharmacy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDocs(
          query(collection(db, "pharmacies"), where("emergency", "==", true)),
        );
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DemoPharmacy, "id">),
        }));
        setPharmacies(list.length ? list : DEMO_PHARMACIES.filter((p) => p.emergency));
      } catch {
        setPharmacies(DEMO_PHARMACIES.filter((p) => p.emergency));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="relative min-h-screen p-6 md:p-10 overflow-hidden">
      <div className="absolute inset-0 bg-emergency/5 pointer-events-none" />
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[400px] w-[600px] gradient-emergency opacity-20 blur-[120px] rounded-full" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative max-w-3xl mx-auto text-center mb-10"
      >
        <div className="inline-flex relative mb-4">
          <span className="absolute inset-0 rounded-full bg-emergency/40 animate-pulse-ring" />
          <div className="relative h-16 w-16 rounded-2xl gradient-emergency flex items-center justify-center glow-red">
            <Siren className="h-8 w-8 text-white" />
          </div>
        </div>
        <div className="text-xs tracking-[0.4em] uppercase text-emergency mb-2">Emergency Mode</div>
        <h1 className="font-display text-4xl md:text-5xl font-bold text-white">
          Fastest path to <span className="text-emergency">life-saving medicines</span>.
        </h1>
        <p className="mt-3 text-white/70 max-w-xl mx-auto">
          Auto-prioritized 24/7 pharmacies with verified emergency stock. One tap to call or
          navigate.
        </p>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-6 w-6 animate-spin text-emergency" />
        </div>
      ) : (
        <div className="relative max-w-4xl mx-auto grid gap-3">
          {pharmacies.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-strong rounded-2xl p-5 border-emergency/30 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="h-11 w-11 rounded-xl gradient-emergency flex items-center justify-center glow-red shrink-0">
                  <span className="text-xs font-bold text-white">#{i + 1}</span>
                </div>
                <div>
                  <div className="font-semibold text-white">{p.name}</div>
                  <div className="text-xs text-white/60 mt-1 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {p.address}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-emerald" /> {p.hours}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {p.phone && (
                  <a
                    href={`tel:${p.phone}`}
                    className="glass rounded-full px-4 py-2 text-sm text-white flex items-center gap-2 hover:bg-white/10"
                  >
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                )}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="gradient-emergency text-white rounded-full px-4 py-2 text-sm glow-red"
                >
                  Navigate
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
