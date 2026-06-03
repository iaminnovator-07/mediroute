import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { Activity } from "lucide-react";

const links = [
  { label: "Platform", href: "#features" },
  { label: "Demo", href: "#demo" },
  { label: "Vision", href: "#vision" },
  { label: "About", href: "#about" },
];

export function Navbar() {
  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, delay: 0.2 }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(1100px,calc(100%-2rem))]"
    >
      <div className="glass-strong rounded-full px-5 py-3 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-2.5">
          <div className="relative h-8 w-8 rounded-lg gradient-primary flex items-center justify-center">
            <Activity className="h-4 w-4 text-white" strokeWidth={2.8} />
            <span className="absolute inset-0 rounded-lg bg-electric/40 blur-md -z-10" />
          </div>
          <div className="leading-tight">
            <div className="text-xs tracking-[0.25em] text-white/50">SYGNIX</div>
            <div className="text-sm font-semibold text-white">MediRoute AI</div>
          </div>
        </a>

        <nav className="hidden md:flex items-center gap-7">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm text-white/70 hover:text-white transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="hidden sm:inline-flex text-sm text-white/80 hover:text-white px-4 py-2 transition-colors"
          >
            Sign in
          </Link>
          <Link
            to="/dashboard"
            className="text-sm font-medium px-4 py-2 rounded-full gradient-primary text-white shadow-[0_0_20px_oklch(0.72_0.19_240/0.5)] hover:shadow-[0_0_30px_oklch(0.72_0.19_240/0.8)] transition-shadow"
          >
            Launch app
          </Link>
        </div>
      </div>
    </motion.header>
  );
}
