import { motion } from "framer-motion";
import { Activity, Cpu, Cloud, Shield, Sparkles, Zap } from "lucide-react";

const stack = [Cpu, Cloud, Shield, Sparkles, Zap];

export function MadeBySygnix() {
  return (
    <section id="about" className="relative py-32 px-6 overflow-hidden">
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full gradient-primary opacity-20 blur-[120px]" />
      <div className="relative max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="inline-flex relative"
        >
          <span className="absolute inset-0 rounded-3xl bg-electric/40 blur-2xl animate-pulse-ring" />
          <div className="relative h-20 w-20 rounded-3xl gradient-primary flex items-center justify-center glow-blue">
            <Activity className="h-10 w-10 text-white" strokeWidth={2.5} />
          </div>
        </motion.div>

        <h3 className="mt-8 text-2xl tracking-[0.4em] text-white font-bold">SYGNIX</h3>
        <p className="mt-6 font-display text-3xl md:text-4xl font-semibold text-white leading-tight">
          Built with <span className="text-gradient-primary">innovation, empathy</span>, and
          purpose.
        </p>
        <p className="mt-4 text-white/60 max-w-xl mx-auto">
          A research-led healthcare studio shipping infrastructure for a more accessible medical
          future.
        </p>

        <div className="mt-12 flex justify-center gap-3">
          {stack.map((Icon, i) => (
            <motion.div
              key={i}
              initial={{ y: 20, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="h-12 w-12 glass-strong rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors"
            >
              <Icon className="h-5 w-5 text-white/80" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
