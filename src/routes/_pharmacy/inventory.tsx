import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pill,
  Plus,
  Search,
  MoreVertical,
  Trash2,
  Edit3,
  Download,
  Upload,
  Loader2,
  Package,
  AlertCircle,
} from "lucide-react";
import {
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import { DEMO_INVENTORY } from "@/lib/demo-data";
import { db, getPharmacyInventoryCol } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { toast } from "sonner";

export const Route = createFileRoute("/_pharmacy/inventory")({
  component: InventoryManager,
});

interface InventoryItem {
  id: string;
  medicineName: string;
  dosage: string;
  stock: number;
  price: number;
  category: string;
  expiry: string;
  available: boolean;
}

function InventoryManager() {
  const { user } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  // Form state
  const [form, setForm] = useState({ name: "", dose: "", stock: 0, price: 0, cat: "General" });
  const [saveToDemo, setSaveToDemo] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(getPharmacyInventoryCol(user.uid), orderBy("medicineName", "asc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as InventoryItem));
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, [user]);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    try {
      if (saveToDemo) {
        // Add to in-memory demo inventory so demo UI reflects the new item immediately
        const newDemo = {
          id: `${user.uid}_custom_${Date.now()}`,
          pharmacy_id: user.uid,
          medicine_id: `med_custom_${Date.now()}`,
          price: Number(form.price),
          stock: Number(form.stock),
          medicine: { name: form.name, mrp: Number(form.price), strength: form.dose },
        } as any;
        DEMO_INVENTORY.push(newDemo);
        setItems((s) => [
          ...s,
          {
            id: newDemo.id,
            medicineName: newDemo.medicine.name,
            dosage: newDemo.medicine.strength,
            stock: newDemo.stock,
            price: newDemo.price,
            category: "Demo",
            expiry: "",
            available: newDemo.stock > 0,
          },
        ]);
        setIsAdding(false);
        setForm({ name: "", dose: "", stock: 0, price: 0, cat: "General" });
        setSaveToDemo(false);
        toast.success("Added to demo inventory (local)");
      } else {
        await addDoc(getPharmacyInventoryCol(user.uid), {
          medicineName: form.name,
          dosage: form.dose,
          stock: Number(form.stock),
          price: Number(form.price),
          category: form.cat,
          available: Number(form.stock) > 0,
          updatedAt: serverTimestamp(),
        });
        setIsAdding(false);
        setForm({ name: "", dose: "", stock: 0, price: 0, cat: "General" });
        toast.success("Medicine added to stock");
      }
    } catch (err) {
      toast.error("Failed to update inventory");
    }
  }

  async function deleteItem(id: string) {
    if (!user) return;
    await deleteDoc(doc(db, "pharmacies", user.uid, "inventory", id));
    toast.info("Item removed");
  }

  const filtered = items.filter((it) =>
    it.medicineName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-6 md:p-10">
      <PageHeader
        eyebrow="Console"
        title="Inventory System"
        subtitle="Manage your real-time stock levels for the MediRoute network."
      >
        <div className="flex gap-2">
          <button
            onClick={() => toast.info("Bulk CSV import coming soon")}
            className="glass px-4 py-2 rounded-xl text-xs text-white/70 flex items-center gap-2 hover:bg-white/5 transition"
          >
            <Upload className="h-3.5 w-3.5" /> Bulk Upload
          </button>
          <button
            onClick={async () => {
              if (!user) return toast.error("Not signed in");
              try {
                const myDemo = DEMO_INVENTORY.filter((i) => i.pharmacy_id === user.uid);
                if (myDemo.length === 0) return toast.info("No demo inventory for this pharmacy");
                await Promise.all(
                  myDemo.map((item) =>
                    setDoc(doc(getPharmacyInventoryCol(user.uid), item.id), {
                      medicine: item.medicine,
                      medicine_id: item.medicine_id,
                      medicineName: item.medicine.name,
                      dosage: item.medicine.strength,
                      price: item.price,
                      stock: item.stock,
                      category: "Demo",
                      available: item.stock > 0,
                      updatedAt: serverTimestamp(),
                    }),
                  ),
                );
                toast.success("Seeded demo inventory for this pharmacy");
              } catch (err) {
                console.error(err);
                toast.error("Failed to seed demo inventory");
              }
            }}
            className="glass px-4 py-2 rounded-xl text-xs text-white/70 flex items-center gap-2 hover:bg-white/5 transition"
          >
            <Download className="h-3.5 w-3.5" /> Seed Demo Inventory
          </button>
          <button
            onClick={() => setIsAdding(true)}
            className="gradient-primary px-4 py-2 rounded-xl text-xs text-white font-bold flex items-center gap-2 glow-blue transition"
          >
            <Plus className="h-3.5 w-3.5" /> Add Medicine
          </button>
        </div>
      </PageHeader>

      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search stock..."
          className="w-full glass rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-electric/40"
        />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-electric" />
          <span className="text-xs text-white/40 font-mono tracking-widest uppercase">
            Syncing Firestore...
          </span>
        </div>
      ) : items.length === 0 ? (
        <div className="glass-strong rounded-3xl p-12 text-center">
          <Package className="h-10 w-10 text-white/20 mx-auto mb-4" />
          <div className="text-white font-semibold">No stock found</div>
          <p className="text-xs text-white/40 mt-1">
            Start by adding your first medicine manually or via bulk upload.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <AnimatePresence>
            {filtered.map((it) => (
              <motion.div
                layout
                key={it.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass rounded-2xl p-4 border border-white/5 hover:border-white/10 transition-colors group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center">
                      <Pill className="h-5 w-5 text-electric" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{it.medicineName}</div>
                      <div className="text-[10px] text-white/40">
                        {it.dosage} · {it.category}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteItem(it.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 hover:text-emergency transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
                  <div>
                    <div className="text-xs text-white/30 uppercase tracking-tighter">Stock</div>
                    <div
                      className={`text-sm font-mono ${it.stock < 10 ? "text-emergency" : "text-emerald"}`}
                    >
                      {it.stock} units
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-white/30 uppercase tracking-tighter">Price</div>
                    <div className="text-sm font-bold text-white">₹{it.price}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass-strong rounded-3xl p-8 w-full max-w-md border border-white/10 shadow-glow-blue"
            >
              <h3 className="text-xl font-bold text-white mb-6">Add to Inventory</h3>
              <form onSubmit={addItem} className="space-y-4">
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Medicine Name"
                  required
                  className="w-full glass rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-electric"
                />
                <input
                  value={form.dose}
                  onChange={(e) => setForm({ ...form, dose: e.target.value })}
                  placeholder="Dosage (e.g. 500mg)"
                  required
                  className="w-full glass rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-electric"
                />
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    placeholder="Stock"
                    required
                    className="w-full glass rounded-xl px-4 py-3 text-sm text-white focus:outline-none"
                  />
                  <input
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    placeholder="Price ₹"
                    required
                    className="w-full glass rounded-xl px-4 py-3 text-sm text-white focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={saveToDemo}
                    onChange={(e) => setSaveToDemo(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-white/70">Save to demo inventory (local only)</span>
                </label>
                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsAdding(false)}
                    className="flex-1 glass py-3 rounded-xl text-sm text-white/60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 gradient-primary py-3 rounded-xl text-sm text-white font-bold shadow-glow-blue"
                  >
                    Save Stock
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
