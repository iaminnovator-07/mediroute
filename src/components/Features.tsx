import { motion } from "framer-motion";
import {
  Siren,
  MapPinned,
  ScanLine,
  BadgeIndianRupee,
  ShieldCheck,
  Pill,
  BellRing,
  Languages,
} from "lucide-react";

const features = [
  {
    icon: Siren,
    title: "Emergency Discovery",
    body: "One-tap surfacing of urgently needed medicines near you, 24/7.",
    color: "from-emergency/40 to-emergency/0",
  },
  {
    icon: MapPinned,
    title: "Nearby Pharmacies",
    body: "Live stock and distance from 500+ partner stores.",
    color: "from-electric/40 to-electric/0",
  },
  {
    icon: ScanLine,
    title: "AI Prescription OCR",
    body: "Snap a script — we extract medicines and dosages.",
    color: "from-electric/40 to-electric/0",
  },
  {
    icon: BadgeIndianRupee,
    title: "Price Transparency",
    body: "Compare branded vs generic prices instantly.",
    color: "from-emerald/40 to-emerald/0",
  },
  {
    icon: ShieldCheck,
    title: "Medicine Verification",
    body: "Counterfeit & expiry checks via strip scanning.",
    color: "from-emerald/40 to-emerald/0",
  },
  {
    icon: Pill,
    title: "Generic Alternatives",
    body: "Find affordable approved substitutes.",
    color: "from-emerald/40 to-emerald/0",
  },
  {
    icon: BellRing,
    title: "Smart Reminders",
    body: "Personalized intake reminders & refills.",
    color: "from-electric/40 to-electric/0",
  },
  {
    icon: Languages,
    title: "Multilingual Assistant",
    body: "Hindi, English, Marathi & more.",
    color: "from-electric/40 to-electric/0",
  },
];

export function Features() {
  return (
    <section id="features" className="relative py-32 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <div className="text-xs tracking-[0.3em] uppercase text-electric mb-3">Platform</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-white">
            Built for the moments that <span className="text-gradient-primary">matter</span>.
          </h2>
          <p className="mt-4 text-white/60 max-w-2xl mx-auto">
            A vertically integrated stack — from prescription to pharmacy to verification.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.05 }}
              whileHover={{ y: -6 }}
              className="group relative glass rounded-2xl p-6 overflow-hidden hover:border-white/20 transition-colors"
            >
              <div
                className={`absolute -top-20 -right-20 h-40 w-40 rounded-full bg-gradient-to-br ${f.color} blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
              />
              <div className="relative">
                <div className="h-11 w-11 rounded-xl glass-strong flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <f.icon className="h-5 w-5 text-white" />
                </div>
                <div className="text-base font-semibold text-white">{f.title}</div>
                <p className="mt-2 text-sm text-white/60 leading-relaxed">{f.body}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
