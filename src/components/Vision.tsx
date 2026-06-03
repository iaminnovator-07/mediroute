import { motion } from "framer-motion";

const milestones = [
  { y: "2026", t: "India-wide medicine accessibility" },
  { y: "2027", t: "Hospital integrations & e-prescriptions" },
  { y: "2028", t: "Emergency healthcare infrastructure" },
  { y: "2029", t: "AI-powered healthcare ecosystem" },
];

export function Vision() {
  return (
    <section id="vision" className="relative py-32 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <div className="text-xs tracking-[0.3em] uppercase text-emerald mb-3">Roadmap</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-white">
            The next four years of <span className="text-gradient-primary">access</span>.
          </h2>
        </div>

        <div className="relative">
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-electric/40 to-transparent" />
          <div className="space-y-12">
            {milestones.map((m, i) => (
              <motion.div
                key={m.y}
                initial={{ opacity: 0, x: i % 2 ? 40 : -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7 }}
                className={`relative flex ${i % 2 ? "justify-end" : "justify-start"}`}
              >
                <div className="absolute left-1/2 -translate-x-1/2 top-6 h-3 w-3 rounded-full bg-electric glow-blue" />
                <div
                  className={`w-[45%] glass-strong rounded-2xl p-6 ${i % 2 ? "text-left" : "text-right"}`}
                >
                  <div className="text-2xl font-bold text-gradient-primary">{m.y}</div>
                  <div className="mt-1 text-white/80">{m.t}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
