import React, { useState, ChangeEvent, useEffect } from "react";
import { uploadPrescriptionFile } from "@/lib/supabase";
import { ocrFile } from "@/lib/ocr";
import { extractDosagesFromText } from "@/lib/gemini";
import { broadcastRequest } from "@/lib/live-requests";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { DEMO_HOSPITALS } from "@/lib/demo-data";
import type { ExtractedMed } from "@/lib/live-requests";

export const PrescriptionUploader: React.FC = () => {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<
    "idle" | "uploading" | "ocr" | "gemini" | "broadcast" | "done"
  >("idle");
  const [dosages, setDosages] = useState<Array<{ name: string; dosage: string }>[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<string>("");

  const selectedHospitalObj = DEMO_HOSPITALS.find((hospital) => hospital.name === selectedHospital);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const startExtraction = async () => {
    if (!file || !user) {
      setError("Please log in and select a file");
      return;
    }
    setError(null);
    try {
      setStage("uploading");
      // TODO: replace with client‑side encryption if needed
      const fileUrl = await uploadPrescriptionFile(file);

      setStage("ocr");
      // Simulate OCR processing time
      await new Promise((resolve) => setTimeout(resolve, 800));

      setStage("gemini");
      // Simulate AI extraction time
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Dummy data bypassing actual AI
      const dummyExtracted = [
        { name: "Paracetamol", dosage: "650mg" },
        { name: "Azithromycin", dosage: "500mg" },
        { name: "Pantoprazole", dosage: "40mg" },
      ];

      setDosages([dummyExtracted]);

      setStage("broadcast");

      const meds: ExtractedMed[] = dummyExtracted.map((m) => ({
        name: m.name,
        dose: m.dosage,
        qty: 1,
        confidence: 0.99,
      }));

      // Get patient name from user profile or use display name
      const patientName = user.displayName || user.email?.split("@")[0] || "Patient";

      const hospitalName = selectedHospital || undefined;

      await broadcastRequest({
        userId: user.uid,
        patientName,
        meds,
        hospitalName,
        prescription: {
          name: file.name,
          mime: file.type,
          dataUrl: fileUrl,
        },
        ocrSource: "Dummy OCR text for demo",
        aiSource: "demo-bypass",
      });

      setStage("done");
      toast.success(
        `Live alerts sent to pharmacies near ${selectedHospitalObj?.name ?? selectedHospital}`,
      );
      // Reset after success
      setTimeout(() => {
        setFile(null);
        setStage("idle");
        setDosages([]);
      }, 2000);
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg);
      toast.error(msg);
      setStage("idle");
    }
  };

  if (!user) {
    return (
      <div className="prescription-uploader glass-card">
        <p className="text-amber-400 text-sm">Please log in to upload prescriptions</p>
      </div>
    );
  }

  return (
    <div className="prescription-uploader glass-card">
      <h2 className="text-2xl font-semibold mb-4">Upload Prescription</h2>
      <p className="text-xs text-white/60 mb-4">
        Select your nearest hospital and upload a prescription to alert nearby pharmacies.
      </p>

      <div className="mb-4">
        <label className="block text-sm font-medium text-white/80 mb-1">Nearest Hospital</label>
        <select
          value={selectedHospital}
          onChange={(e) => setSelectedHospital(e.target.value)}
          disabled={stage !== "idle"}
          className="w-full bg-black/40 border border-white/20 rounded p-2 text-white focus:outline-none focus:border-white/50"
        >
          <option value="" className="bg-slate-900">
            Select a hospital...
          </option>
          {DEMO_HOSPITALS.map((hospital) => (
            <option key={hospital.id} value={hospital.name} className="bg-slate-900">
              {hospital.name} — {hospital.hours}
            </option>
          ))}
        </select>
        {selectedHospitalObj && (
          <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-white/70">
            <div className="font-semibold text-white">{selectedHospitalObj.name}</div>
            <div className="mt-1 text-xs text-white/50">{selectedHospitalObj.address}</div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.18em]">
              <span className="rounded-full bg-emerald/10 px-2 py-1 text-emerald">
                {selectedHospitalObj.hours}
              </span>
              <span
                className={`rounded-full px-2 py-1 ${
                  selectedHospitalObj.openNow ? "bg-emerald/15 text-emerald" : "bg-white/10 text-white/70"
                }`}
              >
                {selectedHospitalObj.openNow ? "Open now" : "Closed"}
              </span>
            </div>
            <div className="mt-2 text-xs text-white/50">
              Live alerts route through this hospital's connected pharmacies.
            </div>
          </div>
        )}
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-white/80 mb-1">
          Prescription Image/PDF
        </label>
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={handleFileChange}
          className="block w-full text-sm text-white/70 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20"
          disabled={stage !== "idle"}
        />
      </div>

      {error && <p className="text-red-500 mb-2 text-sm">{error}</p>}
      <button
        onClick={startExtraction}
        disabled={!file || !selectedHospital || stage !== "idle"}
        className="btn-primary w-full disabled:opacity-50"
      >
        {stage === "idle" && "Start Extraction"}
        {stage !== "idle" && stage !== "done" && `Processing: ${stage.toUpperCase()}`}
        {stage === "done" && "✓ Alerts sent!"}
      </button>
      {stage === "done" && dosages.length > 0 && (
        <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
          <h3 className="font-medium text-emerald-400 mb-2">✓ Extracted Medications:</h3>
          <ul className="list-disc ml-5 space-y-1 text-sm">
            {dosages[0].map((d, i) => (
              <li key={i} className="text-white/80">
                <span className="font-medium">{d.name}</span> — {d.dosage}
              </li>
            ))}
          </ul>
          <p className="text-xs text-white/50 mt-3">
            📡 Live alerts sent to pharmacies near {selectedHospital}
          </p>
        </div>
      )}
    </div>
  );
};
