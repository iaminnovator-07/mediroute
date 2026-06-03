import { Activity } from "lucide-react";

export function Footer() {
  return (
    <footer className="relative py-14 px-6 border-t border-white/10">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center">
            <Activity className="h-4 w-4 text-white" strokeWidth={2.8} />
          </div>
          <div>
            <div className="text-xs tracking-[0.25em] text-white/50">SYGNIX</div>
            <div className="text-sm font-semibold text-white">MediRoute AI</div>
          </div>
        </div>
        <div className="text-xs text-white/40">
          © {new Date().getFullYear()} SYGNIX. Healthcare should never wait.
        </div>
        <div className="flex gap-5 text-xs text-white/60">
          <a href="#" className="hover:text-white">
            Privacy
          </a>
          <a href="#" className="hover:text-white">
            Terms
          </a>
          <a href="#" className="hover:text-white">
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}
