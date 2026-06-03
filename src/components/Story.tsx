import { motion } from "framer-motion";
import { Clock, HeartPulse, ScanLine, BadgeIndianRupee, ShieldCheck } from "lucide-react";

const sections = [
  {
    icon: Clock,
    eyebrow: "The Problem",
    title: "Patients waste critical time searching from one pharmacy to another.",
    body: "Every minute spent calling, walking, and asking is a minute the body waits. In emergencies, those minutes decide outcomes.",
    accent: "text-emergency",
  },
  {
    icon: HeartPulse,
    eyebrow: "The Origin",
    title: "Born from a real medical emergency.",
    body: "After watching a loved one wait helplessly for a single life-saving medicine, we knew accessibility — not innovation — was the missing layer in healthcare.",
    accent: "text-electric",
  },
  {
    icon: ScanLine,
    eyebrow: "AI Prescription Scan",
    title: "Snap. Extract. Locate.",
    body: "Upload any handwritten or printed prescription. Our OCR + medical NLP extracts medicines, dosages, and finds nearby pharmacies in seconds.",
    accent: "text-electric",
  },
  {
    icon: BadgeIndianRupee,
    eyebrow: "Price Transparency",
    title: "Compare prices across pharmacies — instantly.",
    body: "Branded vs generic, MRP vs street price. We surface the most affordable verified options near you.",
    accent: "text-emerald",
  },
  {
    icon: ShieldCheck,
    eyebrow: "Verification",
    title: "Scan your strip. Confirm it’s genuine.",
    body: "Counterfeit detection, expiry checks, dosage match, and manufacturer verification — all in one tap.",
    accent: "text-emerald",
  },
];

export function Story() {
  return (
    <section className="relative py-32 px-6">
      <div className="max-w-5xl mx-auto space-y-32">
        {sections.map((s, idx) => (
          <motion.div
            key={s.title}
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className={`flex flex-col md:flex-row items-center gap-10 ${
              idx % 2 ? "md:flex-row-reverse" : ""
            }`}
          >
            <div className="relative w-full md:w-1/2">
              <div className="glass-strong rounded-3xl aspect-[4/3] p-8 relative overflow-hidden">
                <div className="absolute -inset-20 opacity-50 blur-3xl gradient-primary animate-slow-spin" />
                <div className="relative h-full w-full flex items-center justify-center">
                  <s.icon className={`h-32 w-32 ${s.accent}`} strokeWidth={1.2} />
                </div>
                <div className="absolute bottom-4 left-4 text-[10px] tracking-[0.3em] text-white/40">
                  0{idx + 1} / 0{sections.length}
                </div>
              </div>
            </div>

            <div className="w-full md:w-1/2">
              <div className={`text-xs tracking-[0.3em] uppercase mb-3 ${s.accent}`}>
                {s.eyebrow}
              </div>
              <h3 className="font-display text-3xl md:text-4xl font-semibold text-white leading-tight">
                {s.title}
              </h3>
              <p className="mt-4 text-white/70 leading-relaxed">{s.body}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
