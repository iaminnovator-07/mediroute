import { motion } from "framer-motion";

export function WhyExist() {
  return (
    <section className="relative py-32 px-6 overflow-hidden">
      <div className="absolute inset-0 bg-[oklch(0.10_0.04_265)]" />
      <div className="absolute inset-0 grid-bg opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[600px] gradient-emergency opacity-20 blur-[120px] rounded-full" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9 }}
        className="relative max-w-4xl mx-auto text-center"
      >
        <div className="text-xs tracking-[0.3em] uppercase text-emergency mb-4">Why we exist</div>
        <blockquote className="font-display text-3xl md:text-5xl font-semibold text-white leading-[1.15]">
          “Treatment delays should never happen because{" "}
          <span className="text-gradient-primary">medicines are inaccessible.”</span>
        </blockquote>
        <p className="mt-6 text-white/60 max-w-2xl mx-auto">
          MediRoute AI exists to compress the gap between prescription and recovery — across cities,
          languages, and emergencies.
        </p>
      </motion.div>
    </section>
  );
}
