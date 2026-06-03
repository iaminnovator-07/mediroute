import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Upload, Siren, Compass, Pill, MapPin, ShieldCheck, Sparkles } from "lucide-react";

const rotating = ["Runs Out.", "It's Late.", "It Hurts.", "It Matters."];

export function Hero() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % rotating.length), 2200);
    return () => clearInterval(t);
  }, []);

  return (
    <section
      id="top"
      className="relative min-h-screen flex items-center justify-center pt-32 pb-20 px-6 overflow-hidden"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 grid-bg [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 18 }).map((_, k) => (
          <motion.span
            key={k}
            className="absolute rounded-full"
            style={{
              left: `${(k * 53) % 100}%`,
              top: `${(k * 37) % 100}%`,
              width: 2 + (k % 4),
              height: 2 + (k % 4),
              background: k % 2 ? "oklch(0.72 0.19 240)" : "oklch(0.78 0.18 165)",
              boxShadow: "0 0 12px currentColor",
              color: k % 2 ? "oklch(0.72 0.19 240)" : "oklch(0.78 0.18 165)",
            }}
            animate={{ y: [0, -30, 0], opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 6 + (k % 5), repeat: Infinity, delay: k * 0.3 }}
          />
        ))}
      </div>

      {/* Floating prescription cards */}
      <FloatingCard
        className="hidden lg:flex left-[6%] top-[22%]"
        delay={0.3}
        icon={<Pill className="h-4 w-4 text-emerald" />}
        title="Amoxicillin 500mg"
        sub="3 pharmacies nearby"
      />
      <FloatingCard
        className="hidden lg:flex right-[6%] top-[28%]"
        delay={0.5}
        icon={<MapPin className="h-4 w-4 text-electric" />}
        title="Apollo Pharmacy"
        sub="0.8 km · in stock"
      />
      <FloatingCard
        className="hidden lg:flex right-[10%] bottom-[22%]"
        delay={0.7}
        icon={<ShieldCheck className="h-4 w-4 text-emerald" />}
        title="Verified ✓"
        sub="Genuine batch · Exp 2027"
      />
      <FloatingCard
        className="hidden lg:flex left-[8%] bottom-[18%]"
        delay={0.9}
        icon={<Sparkles className="h-4 w-4 text-electric" />}
        title="AI Prescription Scan"
        sub="OCR · 98.7% accuracy"
      />

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6"
        >
          <span className="h-2 w-2 rounded-full bg-emerald animate-pulse" />
          <span className="text-xs tracking-wide text-white/80">Live in pilot · Mumbai</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-5xl sm:text-6xl md:text-7xl font-bold leading-[1.05] tracking-tight"
        >
          <span className="text-white">Find Medicines</span>
          <br />
          <span className="text-white">Before Time</span>{" "}
          <AnimatePresence mode="wait">
            <motion.span
              key={rotating[i]}
              initial={{ y: 30, opacity: 0, filter: "blur(8px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0)" }}
              exit={{ y: -30, opacity: 0, filter: "blur(8px)" }}
              transition={{ duration: 0.5 }}
              className="inline-block text-gradient-primary"
            >
              {rotating[i]}
            </motion.span>
          </AnimatePresence>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="mt-7 text-lg text-white/70 max-w-2xl mx-auto"
        >
          A real-time medicine accessibility network. Upload your prescription — nearby pharmacies
          respond instantly with stock, price, and pickup time. Like Uber, but for the medicines
          that can't wait.
        </motion.p>

        <motion.div
          id="hero-cta"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="mt-9 flex flex-wrap justify-center gap-3"
        >
          <GlowButton
            href="/hospital-select"
            variant="primary"
            icon={<Upload className="h-4 w-4" />}
          >
            Upload Prescription
          </GlowButton>
          <GlowButton href="/emergency" variant="emergency" icon={<Siren className="h-4 w-4" />}>
            Emergency Search
          </GlowButton>
          <GlowButton href="#features" variant="ghost" icon={<Compass className="h-4 w-4" />}>
            Explore Platform
          </GlowButton>
        </motion.div>

        {/* Live stats */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto"
        >
          {[
            { v: "10,000+", l: "Medicines Indexed" },
            { v: "500+", l: "Partner Pharmacies" },
            { v: "24/7", l: "Emergency Discovery" },
            { v: "AI", l: "Verification System" },
          ].map((s) => (
            <div
              key={s.l}
              className="glass rounded-2xl p-5 hover:border-electric/40 transition-colors"
            >
              <div className="text-2xl font-bold text-gradient-primary">{s.v}</div>
              <div className="text-xs text-white/60 mt-1">{s.l}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function FloatingCard({
  className,
  icon,
  title,
  sub,
  delay = 0,
}: {
  className?: string;
  icon: React.ReactNode;
  title: string;
  sub: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.8 }}
      className={`absolute glass-strong rounded-2xl px-4 py-3 flex items-center gap-3 animate-float ${className}`}
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="h-9 w-9 rounded-xl bg-white/5 flex items-center justify-center">{icon}</div>
      <div className="text-left">
        <div className="text-sm font-medium text-white">{title}</div>
        <div className="text-xs text-white/60">{sub}</div>
      </div>
    </motion.div>
  );
}

function GlowButton({
  children,
  icon,
  variant,
  href,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  variant: "primary" | "emergency" | "ghost";
  href: string;
}) {
  const styles =
    variant === "primary"
      ? "gradient-primary text-white shadow-[0_0_30px_oklch(0.72_0.19_240/0.55)] hover:shadow-[0_0_50px_oklch(0.72_0.19_240/0.85)]"
      : variant === "emergency"
        ? "gradient-emergency text-white shadow-[0_0_30px_oklch(0.70_0.22_25/0.6)] hover:shadow-[0_0_50px_oklch(0.70_0.22_25/0.9)]"
        : "glass text-white hover:bg-white/10";
  return (
    <motion.a
      href={href}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
      className={`group relative inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-medium transition-all ${styles}`}
    >
      <span className="relative z-10 flex items-center gap-2">
        {icon}
        {children}
      </span>
    </motion.a>
  );
}
