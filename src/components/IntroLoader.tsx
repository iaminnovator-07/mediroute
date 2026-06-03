import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, MapPin } from "lucide-react";

export function IntroLoader({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 700);
    const t2 = setTimeout(() => setPhase(2), 1900);
    const t3 = setTimeout(() => setPhase(3), 3100);
    const t4 = setTimeout(() => onDone(), 4000);
    return () => [t1, t2, t3, t4].forEach(clearTimeout);
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[oklch(0.08_0.03_265)] overflow-hidden"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      {/* Particles */}
      <div className="absolute inset-0">
        {Array.from({ length: 30 }).map((_, i) => (
          <motion.span
            key={i}
            className="absolute h-1 w-1 rounded-full bg-electric"
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 53) % 100}%`,
              boxShadow: "0 0 10px oklch(0.72 0.19 240)",
            }}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: [0, 1, 0], scale: [0, 1, 0] }}
            transition={{ duration: 3, repeat: Infinity, delay: i * 0.1 }}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {phase < 3 && (
          <motion.div
            key="logo"
            className="relative flex flex-col items-center"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.4, filter: "blur(20px)" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="relative">
              <span className="absolute inset-0 rounded-full bg-electric/30 blur-2xl animate-pulse-ring" />
              <div className="relative h-24 w-24 rounded-2xl gradient-primary flex items-center justify-center glow-blue animate-heartbeat">
                <Activity className="h-12 w-12 text-white" strokeWidth={2.5} />
              </div>
            </div>

            <motion.h1
              className="mt-8 text-3xl font-bold tracking-[0.35em] text-white"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              SYGNIX
            </motion.h1>

            <AnimatePresence>
              {phase >= 1 && (
                <motion.p
                  className="mt-6 text-base text-white/70 tracking-wide"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                >
                  Healthcare should never wait.
                </motion.p>
              )}
            </AnimatePresence>

            {phase >= 2 && (
              <motion.div
                className="mt-10 flex gap-3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {[0, 1, 2, 3].map((i) => (
                  <motion.div
                    key={i}
                    initial={{ y: 0, scale: 0.5, opacity: 0 }}
                    animate={{ y: [0, -20, 0], scale: 1, opacity: 1 }}
                    transition={{ duration: 0.9, delay: i * 0.1 }}
                  >
                    <MapPin className="h-5 w-5 text-emerald" />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.p
        className="absolute bottom-8 text-xs text-white/50 tracking-widest"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        Made with <span className="text-emergency">♥</span> by SYGNIX
      </motion.p>
    </motion.div>
  );
}
