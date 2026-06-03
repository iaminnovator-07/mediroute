import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Phone, Pill, CheckCircle2, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DEMO_HOSPITALS } from "@/lib/demo-data";
import type { DemoHospital } from "@/lib/demo-data";

export const Route = createFileRoute("/_authenticated/hospital-select")({
  component: HospitalSelect,
});

export function HospitalSelect() {
  const nav = useNavigate();
  const [selected, setSelected] = useState<DemoHospital | null>(null);
  const [hospitals] = useState(DEMO_HOSPITALS);

  const handleSelect = (hospital: DemoHospital) => {
    setSelected(hospital);
  };

  const handleProceed = () => {
    if (selected) {
      // Store selected hospital in sessionStorage for the upload flow
      sessionStorage.setItem("selectedHospital", JSON.stringify(selected));
      nav({ to: "/upload" });
    }
  };

  return (
    <div className="p-6 md:p-10">
      <PageHeader
        eyebrow="Step 1"
        title="Select Your Hospital"
        subtitle="Connect with the pharmacy network at your location."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {hospitals.map((hospital, i) => (
          <motion.button
            key={hospital.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => handleSelect(hospital)}
            className={`group relative text-left rounded-2xl p-6 transition-all duration-300 overflow-hidden ${
              selected?.id === hospital.id
                ? "glass border border-electric ring-2 ring-electric/50"
                : "glass border border-white/10 hover:border-white/20"
            }`}
          >
            <div
              className={`absolute -top-16 -right-16 h-32 w-32 rounded-full bg-gradient-to-br ${
                selected?.id === hospital.id
                  ? "from-electric/40 to-transparent"
                  : "from-emerald/20 to-transparent"
              } blur-3xl opacity-0 group-hover:opacity-100 transition`}
            />

            <div className="relative">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-1">
                    {hospital.name}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-white/60 mb-2">
                    <MapPin className="h-4 w-4" />
                    {hospital.address}
                  </div>
                </div>
                {selected?.id === hospital.id && (
                  <div className="h-6 w-6 rounded-full gradient-primary flex items-center justify-center">
                    <CheckCircle2 className="h-4 w-4 text-white" />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 mb-3 text-sm text-white/60">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  {hospital.phone}
                </div>
                <div className="flex items-center gap-2">
                  <Pill className="h-4 w-4 text-emerald" />
                  {hospital.hours}
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-[11px] uppercase tracking-[0.16em] ${{
                    true: "bg-emerald/15 text-emerald",
                    false: "bg-white/10 text-white/70",
                  }[String(hospital.openNow)]}`}
                >
                  {hospital.openNow ? "Open now" : "Closed"}
                </span>
              </div>

              <div className="pt-3 border-t border-white/10">
                <div className="flex items-center gap-2 text-xs text-white/60">
                  <Pill className="h-4 w-4 text-emerald" />
                  <span>
                    Connected to <strong>{hospital.connectedPharmacyIds.length}</strong>{" "}
                    partner pharmacies
                  </span>
                </div>
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {selected && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex gap-3"
        >
          <button
            onClick={() => setSelected(null)}
            className="flex-1 px-6 py-3 rounded-xl glass border border-white/20 text-white hover:border-white/40 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleProceed}
            className="flex-1 px-6 py-3 rounded-xl bg-gradient-to-r from-electric to-emerald text-white font-semibold hover:shadow-lg hover:shadow-electric/50 transition-all flex items-center justify-center gap-2 group"
          >
            Proceed to Upload
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
          </button>
        </motion.div>
      )}

      {!selected && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-8 text-white/60"
        >
          Select a hospital to continue
        </motion.div>
      )}
    </div>
  );
}
