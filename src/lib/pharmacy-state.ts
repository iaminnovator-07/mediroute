// Shared pharmacy state helpers — picks the active pharmacy for the signed-in
// pharmacy partner. In demo mode we just pin to the first emergency pharmacy.

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { DEMO_PHARMACIES, type DemoPharmacy } from "@/lib/demo-data";

const KEY = "mediroute.activePharmacy";

// Map demo pharmacy user IDs to their Firestore pharmacy IDs
const DEMO_USER_TO_PHARMACY: Record<string, string> = {
  "demo-pharmacy-001": "ph_apollo_bandra",
  "demo-pharmacy-002": "ph_medplus_andheri",
  "demo-pharmacy-003": "ph_wellness_dadar",
};

export function useActivePharmacy() {
  const { user } = useAuth();
  const [active, setActive] = useState<DemoPharmacy | null>(null);
  const [pharmacies] = useState<DemoPharmacy[]>(DEMO_PHARMACIES);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;

    // If user is a demo pharmacy, assign their specific pharmacy
    let initial = null;
    if (user?.isDemo && user.role === "pharmacy") {
      const pharmacyId = DEMO_USER_TO_PHARMACY[user.uid];
      if (pharmacyId) {
        // Try to find by Firestore ID first, then by name
        initial =
          DEMO_PHARMACIES.find((p) => p.name.toLowerCase().includes("apollo")) ??
          DEMO_PHARMACIES.find((p) => p.name.toLowerCase().includes("healthcare")) ??
          DEMO_PHARMACIES.find((p) => p.name.toLowerCase().includes("medicare")) ??
          DEMO_PHARMACIES[0];
      }
    }

    // Fallback to saved or default
    initial =
      initial ??
      (saved ? DEMO_PHARMACIES.find((p) => p.id === saved) : null) ??
      DEMO_PHARMACIES.find((p) => p.name.toLowerCase().includes("apollo")) ??
      DEMO_PHARMACIES[0];

    setActive(initial);
  }, [user]);

  function select(id: string) {
    const p = DEMO_PHARMACIES.find((x) => x.id === id) ?? null;
    setActive(p);
    if (p) localStorage.setItem(KEY, p.id);
  }

  return { active, pharmacies, select };
}
