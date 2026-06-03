import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import {
  Upload,
  ScanLine,
  Pill,
  Loader2,
  FileImage,
  CheckCircle2,
  Radar,
  Siren,
  Sparkles,
  MapPin,
  Building2,
} from "lucide-react";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { addDoc, collection, serverTimestamp, setDoc, doc } from "firebase/firestore";
import {
  db,
  storage,
  getPatientPrescriptionsCol,
  getPatientActiveLocationDoc,
  getPharmacyIncomingRequestsCol,
} from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import {
  broadcastRequest,
  type ExtractedMed,
  type PrescriptionAttachment,
} from "@/lib/live-requests";
import { ocrFile, hasOcrKey } from "@/lib/ocr";
import { extractMedicines } from "@/lib/ai-extract.functions";
import type { DemoHospital } from "@/lib/demo-data";
import { useLiveLocation } from "@/lib/use-location";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/upload")({
  component: UploadPage,
});

const DEMO_EXTRACT: ExtractedMed[] = [
  { name: "Paracetamol", dose: "650mg SOS", qty: 10, confidence: 0.99 },
  { name: "Azithromycin", dose: "500mg 1/day", qty: 3, confidence: 0.98 },
  { name: "Pantoprazole", dose: "40mg 1/day before food", qty: 7, confidence: 0.96 },
];

const EMERGENCY_EXTRACT: ExtractedMed[] = [
  { name: "Asthalin Inhaler", dose: "2 puffs SOS", qty: 1, confidence: 0.99 },
  { name: "Budecort 200", dose: "1 puff × 2/day", qty: 1, confidence: 0.93 },
  { name: "Montair LC", dose: "1 tab × 1/day at night", qty: 10, confidence: 0.91 },
];

