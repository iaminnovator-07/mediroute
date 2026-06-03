import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Star, Clock, Phone, Pill, Loader2 } from "lucide-react";
import {
  addDoc,
  collectionGroup,
  doc,
  setDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import {
  db,
  getPatientOrdersCol,
  getPharmacyIncomingRequestsCol,
  getPharmacyInventoryCol,
} from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { LiveMap } from "@/components/LiveMap";
import { toast } from "sonner";
import {
  DEMO_PHARMACIES,
  DEMO_INVENTORY,
  type DemoPharmacy,
  type DemoInventoryItem,
} from "@/lib/demo-data";

export const Route = createFileRoute("/_authenticated/nearby")({
  component: NearbyPage,
});

export function NearbyPage() {
  const { user } = useAuth();
  const [pharmacies, setPharmacies] = useState<DemoPharmacy[]>([]);
  const [active, setActive] = useState<DemoPharmacy | null>(null);
  const [inv, setInv] = useState<DemoInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        // Query pharmacy profiles from collection group query
        const q = query(collectionGroup(db, "profile"), where("role", "==", "pharmacy"));
        const snap = await getDocs(q);
        const list = snap.docs.map((d) => {
          const data = d.data();
          const pharmacyUid = d.ref.parent.parent?.id || d.id;
          return { id: pharmacyUid, ...data } as DemoPharmacy;
        });
        const data = list.length ? list : DEMO_PHARMACIES;
        setPharmacies(data);
        setActive(data[0] ?? null);
      } catch (e) {
        console.error("Failed to load pharmacies from Firestore:", e);
        setPharmacies(DEMO_PHARMACIES);
        setActive(DEMO_PHARMACIES[0]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!active) return;
    (async () => {
      try {
        const snap = await getDocs(getPharmacyInventoryCol(active.id));
        const list = snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            const medicineField = data.medicine as Record<string, unknown> | undefined;
            const medicine =
              (medicineField as DemoInventoryItem["medicine"]) ??
              (data.medicine_name
                ? {
                    name: String(data.medicine_name),
                    mrp: Number(data.mrp ?? 0),
                    strength: String(data.strength ?? ""),
                  }
                : undefined);

            if (!medicine?.name) return null;

            return {
              id: d.id,
              pharmacy_id: String(data.pharmacy_id ?? active.id),
              medicine_id: String(data.medicine_id ?? medicineField?.id ?? d.id),
              price: Number(data.price ?? 0),
              stock: Number(data.stock ?? 0),
              medicine,
            } as DemoInventoryItem;
          })
          .filter((item): item is DemoInventoryItem => item !== null);

        setInv(
          list.length
            ? list.slice(0, 8)
            : DEMO_INVENTORY.filter((i) => i.pharmacy_id === active.id).slice(0, 8),
        );
      } catch (e) {
        console.error("Failed to load pharmacy inventory:", e);
        setInv(DEMO_INVENTORY.filter((i) => i.pharmacy_id === active.id).slice(0, 8));
      }
    })();
  }, [active]);

  async function reserve(item: DemoInventoryItem) {
    if (!user || !active) return;
    try {
      // 1. Write order to Patient's subcollection
      const patientOrderRef = await addDoc(getPatientOrdersCol(user.uid), {
        userId: user.uid,
        patientName: user.displayName || user.email?.split("@")[0] || "Patient",
        pharmacyId: active.id,
        pharmacyName: active.name,
        items: [{ name: item.medicine.name, price: item.price, qty: 1 }],
        total: item.price,
        status: "reserved",
        createdAt: serverTimestamp(),
      });

      // 2. Write order to Pharmacy's incoming requests subcollection
      await setDoc(doc(getPharmacyIncomingRequestsCol(active.id), patientOrderRef.id), {
        orderId: patientOrderRef.id,
        userId: user.uid,
        patientName: user.displayName || user.email?.split("@")[0] || "Patient",
        items: [{ name: item.medicine.name, price: item.price, qty: 1 }],
        total: item.price,
        status: "reserved",
        createdAt: serverTimestamp(),
      });

      toast.success(`Reserved ${item.medicine.name} at ${active.name}`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  const dist = (p: DemoPharmacy) => {
    const ref = { lat: 19.06, lng: 72.83 };
    const dx = (p.lat - ref.lat) * 111;
    const dy = (p.lng - ref.lng) * 111 * Math.cos((ref.lat * Math.PI) / 180);
    return Math.sqrt(dx * dx + dy * dy).toFixed(1);
  };

  return (
    <div className="p-6 md:p-10">
      <PageHeader
        eyebrow="Discovery"
        title="Nearby Medicines"
        subtitle="Real-time stock and prices from partner pharmacies in Mumbai."
      />

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-6 w-6 animate-spin text-electric" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-2 space-y-3 max-h-[78vh] overflow-y-auto pr-1">
            {pharmacies.map((p) => (
              <motion.button
                key={p.id}
                onClick={() => setActive(p)}
                whileHover={{ y: -2 }}
                className={`w-full text-left glass rounded-2xl p-4 transition ${
                  active?.id === p.id ? "border-electric/50 glow-blue" : "hover:border-white/20"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-white">{p.name}</div>
                    <div className="text-xs text-white/50 mt-0.5">{p.address}</div>
                  </div>
                      {p.emergency && (
                        <span className="text-[10px] tracking-widest uppercase text-emergency px-2 py-1 rounded-full bg-emergency/10">
                          24/7
                        </span>
                      )}
                </div>
                    <div className="mt-3 flex items-center gap-4 text-xs text-white/60">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {dist(p)} km
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-emerald" /> {p.rating}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {p.hours}
                  </span>
                      <span className="flex items-center gap-1">
                        <Pill className="h-3 w-3 text-emerald" />
                        {DEMO_INVENTORY.filter((i) => i.pharmacy_id === p.id).length} SKUs
                      </span>
                      <span className="flex items-center gap-1">
                        ₹{DEMO_INVENTORY
                          .filter((i) => i.pharmacy_id === p.id)
                          .reduce((s, i) => s + i.stock * i.price, 0)
                          .toLocaleString()}
                    
                      </span>
                </div>
              </motion.button>
            ))}
          </div>

          <div className="lg:col-span-3 space-y-4">
            <LiveMap
              origin={{ lat: 19.06, lng: 72.83 }}
              pharmacies={pharmacies}
              selectedId={active?.id ?? null}
              onSelect={(id) => {
                const selected = pharmacies.find((p) => p.id === id);
                if (selected) setActive(selected);
              }}
              height={340}
            />

            {active && (
              <div className="glass rounded-3xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <div className="text-lg font-semibold text-white">{active.name}</div>
                    <div className="text-xs text-white/50 flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {active.address}
                      </span>
                      {active.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {active.phone}
                        </span>
                      )}
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${active.lat},${active.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm gradient-primary text-white px-4 py-2 rounded-full glow-blue"
                  >
                    Navigate
                  </a>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {inv.length ? (
                    inv.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center gap-3 p-3 rounded-xl glass-strong"
                      >
                        <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center">
                          <Pill className="h-4 w-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-white truncate">{it.medicine.name}</div>
                          <div className="text-xs text-white/50">
                            ₹{Number(it.price).toFixed(0)}
                            {it.price < it.medicine.mrp && (
                              <span className="ml-2 line-through text-white/30">
                                ₹{Number(it.medicine.mrp).toFixed(0)}
                              </span>
                            )}
                            <span className="ml-2 text-emerald">· {it.stock} in stock</span>
                          </div>
                        </div>
                        <button
                          onClick={() => reserve(it)}
                          className="text-xs px-3 py-1.5 rounded-full glass hover:bg-white/10 text-white"
                        >
                          Reserve
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="glass-strong rounded-3xl p-6 text-sm text-white/50">
                      No medicines are available for this pharmacy right now.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
