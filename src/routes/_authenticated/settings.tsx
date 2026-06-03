import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { getPatientProfileDoc } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const snap = await getDoc(getPatientProfileDoc(user.uid));
        if (snap.exists()) {
          const d = snap.data() as { displayName?: string; phone?: string };
          setName(d.displayName ?? user.displayName ?? "");
          setPhone(d.phone ?? "");
        } else {
          setName(user.displayName ?? "");
        }
      } catch {
        setName(user.displayName ?? "");
      }
    })();
  }, [user]);

  async function save() {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(
        getPatientProfileDoc(user.uid),
        { displayName: name, phone, email: user.email, updatedAt: serverTimestamp() },
        { merge: true },
      );
      toast.success("Profile updated");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-2xl">
      <PageHeader eyebrow="Account" title="Settings" subtitle="Manage your profile information." />

      <div className="glass rounded-3xl p-6 space-y-4">
        <Field label="Email" value={user?.email ?? ""} readOnly />
        <Field label="Display name" value={name} onChange={setName} />
        <Field label="Phone" value={phone} onChange={setPhone} placeholder="+91 …" />
        <button
          onClick={save}
          disabled={saving}
          className="mt-2 gradient-primary text-white rounded-xl py-2.5 px-5 text-sm font-medium glow-blue hover:shadow-[0_0_50px_oklch(0.72_0.19_240/0.85)] transition disabled:opacity-60 inline-flex items-center gap-2"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save changes
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  readOnly,
  placeholder,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  readOnly?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs text-white/50 mb-1 block">{label}</label>
      <input
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        onChange={(e) => onChange?.(e.target.value)}
        className="w-full glass rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-electric/60 transition disabled:opacity-50"
      />
    </div>
  );
}
