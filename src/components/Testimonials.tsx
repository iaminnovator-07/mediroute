import { motion } from "framer-motion";
import { Quote } from "lucide-react";

const items = [
  {
    q: "Found urgent medicines nearby within minutes during an emergency.",
    n: "Riya S.",
    r: "Patient · Mumbai",
  },
  {
    q: "I no longer call 6 pharmacies. One scan, done.",
    n: "Dr. Arvind K.",
    r: "Physician · Bandra",
  },
  {
    q: "Verification gave my parents real peace of mind.",
    n: "Karan M.",
    r: "Caretaker · Andheri",
  },
];

export function Testimonials() {
  return (
    <section className="relative py-32 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <div className="text-xs tracking-[0.3em] uppercase text-electric mb-3">Voices</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-white">
            Real stories from <span className="text-gradient-primary">early users</span>.
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.map((t, i) => (
            <motion.div
              key={t.n}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="glass-strong rounded-3xl p-7 hover:border-electric/40 transition-colors"
            >
              <Quote className="h-6 w-6 text-electric mb-4" />
              <p className="text-white/85 leading-relaxed">{t.q}</p>
              <div className="mt-6 pt-5 border-t border-white/10">
                <div className="text-sm text-white font-medium">{t.n}</div>
                <div className="text-xs text-white/50">{t.r}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
