import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, ScanLine, Loader2, Camera, CheckCircle2, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export const Route = createFileRoute("/_authenticated/verify")({
  component: Verify,
});

export function Verify() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [stage, setStage] = useState<"idle" | "scanning" | "done">("idle");
  const [result, setResult] = useState<null | typeof DEMO>(null);

  function pick(f: File) {
    setPreview(URL.createObjectURL(f));
    setStage("scanning");
    setResult(null);
    setTimeout(() => {
      setResult(DEMO);
      setStage("done");
    }, 1800);
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl">
      <PageHeader
        eyebrow="Verification"
        title="Verify Medicine"
        subtitle="Confirm authenticity, check expiry, and validate dosage of any medicine."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Scanner */}
        <div className="relative glass-strong rounded-3xl overflow-hidden min-h-[420px] flex items-center justify-center">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])}
          />
          {preview ? (
            <>
              <img src={preview} className="w-full h-full object-cover" alt="Strip" />
              {stage === "scanning" && (
                <>
                  <div className="absolute inset-6 border-2 border-emerald/60 rounded-2xl">
                    <span className="absolute -top-1 -left-1 h-4 w-4 border-t-2 border-l-2 border-emerald" />
                    <span className="absolute -top-1 -right-1 h-4 w-4 border-t-2 border-r-2 border-emerald" />
                    <span className="absolute -bottom-1 -left-1 h-4 w-4 border-b-2 border-l-2 border-emerald" />
                    <span className="absolute -bottom-1 -right-1 h-4 w-4 border-b-2 border-r-2 border-emerald" />
                  </div>
                  <motion.div
                    animate={{ y: [0, 360, 0] }}
                    transition={{ repeat: Infinity, duration: 1.6, ease: "linear" }}
                    className="absolute inset-x-6 h-0.5 bg-emerald shadow-[0_0_20px_4px_oklch(0.78_0.18_165)]"
                  />
                </>
              )}
            </>
          ) : (
            <button
              onClick={() => inputRef.current?.click()}
              className="flex flex-col items-center text-center px-8"
            >
              <div className="h-16 w-16 rounded-2xl gradient-primary flex items-center justify-center glow-blue mb-4">
                <Camera className="h-7 w-7 text-white" />
              </div>
              <div className="text-lg font-semibold text-white">Scan medicine strip</div>
              <div className="mt-1 text-xs text-white/50">Tap to use camera or upload an image</div>
            </button>
          )}
        </div>

        {/* Result */}
        <div className="glass rounded-3xl p-6">
          <div className="text-xs tracking-[0.3em] uppercase text-emerald mb-2">Verification</div>
          <div className="font-display text-xl font-semibold text-white">Authenticity Report</div>

          <AnimatePresence mode="wait">
            {stage === "idle" && (
              <motion.p
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-8 text-sm text-white/50"
              >
                Upload or capture a medicine strip to begin.
              </motion.p>
            )}
            {stage === "scanning" && (
              <motion.div
                key="scan"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-8 flex items-center gap-3"
              >
                <Loader2 className="h-4 w-4 animate-spin text-emerald" />
                <span className="text-sm text-white">Verifying batch, expiry & manufacturer…</span>
              </motion.div>
            )}
            {stage === "done" && result && (
              <motion.div
                key="done"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 space-y-3"
              >
                <Banner ok={result.genuine} />
                <Row k="Medicine" v={result.name} />
                <Row k="Manufacturer" v={result.manufacturer} />
                <Row k="Batch" v={result.batch} />
                <Row k="Expiry" v={result.expiry} highlight={result.expirySoon ? "warn" : "ok"} />
                <Row
                  k="Dosage match"
                  v={result.dosageMatch ? "Matches prescription" : "Mismatch"}
                  highlight={result.dosageMatch ? "ok" : "warn"}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

const DEMO = {
  genuine: true,
  name: "Augmentin 625 Duo",
  manufacturer: "GSK Pharmaceuticals",
  batch: "AGM2034A",
  expiry: "April 2027",
  expirySoon: false,
  dosageMatch: true,
};

function Banner({ ok }: { ok: boolean }) {
  return (
    <div
      className={`flex items-center gap-3 p-4 rounded-xl ${ok ? "bg-emerald/10 border border-emerald/30" : "bg-emergency/10 border border-emergency/30"}`}
    >
      {ok ? (
        <CheckCircle2 className="h-5 w-5 text-emerald" />
      ) : (
        <AlertTriangle className="h-5 w-5 text-emergency" />
      )}
      <div>
        <div className={`text-sm font-semibold ${ok ? "text-emerald" : "text-emergency"}`}>
          {ok ? "Genuine medicine ✓" : "Could not verify"}
        </div>
        <div className="text-xs text-white/60">
          {ok ? "All checks passed" : "Please retake the photo"}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, highlight }: { k: string; v: string; highlight?: "ok" | "warn" }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl glass-strong">
      <span className="text-xs text-white/50">{k}</span>
      <span className={`text-sm ${highlight === "warn" ? "text-emergency" : "text-white"}`}>
        {v}
      </span>
    </div>
  );
}
