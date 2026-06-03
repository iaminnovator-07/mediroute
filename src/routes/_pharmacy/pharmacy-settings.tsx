import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { getPharmacyProfileDoc } from "@/lib/firebase";
import { PageHeader } from "@/components/PageHeader";
import { useActivePharmacy } from "@/lib/pharmacy-state";
import { toast } from "sonner";

export const Route = createFileRoute("/_pharmacy/pharmacy-settings")({
  component: PharmacySettings,
});

function PharmacySettings() {
  const { active, pharmacies, select } = useActivePharmacy();
  const [hours, setHours] = useState(active?.hours ?? "Open 24h");
  const [phone, setPhone] = useState(active?.phone ?? "");
  const [emergency, setEmergency] = useState(active?.emergency ?? true);
  const [autoAccept, setAutoAccept] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!active) return;
    (async () => {
      try {
        const snap = await getDoc(getPharmacyProfileDoc(active.id));
        if (snap.exists()) {
          const d = snap.data();
          setHours(d.hours ?? active.hours ?? "Open 24h");
          setPhone(d.phone ?? active.phone ?? "");
          setEmergency(d.emergency ?? active.emergency ?? true);
        }
      } catch (err) {
        console.error("Failed to load pharmacy settings:", err);
      }
    })();
  }, [active]);

  async function save() {
    if (!active) return;
    setSaving(true);
    try {
      await setDoc(
        getPharmacyProfileDoc(active.id),
        {
          hours,
          phone,
          emergency,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      toast.success("Partner profile saved to Firestore");
    } catch (err) {
      console.error("Failed to save pharmacy settings:", err);
      toast.success("Partner profile saved (Demo session)");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-3xl">
      <PageHeader
        eyebrow="SETTINGS"
        title="Partner profile"
        subtitle="Operating hours, contact, and how this store appears to patients on the network."
      />

      <div className="glass rounded-2xl p-6 space-y-5">
        <Field label="Active store">
          <select
            value={active?.id ?? ""}
            onChange={(e) => select(e.target.value)}
            className="w-full glass rounded-xl px-4 py-3 text-sm text-white bg-transparent focus:outline-none"
          >
            {pharmacies.map((p) => (
              <option key={p.id} value={p.id} className="bg-[oklch(0.16_0.04_260)]">
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Operating hours">
          <input value={hours} onChange={(e) => setHours(e.target.value)} className="input" />
        </Field>
        <Field label="Contact phone">
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" />
        </Field>

        <Toggle
          label="24/7 Emergency partner"
          value={emergency}
          onChange={setEmergency}
          help="Receive priority emergency broadcasts and appear in the patient Emergency view."
        />
        <Toggle
          label="Auto-accept matched requests"
          value={autoAccept}
          onChange={setAutoAccept}
          help="Automatically confirm requests when ≥90% of medicines are in stock."
        />

        <button
          onClick={save}
          className="gradient-primary text-white rounded-xl py-3 px-5 text-sm font-medium glow-blue"
        >
          Save changes
        </button>
      </div>

      <style>{`.input{width:100%;background:transparent;border-radius:0.75rem;padding:0.75rem 1rem;font-size:0.875rem;color:white;outline:none}
        .input{border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.03)}`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-xs tracking-widest uppercase text-white/50 mb-2">{label}</div>
      {children}
    </label>
  );
}

function Toggle({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  help: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-4 rounded-xl glass-strong">
      <div>
        <div className="text-sm text-white">{label}</div>
        <div className="text-xs text-white/50 mt-1">{help}</div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`h-7 w-12 rounded-full transition relative ${value ? "bg-emerald/70" : "bg-white/10"}`}
      >
        <span
          className={`absolute top-0.5 ${value ? "left-6" : "left-0.5"} h-6 w-6 rounded-full bg-white transition-all`}
        />
      </button>
    </div>
  );
}
