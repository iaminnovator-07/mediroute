import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Pill, Loader2 } from "lucide-react";
import { getDocs, orderBy, query } from "firebase/firestore";
import { getPatientOrdersCol } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";

export const Route = createFileRoute("/_authenticated/orders")({
  component: Orders,
});

type OrderRow = {
  id: string;
  items: { name: string; price?: number; qty?: number }[];
  total?: number;
  totalPrice?: number;
  status: string;
  pharmacyName?: string;
  createdAt?: { toDate: () => Date };
};

function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const snap = await getDocs(
          query(getPatientOrdersCol(user.uid), orderBy("createdAt", "desc")),
        );
        setOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRow, "id">) })));
      } catch (e) {
        console.error("Failed to load patient orders:", e);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  return (
    <div className="p-6 md:p-10 max-w-5xl">
      <PageHeader eyebrow="History" title="Orders" subtitle="Your reservations and pickups." />

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-6 w-6 animate-spin text-electric" />
        </div>
      ) : orders.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center text-white/60">
          No orders yet. Reserve medicines from{" "}
          <a className="text-electric hover:underline" href="/nearby">
            Nearby
          </a>
          .
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o, i) => (
            <motion.div
              key={o.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass rounded-2xl p-5 flex flex-wrap items-center gap-4 justify-between"
            >
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl gradient-primary flex items-center justify-center">
                  <Pill className="h-4 w-4 text-white" />
                </div>
                <div>
                  <div className="text-sm text-white">
                    {o.items.map((i) => i.name).join(", ") || "Order"}
                  </div>
                  <div className="text-xs text-white/50 mt-0.5">
                    {o.pharmacyName ?? "—"} ·{" "}
                    {o.createdAt ? o.createdAt.toDate().toLocaleString() : ""}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-white">₹{Number(o.total ?? o.totalPrice ?? 0).toFixed(0)}</span>
                <span
                  className={`text-[10px] tracking-widest uppercase px-2 py-1 rounded-full ${
                    o.status === "reserved"
                      ? "bg-electric/15 text-electric"
                      : o.status === "ready"
                        ? "bg-emerald/15 text-emerald"
                        : "bg-white/10 text-white/60"
                  }`}
                >
                  {o.status}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
