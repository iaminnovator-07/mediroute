import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut as fbSignOut, type User } from "firebase/auth";
import { auth, getPatientProfileDoc, getPharmacyProfileDoc } from "@/lib/firebase";
import { getDoc } from "firebase/firestore";
import { seedDemoPharmacies } from "@/lib/demo-pharmacy-seed";

// ---------------------------------------------------------------------------
// Demo auth fallback
// ---------------------------------------------------------------------------
// Lets reviewers/judges log in instantly without Firebase keys.
// Credentials: demo@mediroute.ai  /  demo1234
// (also: pharmacy@mediroute.ai / pharmacy1234 for the pharmacy partner view)
// ---------------------------------------------------------------------------

export type DemoUser = {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  role: "patient" | "pharmacy";
  isDemo: true;
};

export const DEMO_ACCOUNTS: { email: string; password: string; user: DemoUser }[] = [
  {
    email: "demo@mediroute.ai",
    password: "demo1234",
    user: {
      uid: "demo-patient-001",
      email: "demo@mediroute.ai",
      displayName: "Aarav Sharma",
      photoURL: null,
      role: "patient",
      isDemo: true,
    },
  },
  {
    email: "pharmacy@mediroute.ai",
    password: "pharmacy1234",
    user: {
      uid: "demo-pharmacy-001",
      email: "pharmacy@mediroute.ai",
      displayName: "Apollo Pharmacy — Bandra",
      photoURL: null,
      role: "pharmacy",
      isDemo: true,
    },
  },
  {
    email: "pharmacy2@mediroute.ai",
    password: "pharmacy1234",
    user: {
      uid: "demo-pharmacy-002",
      email: "pharmacy2@mediroute.ai",
      displayName: "HealthCare Plus — Worli",
      photoURL: null,
      role: "pharmacy",
      isDemo: true,
    },
  },
  {
    email: "pharmacy3@mediroute.ai",
    password: "pharmacy1234",
    user: {
      uid: "demo-pharmacy-003",
      email: "pharmacy3@mediroute.ai",
      displayName: "MediCare Express — Fort",
      photoURL: null,
      role: "pharmacy",
      isDemo: true,
    },
  },
];

const DEMO_KEY = "mediroute.demoUser";

export function getDemoUser(): DemoUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    return raw ? (JSON.parse(raw) as DemoUser) : null;
  } catch {
    return null;
  }
}

export function setDemoUser(u: DemoUser) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(u));
  // Seed demo pharmacies when demo user logs in (async, non-blocking)
  setTimeout(() => {
    seedDemoPharmacies().catch((e) => {
      console.warn("⚠️ Could not seed demo pharmacies (Firebase may not be configured):", e);
    });
  }, 0);
  window.dispatchEvent(new Event("mediroute:auth"));
}

export function clearDemoUser() {
  localStorage.removeItem(DEMO_KEY);
  window.dispatchEvent(new Event("mediroute:auth"));
}

export type AnyUser = (User & { isDemo?: false; role?: "patient" | "pharmacy" }) | DemoUser;

export function useAuth() {
  const [user, setUser] = useState<AnyUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check demo first
    const demo = getDemoUser();
    if (demo) {
      setUser(demo);
      setLoading(false);
    }

    const unsub = onAuthStateChanged(auth, async (u) => {
      const d = getDemoUser();
      if (d) {
        setUser(d);
        setLoading(false);
      } else if (u) {
        // Resolve profile/role from Firestore dynamically
        try {
          const patientSnap = await getDoc(getPatientProfileDoc(u.uid));
          if (patientSnap.exists()) {
            const data = patientSnap.data();
            setUser({
              ...u,
              role: "patient",
              displayName: data.displayName || u.displayName || u.email?.split("@")[0] || "Patient",
              photoURL: u.photoURL,
              email: u.email!,
            } as AnyUser);
            setLoading(false);
            return;
          }

          const pharmacySnap = await getDoc(getPharmacyProfileDoc(u.uid));
          if (pharmacySnap.exists()) {
            const data = pharmacySnap.data();
            setUser({
              ...u,
              role: "pharmacy",
              displayName:
                data.displayName || u.displayName || u.email?.split("@")[0] || "Pharmacy Partner",
              photoURL: u.photoURL,
              email: u.email!,
            } as AnyUser);
            setLoading(false);
            return;
          }

          // Fallback if no Firestore profile documents exist yet
          setUser({
            ...u,
            role: "patient",
            displayName: u.displayName || u.email?.split("@")[0] || "Patient",
            photoURL: u.photoURL,
            email: u.email!,
          } as AnyUser);
        } catch (e) {
          console.error("Error loading user profile:", e);
          setUser(u as AnyUser);
        }
        setLoading(false);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    const onDemo = () => {
      const d = getDemoUser();
      setUser(d ?? (auth.currentUser as AnyUser | null));
      setLoading(false);
    };
    window.addEventListener("mediroute:auth", onDemo);
    return () => {
      unsub();
      window.removeEventListener("mediroute:auth", onDemo);
    };
  }, []);

  return { user, loading };
}

export async function signOut() {
  clearDemoUser();
  try {
    await fbSignOut(auth);
  } catch {
    // ignore — Firebase may not be configured
  }
  window.location.href = "/";
}
