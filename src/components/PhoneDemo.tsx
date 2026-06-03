import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Upload, ScanLine, MapPin, BadgeIndianRupee, ShieldCheck, Check } from "lucide-react";

const screens = [
  {
    key: "upload",
    title: "Upload Prescription",
    icon: Upload,
    body: "Drop your script — PDF or image.",
  },
  { key: "ocr", title: "AI Extracting…", icon: ScanLine, body: "Reading 4 medicines · 96%" },
  { key: "map", title: "3 Pharmacies Nearby", icon: MapPin, body: "Apollo · 0.8km · In stock" },
  { key: "price", title: "Compare Prices", icon: BadgeIndianRupee, body: "₹240 → ₹168 generic" },
  { key: "verify", title: "Verified Genuine", icon: ShieldCheck, body: "Batch ok · Exp 04/2027" },
];

export function PhoneDemo() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % screens.length), 2400);
    return () => clearInterval(t);
  }, []);
  const S = screens[i];

  return (
    <section id="demo" className="relative py-32 px-6 overflow-hidden">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
        <div>
          <div className="text-xs tracking-[0.3em] uppercase text-emerald mb-3">Live Demo</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-white leading-tight">
            From prescription to <span className="text-gradient-primary">pickup</span> in under a
            minute.
          </h2>
          <p className="mt-5 text-white/70 leading-relaxed">
            Watch the full journey — upload, extract, locate, compare, reserve, and verify — without
            ever leaving the app.
          </p>
          <div className="mt-8 space-y-3">
            {screens.map((s, idx) => (
              <div
                key={s.key}
                className={`flex items-center gap-3 transition-opacity ${idx === i ? "opacity-100" : "opacity-40"}`}
              >
                <div
                  className={`h-7 w-7 rounded-full flex items-center justify-center ${idx === i ? "gradient-primary" : "glass"}`}
                >
                  <Check className="h-3.5 w-3.5 text-white" />
                </div>
                <span className="text-sm text-white">{s.title}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Phone mockup */}
        <div className="relative flex justify-center">
          <div className="absolute -inset-10 gradient-primary opacity-30 blur-3xl rounded-full" />
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            className="relative w-[280px] h-[580px] rounded-[3rem] glass-strong p-3 shadow-[0_40px_80px_-20px_oklch(0_0_0/0.6)]"
          >
            <div className="absolute top-3 left-1/2 -translate-x-1/2 h-6 w-28 bg-black/60 rounded-b-2xl z-10" />
            <div className="h-full w-full rounded-[2.4rem] bg-gradient-to-b from-[oklch(0.18_0.04_265)] to-[oklch(0.12_0.04_265)] relative overflow-hidden">
              {/* status bar */}
              <div className="flex justify-between px-6 pt-3 text-[10px] text-white/60">
                <span>9:41</span>
                <span>MediRoute</span>
              </div>

              <div className="p-5 mt-4">
                <div className="text-xs text-white/50">
                  Step {i + 1} of {screens.length}
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={S.key}
                    initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0)" }}
                    exit={{ opacity: 0, y: -14, filter: "blur(6px)" }}
                    transition={{ duration: 0.45 }}
                    className="mt-4"
                  >
                    <div className="h-14 w-14 rounded-2xl gradient-primary flex items-center justify-center glow-blue mb-4">
                      <S.icon className="h-6 w-6 text-white" />
                    </div>
                    <div className="text-lg font-semibold text-white">{S.title}</div>
                    <div className="text-xs text-white/60 mt-1">{S.body}</div>

                    <div className="mt-6 space-y-2">
                      {[0, 1, 2].map((r) => (
                        <div key={r} className="glass rounded-xl p-3">
                          <div className="h-2 w-2/3 rounded bg-white/20 mb-2" />
                          <div className="h-2 w-1/3 rounded bg-white/10" />
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* pulse map ring */}
              {S.key === "map" && (
                <div className="absolute bottom-12 left-1/2 -translate-x-1/2">
                  <span className="absolute inset-0 rounded-full bg-electric/40 animate-pulse-ring" />
                  <div className="h-3 w-3 rounded-full bg-electric glow-blue" />
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
