import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Bell, BatteryCharging, Shield, Activity, PackageOpen } from "lucide-react";
import { toast } from "sonner";

interface ProductsSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProductsSoonModal({ isOpen, onClose }: ProductsSoonModalProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setTimeout(() => {
      toast.success("holographic uplink secured!", {
        description: `we will beam updates directly to ${email} when the inventory drops.`,
        duration: 5000,
      });
      setEmail("");
      setLoading(false);
      onClose();
    }, 1200);
  };

  const mockProducts = [
    {
      name: "Sygnix MediBand v1",
      tag: "WEARABLE HUD",
      desc: "ECG, live pulse monitoring, and vibrating micro-pulses for medication alarms.",
      status: "Beta Testing",
      color: "border-electric/30 shadow-glow-blue",
      accent: "text-electric",
      icon: Activity,
      charge: "48h life",
    },
    {
      name: "MediRoute Diagnostic Dock",
      tag: "AI DIAGNOSTICS",
      desc: "Analyze blood oxygen, verify pill strips in 2.4s, and sync with nearby emergency hubs.",
      status: "FDA Pending",
      color: "border-emerald/30 shadow-glow-emerald",
      accent: "text-emerald",
      icon: Shield,
      charge: "USB-C",
    },
    {
      name: "AI Smart-Pill Organizer",
      tag: "HARDWARE",
      desc: "Pre-load up to 30 medicines; dispenses correct dosage with real-time Firestore sync.",
      status: "In Production",
      color: "border-purple-500/30 hover:border-purple-500/50",
      accent: "text-purple-400",
      icon: PackageOpen,
      charge: "Solar backup",
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[oklch(0.08_0.03_265/0.8)] backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            transition={{ type: "spring", damping: 25, stiffness: 220 }}
            className="relative w-full max-w-3xl glass-holo rounded-3xl p-6 md:p-8 overflow-hidden z-10 max-h-[90vh] overflow-y-auto"
          >
            {/* Background glowing rings */}
            <div className="absolute -top-32 -left-32 h-64 w-64 rounded-full bg-electric/15 blur-[60px] pointer-events-none" />
            <div className="absolute -bottom-32 -right-32 h-64 w-64 rounded-full bg-emerald/15 blur-[60px] pointer-events-none" />

            {/* Futuristic Grid Overlay */}
            <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

            {/* Holographic scanner top beam */}
            <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-electric/60 to-transparent animate-pulse" />

            {/* Header */}
            <div className="flex items-start justify-between relative z-10 mb-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl gradient-primary flex items-center justify-center glow-blue">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <div>
                  <div className="text-[10px] tracking-[0.4em] text-electric uppercase font-mono">
                    sygnix hardware store
                  </div>
                  <h2 className="text-2xl font-display font-bold text-white flex items-center gap-2">
                    Products Coming Soon
                  </h2>
                </div>
              </div>
              <button
                onClick={onClose}
                className="h-8 w-8 rounded-full glass hover:bg-white/10 flex items-center justify-center transition group"
              >
                <X className="h-4 w-4 text-white/60 group-hover:text-white transition" />
              </button>
            </div>

            {/* Subtext */}
            <p className="text-sm text-white/70 relative z-10 mb-8 max-w-xl">
              We are building the next generation of smart healthcare hardware. Seamlessly
              integrates with the MediRoute real-time network for fully autonomous care routing.
            </p>

            {/* Product Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10 mb-8">
              {mockProducts.map((p) => {
                const Icon = p.icon;
                return (
                  <motion.div
                    key={p.name}
                    whileHover={{ y: -6, scale: 1.02 }}
                    className={`glass rounded-2xl p-5 border flex flex-col justify-between min-h-[220px] transition-colors relative overflow-hidden group ${p.color}`}
                  >
                    {/* Glowing highlight corner */}
                    <div className="absolute top-0 right-0 h-16 w-16 bg-gradient-to-bl from-white/5 to-transparent rounded-tr-2xl pointer-events-none" />

                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span
                          className={`text-[9px] tracking-[0.25em] font-mono font-bold uppercase ${p.accent}`}
                        >
                          {p.tag}
                        </span>
                        <span className="text-[9px] bg-white/5 border border-white/10 px-2 py-0.5 rounded-full text-white/50">
                          {p.status}
                        </span>
                      </div>
                      <div className="text-base font-semibold text-white mt-1 group-hover:text-white transition">
                        {p.name}
                      </div>
                      <p className="text-xs text-white/60 mt-2 leading-relaxed">{p.desc}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] text-white/40">
                      <span className="flex items-center gap-1">
                        <Icon className="h-3 w-3" /> Hardware sync
                      </span>
                      <span className="flex items-center gap-1 font-mono text-emerald">
                        <BatteryCharging className="h-3 w-3" /> {p.charge}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Notify Catcher */}
            <div className="glass rounded-2xl p-5 border border-white/10 relative z-10">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                    <Bell className="h-4 w-4 text-electric animate-bounce" /> Secure priority launch
                    access
                  </div>
                  <p className="text-xs text-white/50 mt-1 max-w-md">
                    Submit your neural address to receive localized launch alerts and investor
                    prototype details.
                  </p>
                </div>

                <form
                  onSubmit={handleSubmit}
                  className="w-full sm:w-auto flex items-center gap-2 grow max-w-sm"
                >
                  <input
                    type="email"
                    required
                    placeholder="enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1 glass text-white text-xs placeholder:text-white/30 rounded-xl px-3 py-3 focus:outline-none focus:ring-1 focus:ring-electric/60 transition"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="gradient-primary text-white rounded-xl px-4 py-3 text-xs font-semibold shadow-glow-blue hover:shadow-[0_0_30px_oklch(0.72_0.19_240/0.8)] disabled:opacity-50 transition shrink-0 flex items-center gap-1"
                  >
                    {loading ? "connecting..." : "Secure access"}
                  </button>
                </form>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