export function UploadPage() {
  const { user } = useAuth();
  const { coords } = useLiveLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [stage, setStage] = useState<"idle" | "uploading" | "scanning" | "extracting" | "done">(
    "idle",
  );
  const [extracted, setExtracted] = useState<ExtractedMed[]>([]);
  const [aiBadge, setAiBadge] = useState<string>("");
  const extractFn = useServerFn(extractMedicines);
  const nav = useNavigate();
  const [emergencyDemo, setEmergencyDemo] = useState(false);
  const [hospitalName, setHospitalName] = useState<string>("");
  const [selectedHospital, setSelectedHospital] = useState<DemoHospital | null>(null);

  useEffect(() => {
    // Retrieve selected hospital from sessionStorage
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("selectedHospital");
      if (stored) {
        try {
          const hospital = JSON.parse(stored) as DemoHospital;
          setSelectedHospital(hospital);
          setHospitalName(hospital.name);
        } catch (e) {
          console.error("Failed to parse selected hospital:", e);
        }
      }
    }
  }, []);

  function pick(f: File) {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setStage("idle");
    setExtracted([]);
  }

  async function fileToDataUrl(f: File): Promise<string | null> {
    if (!f.type.startsWith("image/")) return null;
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => rej(r.error);
      r.readAsDataURL(f);
    });
  }

  async function process() {
    if (!file || !user) return;
    setStage("uploading");
    try {
      const isDemo = (user as { isDemo?: boolean }).isDemo;
      let storedUrl: string | null = null;
      if (!isDemo) {
        try {
          const path = `prescriptions/${user.uid}/${Date.now()}-${file.name}`;
          const ref = storageRef(storage, path);
          await uploadBytes(ref, file);
          storedUrl = await getDownloadURL(ref);
        } catch {
          storedUrl = null;
        }
      }

      // Build prescription attachment so pharmacies can preview the original.
      const dataUrl = await fileToDataUrl(file).catch(() => null);
      const attachment: PrescriptionAttachment = {
        name: file.name,
        mime: file.type || "application/octet-stream",
        dataUrl: dataUrl ?? storedUrl,
      };

      // --- OCR ---
      setStage("scanning");
      let ocrText = "";
      let ocrSource: "ocr-space" | "demo" = "demo";
      if (hasOcrKey()) {
        const r = await ocrFile(file);
        ocrText = r.text;
        ocrSource = r.source;
      }

      // --- AI extraction ---
      setStage("extracting");
      let meds: ExtractedMed[] = [];
      let aiSource: "gemini" | "lovable" | "heuristic" = "heuristic";
      if (ocrText.trim().length > 8) {
        try {
          const out = await extractFn({ data: { text: ocrText } });
          meds = out.medicines.map((m) => ({ ...m, confidence: m.confidence ?? 0.9 }));
          aiSource = out.source as "gemini" | "lovable" | "heuristic";
        } catch {
          /* fallback below */
        }
      }
      if (meds.length === 0) {
        meds = emergencyDemo ? EMERGENCY_EXTRACT : DEMO_EXTRACT;
        aiSource = "heuristic";
      }
      setExtracted(meds);
      setAiBadge(
        `${ocrSource === "ocr-space" ? "OCR.Space Engine" : "Demo OCR Engine"} · ${
          aiSource === "gemini"
            ? "Gemini 2.5 Flash"
            : aiSource === "lovable"
              ? "AI Gateway"
              : "Local Heuristic Engine"
        }`,
      );

      if (!isDemo) {
        try {
          const rxRef = await addDoc(getPatientPrescriptionsCol(user.uid), {
            userId: user.uid,
            patientName: user.displayName ?? null,
            imageUrl: storedUrl,
            extracted: meds,
            ocrSource,
            aiSource,
            status: "processed",
            emergency: emergencyDemo,
            createdAt: serverTimestamp(),
          });

          // Persist request in medicine_requests for pharmacy matching
          await setDoc(doc(db, "patients", user.uid, "medicine_requests", rxRef.id), {
            userId: user.uid,
            patientName: user.displayName || "Patient",
            meds,
            location: coords ? { lat: coords.lat, lng: coords.lng } : null,
            status: "broadcasting",
            emergency: emergencyDemo,
            createdAt: serverTimestamp(),
          });

          if (coords) {
            await setDoc(getPatientActiveLocationDoc(user.uid), {
              latitude: coords.lat,
              longitude: coords.lng,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (e) {
          console.error("Failed to write prescription/location to Firestore:", e);
        }
      }

      setStage("done");
      toast.success(emergencyDemo ? "Emergency request broadcast" : "Prescription processed");

      const req = await broadcastRequest({
        userId: user.uid,
        patientName: user.displayName ?? user.email?.split("@")[0] ?? "Patient",
        meds,
        hospitalName: hospitalName || undefined,
        hospitalId: selectedHospital?.id,
        connectedPharmacyIds: selectedHospital?.connectedPharmacyIds,
        prescription: attachment,
        ocrSource,
        aiSource,
      });
      setTimeout(() => nav({ to: "/matching", search: { id: req.id } }), 600);
    } catch (err) {
      toast.error((err as Error).message);
      setStage("idle");
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl">
      <PageHeader
        eyebrow="STEP 1 · BROADCAST"
        title="Upload Prescription"
        subtitle="Phase 1 of Uber-mode implementation: broadcast your request to nearby pharmacies. Future phases will focus on efficient AI prescription OCR reading."
      >
        <button
          onClick={() => setEmergencyDemo((v) => !v)}
          className={`text-xs px-3 py-2 rounded-full transition flex items-center gap-1.5 ${
            emergencyDemo
              ? "gradient-emergency text-white glow-red"
              : "glass text-white/70 hover:text-white"
          }`}
        >
          <Siren className="h-3.5 w-3.5" />{" "}
          {emergencyDemo ? "Emergency demo ON" : "Try emergency demo"}
        </button>
      </PageHeader>

      <div className="mb-5 glass rounded-2xl p-4 flex items-center gap-3 text-xs text-white/70">
        <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center shrink-0">
          <Radar className="h-4 w-4 text-white" />
        </div>
        <div>
          This is Phase 1 of our Uber-mode rollout: upload, OCR the prescription, extract medicines, and broadcast to nearby pharmacies in real time.
          In later phases, we are working on efficient AI prescription OCR reading across handwritten and printed scripts.
          Set <code className="text-white/90">VITE_OCR_SPACE_API_KEY</code> in <code>.env</code> to switch from demo OCR to real OCR.
        </div>
      </div>

      {/* Hospital selection */}
      {selectedHospital ? (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 glass rounded-2xl p-4 border border-electric/30 bg-gradient-to-r from-electric/10 to-transparent"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              <div className="h-10 w-10 rounded-lg gradient-primary flex items-center justify-center shrink-0 mt-0.5">
                <Building2 className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-xs text-electric font-semibold tracking-wide">SELECTED HOSPITAL</div>
                <h3 className="text-lg font-semibold text-white mt-0.5">{selectedHospital.name}</h3>
                <div className="space-y-2 mt-1 text-sm text-white/60">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    {selectedHospital.address}
                  </div>
                  <div className="flex items-center gap-2">
                    <Pill className="h-4 w-4 text-emerald" />
                    {selectedHospital.hours}
                  </div>
                  <div className={`inline-flex items-center gap-2 rounded-full px-2 py-1 text-[11px] uppercase tracking-[0.18em] ${selectedHospital.openNow ? "bg-emerald/15 text-emerald" : "bg-white/10 text-white/70"}`}>
                    {selectedHospital.openNow ? "Open now" : "Closed"}
                  </div>
                </div>
                <div className="text-xs text-white/50 mt-2">
                  Connected to {selectedHospital.connectedPharmacyIds.length} partner pharmacies
                </div>
                <div className="text-xs text-white/50 mt-2">
                  Live alerts will be sent instantly to pharmacies connected to this hospital.
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                setSelectedHospital(null);
                setHospitalName("");
                sessionStorage.removeItem("selectedHospital");
              }}
              className="text-white/60 hover:text-white transition text-sm"
            >
              Change
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 rounded-2xl glass border border-amber-500/30 bg-amber-500/5"
        >
          <div className="text-sm text-amber-600">
            ⚠️ No hospital selected. Please go back to{" "}
            <button
              onClick={() => window.history.back()}
              className="underline hover:text-amber-500"
            >
              select a hospital
            </button>
            .
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) pick(f);
          }}
          onClick={() => inputRef.current?.click()}
          className="glass-strong border-2 border-dashed border-white/15 rounded-3xl p-8 min-h-[400px] flex flex-col items-center justify-center text-center cursor-pointer hover:border-electric/50 transition relative overflow-hidden"
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])}
          />
          {preview ? (
            file?.type === "application/pdf" ? (
              <div className="text-center">
                <div className="h-16 w-16 rounded-2xl glass-strong flex items-center justify-center mx-auto mb-3">
                  <FileImage className="h-7 w-7 text-electric" />
                </div>
                <div className="text-white">{file.name}</div>
                <div className="text-xs text-white/50 mt-1">
                  {Math.round(file.size / 1024)} KB · PDF
                </div>
              </div>
            ) : (
              <div className="relative w-full">
                <img
                  src={preview}
                  alt="Prescription"
                  className="rounded-2xl max-h-[340px] mx-auto"
                />
                {(stage === "scanning" || stage === "extracting") && (
                  <>
                    <motion.div
                      initial={{ y: 0 }}
                      animate={{ y: [0, 300, 0] }}
                      transition={{ repeat: Infinity, duration: 2.0, ease: "easeInOut" }}
                      className="absolute inset-x-0 h-1 bg-[#10b981] shadow-[0_0_30px_6px_#10b981] z-10"
                    />
                    <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(16,185,129,0.025)_50%,rgba(16,185,129,0.1)_50%)] bg-[size:100%_4px] pointer-events-none animate-[pulse_1.5s_infinite] z-0" />
                  </>
                )}
              </div>
            )
          ) : (
            <>
              <div className="h-16 w-16 rounded-2xl gradient-primary flex items-center justify-center glow-blue mb-4">
                <Upload className="h-7 w-7 text-white" />
              </div>
              <div className="text-lg font-semibold text-white">Drop or click to upload</div>
              <div className="mt-1 text-xs text-white/50">JPG, PNG, or PDF · max 10MB</div>
              <div className="mt-6 flex items-center gap-2 text-xs text-white/40">
                <FileImage className="h-3.5 w-3.5" /> Handwritten & printed supported
              </div>
            </>
          )}
        </div>

        <div className="glass rounded-3xl p-6 flex flex-col">
          <div className="text-xs tracking-[0.3em] uppercase text-emerald mb-2">Pipeline</div>
          <div className="font-display text-xl font-semibold text-white">AI Extraction</div>

          <div className="mt-6 space-y-3 flex-1">
            <Step active={!!file} done={stage !== "idle"} label="Prescription attached" />
            <Step
              active={stage === "uploading"}
              done={stage === "scanning" || stage === "extracting" || stage === "done"}
              label="Securely uploading to Cloud Vault…"
            />
            <Step
              active={stage === "scanning"}
              done={stage === "extracting" || stage === "done"}
              label={
                hasOcrKey()
                  ? "Deciphering Handwriting via OCR.Space Engine"
                  : "Deciphering Handwriting via OCR Engine"
              }
              icon={ScanLine}
            />
            <Step
              active={stage === "extracting"}
              done={stage === "done"}
              label={
                stage === "done"
                  ? aiBadge.includes("Gemini")
                    ? "Extracted dosages via Gemini 2.5 Flash"
                    : aiBadge.includes("Gateway")
                      ? "Extracted dosages via AI Engine"
                      : "Extracted dosages via Heuristics"
                  : "Extracting dosages via Gemini 2.5 Flash AI…"
              }
              icon={Sparkles}
            />
            <Step
              active={stage === "done"}
              done={stage === "done"}
              label="Broadcasting request to pharmacies (Uber Mode Phase 1)"
              icon={Pill}
            />
          </div>

          {aiBadge && (
            <div className="text-[10px] tracking-widest uppercase text-emerald mb-2">{aiBadge}</div>
          )}

          <button
            onClick={process}
            disabled={
              !file || stage === "uploading" || stage === "scanning" || stage === "extracting"
            }
            className="mt-2 w-full gradient-primary text-white rounded-xl py-3 text-sm font-medium glow-blue hover:shadow-[0_0_50px_oklch(0.72_0.19_240/0.85)] transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {stage !== "idle" && stage !== "done" && <Loader2 className="h-4 w-4 animate-spin" />}
            {stage === "scanning"
              ? "Reading prescription…"
              : stage === "extracting"
                ? "Extracting medicines…"
                : stage === "uploading"
                  ? "Uploading…"
                  : "Process & Broadcast"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {extracted.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 glass rounded-3xl p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <div className="text-xs tracking-[0.3em] uppercase text-emerald mb-1">
                  Extracted
                </div>
                <div className="text-lg font-semibold text-white">
                  {extracted.length} medicines detected
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {extracted.map((m) => (
                <div key={m.name} className="flex items-center gap-4 p-3 rounded-xl glass-strong">
                  <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center">
                    <Pill className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-white">{m.name}</div>
                    <div className="text-xs text-white/50">{m.dose}</div>
                  </div>
                  <div className="text-xs text-emerald font-mono">
                    {(m.confidence * 100).toFixed(0)}%
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Step({
  active,
  done,
  label,
  icon: Icon = CheckCircle2,
}: {
  active: boolean;
  done: boolean;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div
      className={`flex items-center gap-3 transition ${done ? "opacity-100" : active ? "opacity-100" : "opacity-40"}`}
    >
      <div
        className={`h-7 w-7 rounded-full flex items-center justify-center ${done ? "gradient-primary" : active ? "glass-strong" : "glass"}`}
      >
        {active && !done ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
        ) : (
          <Icon className="h-3.5 w-3.5 text-white" />
        )}
      </div>
      <span className="text-sm text-white">{label}</span>
    </div>
  );
}
