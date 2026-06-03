import { db } from "./firebase";
import { DEMO_HOSPITALS } from "./demo-data";
import {
  doc,
  getDocs,
  collection,
  setDoc,
  getDoc,
  updateDoc,
  arrayUnion,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";

export type ExtractedMed = {
  name: string;
  dose: string;
  qty?: number;
  confidence: number;
};

export type RequestStatus = "searching" | "matched" | "reserved" | "cancelled" | "broadcasting";
export type ResponseStatus = "pending" | "accepted" | "rejected";

export type PharmacyResponse = {
  pharmacyId: string;
  pharmacyName: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
  rating: number | null;
  emergency: boolean;
  status: ResponseStatus;
  availability: number;
  availableItems: string[];
  missingItems: string[];
  totalPrice: number;
  etaMin: number;
  delivery: boolean;
  respondedAt: number;
};

export type PrescriptionAttachment = {
  name: string;
  mime: string;
  dataUrl: string | null;
};

// Updated LiveRequest type with optional hospitalName
export type LiveRequest = {
  id: string;
  userId: string;
  patientName: string;
  meds: ExtractedMed[];
  emergency: boolean;
  emergencyReason?: string;
  origin: { lat: number; lng: number };
  hospitalName?: string;
  status: RequestStatus;
  createdAt: number;
  nearbyPharmacies?: string[];
  acceptedResponses?: PharmacyResponse[];
  responses: PharmacyResponse[]; // Added for backwards compatibility in UI
  selectedPharmacyId?: string;
  prescription?: PrescriptionAttachment;
  ocrSource?: string;
  aiSource?: string;
  distance?: number;
};

const CRITICAL = [
  "insulin",
  "inhaler",
  "asthalin",
  "salbutamol",
  "atenolol",
  "amlodipine",
  "telmisartan",
  "epilex",
  "valparin",
  "levipil",
  "phenytoin",
  "nitroglycerin",
  "warfarin",
];

export function detectEmergency(meds: ExtractedMed[]): { emergency: boolean; reason?: string } {
  for (const m of meds) {
    const n = m.name.toLowerCase();
    for (const c of CRITICAL) {
      if (n.includes(c)) return { emergency: true, reason: `Critical: ${m.name}` };
    }
  }
  return { emergency: false };
}

function distKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dx = (a.lat - b.lat) * 111;
  const dy = (a.lng - b.lng) * 111 * Math.cos((a.lat * Math.PI) / 180);
  return Math.sqrt(dx * dx + dy * dy);
}

// ---------------------------------------------------------------------------
// Public API - Firestore Driven
// ---------------------------------------------------------------------------

export async function broadcastRequest(input: {
  userId: string;
  patientName: string;
  meds: ExtractedMed[];
  origin?: { lat: number; lng: number };
  hospitalName?: string;
  hospitalId?: string;
  connectedPharmacyIds?: string[];
  prescription?: PrescriptionAttachment;
  ocrSource?: string;
  aiSource?: string;
}): Promise<LiveRequest> {
  const { emergency, reason } = detectEmergency(input.meds);
  const reqId = `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const origin = input.origin ?? { lat: 19.06, lng: 72.83 };

  const req: LiveRequest = {
    id: reqId,
    userId: input.userId,
    patientName: input.patientName,
    meds: input.meds,
    emergency,
    emergencyReason: reason,
    origin,
    hospitalName: input.hospitalName,
    status: "searching",
    createdAt: Date.now(),
    responses: [],
    acceptedResponses: [],
    nearbyPharmacies: [],
    prescription: input.prescription,
    ocrSource: input.ocrSource,
    aiSource: input.aiSource,
  };

  const hospital = input.connectedPharmacyIds?.length
    ? { connectedPharmacyIds: input.connectedPharmacyIds }
    : input.hospitalId || input.hospitalName
      ? DEMO_HOSPITALS.find(
          (h) => h.id === input.hospitalId || h.name === input.hospitalName,
        )
      : null;

  const broadcastPharmacyIds = hospital?.connectedPharmacyIds ?? [];

  // 1. Fetch nearby pharmacies
  const pharmaciesSnap = await getDocs(collection(db, "pharmacies"));
  const nearbyPharmacies: string[] = [];

  const broadcastPromises = pharmaciesSnap.docs.map(async (pharmDoc) => {
    const pData = pharmDoc.data();
    const pLoc = pData.active_location || { lat: 19.06, lng: 72.83 };
    const distance = distKm(origin, pLoc);

    const shouldBroadcast = broadcastPharmacyIds.length > 0
      ? broadcastPharmacyIds.includes(pharmDoc.id)
      : distance <= 10;

    if (!shouldBroadcast) return;

    nearbyPharmacies.push(pharmDoc.id);

    // Calculate missing/available items against inventory
    const invSnap = await getDocs(collection(db, `pharmacies/${pharmDoc.id}/inventory`));
    const inventory = invSnap.docs.map((d) => d.data());

    const availableItems: string[] = [];
    const missingItems: string[] = [];
    let estimatedTotal = 0;

    input.meds.forEach((m) => {
      const invItem = inventory.find(
        (i) => i.name.toLowerCase().includes(m.name.toLowerCase()) && i.available !== false,
      );
      if (invItem) {
        availableItems.push(m.name);
        estimatedTotal += Number(invItem.price || 0) * (m.qty || 1);
      } else {
        missingItems.push(m.name);
      }
    });

    const availability = input.meds.length === 0 ? 0 : availableItems.length / input.meds.length;

    // Copy request to pharmacy incoming
    await setDoc(doc(db, `pharmacies/${pharmDoc.id}/incoming_requests/${reqId}`), {
      patientId: input.userId,
      patientName: input.patientName,
      medicines: input.meds,
      urgency: emergency ? "high" : "medium",
      distance: distance, // numeric distance for calculations
      status: "pending",
      availability,
      availableItems,
      missingItems,
      estimatedTotal,
      prescription: input.prescription || null,
      createdAt: serverTimestamp(),
    });
  });

  await Promise.all(broadcastPromises);
  req.nearbyPharmacies = nearbyPharmacies;

  // 2. Save patient request
  await setDoc(doc(db, `patients/${input.userId}/medicine_requests/${reqId}`), {
    ...req,
    createdAt: serverTimestamp(),
  });

  return req;
}

export async function pharmacyAccept(
  reqId: string,
  pharmacyId: string,
  patch: { totalPrice?: number; etaMin?: number; delivery?: boolean },
) {
  // Update pharmacy incoming request
  await updateDoc(doc(db, `pharmacies/${pharmacyId}/incoming_requests/${reqId}`), {
    status: "accepted",
    ...patch,
  });

  // Get pharmacy profile
  const pSnap = await getDoc(doc(db, `pharmacies/${pharmacyId}`));
  const pData = pSnap.data();

  // Create response
  const response: PharmacyResponse = {
    pharmacyId,
    pharmacyName: pData?.profile?.pharmacyName || "Pharmacy",
    address: pData?.profile?.address || "",
    lat: pData?.active_location?.lat || 0,
    lng: pData?.active_location?.lng || 0,
    distanceKm: 0, // Should calculate
    rating: pData?.profile?.rating || null,
    emergency: pData?.settings?.emergencyMode || false,
    status: "accepted",
    availability: 1, // simplified
    availableItems: [],
    missingItems: [],
    totalPrice: patch.totalPrice || 0,
    etaMin: patch.etaMin || 10,
    delivery: patch.delivery || false,
    respondedAt: Date.now(),
  };

  // Find the request patient ID
  const pReqSnap = await getDoc(doc(db, `pharmacies/${pharmacyId}/incoming_requests/${reqId}`));
  const patientId = pReqSnap.data()?.patientId;

  if (patientId) {
    const patientRequestRef = doc(db, `patients/${patientId}/medicine_requests/${reqId}`);
    const patientRequestSnap = await getDoc(patientRequestRef);
    const patientRequestData = patientRequestSnap.data() as
      | { patientName?: string; meds?: ExtractedMed[]; createdAt?: unknown }
      | undefined;

    const items = (patientRequestData?.meds || []).map((m) => ({
      name: m.name,
      price: 0,
      qty: m.qty ?? 1,
    }));

    await setDoc(
      doc(db, `patients/${patientId}/orders/${reqId}`),
      {
        userId: patientId,
        patientName: patientRequestData?.patientName ?? "",
        pharmacyId,
        pharmacyName: response.pharmacyName,
        items,
        total: response.totalPrice,
        eta: `${response.etaMin} mins`,
        status: "ready",
        createdAt: patientRequestData?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    await updateDoc(patientRequestRef, {
      status: "matched",
      acceptedResponses: arrayUnion(response),
    });
  }
}

export async function pharmacyReject(reqId: string, pharmacyId: string) {
  await updateDoc(doc(db, `pharmacies/${pharmacyId}/incoming_requests/${reqId}`), {
    status: "rejected",
  });
}

export async function reserveResponse(
  reqId: string,
  patientId: string,
  pharmacyId: string,
  totalPrice: number,
  etaMin: number,
) {
  const reqRef = doc(db, `patients/${patientId}/medicine_requests/${reqId}`);
  const reqSnap = await getDoc(reqRef);
  const meds = (reqSnap.data()?.meds || []) as ExtractedMed[];

  await updateDoc(reqRef, {
    status: "reserved",
    selectedPharmacy: pharmacyId,
  });

  // Create Order
  await setDoc(doc(db, `patients/${patientId}/orders/${reqId}`), {
    pharmacyId,
    items: meds.map((m) => ({ name: m.name, price: 0, qty: m.qty ?? 1 })),
    total: totalPrice,
    totalPrice,
    eta: `${etaMin} mins`,
    status: "reserved",
    createdAt: serverTimestamp(),
  });

  await setDoc(doc(db, `pharmacies/${pharmacyId}/accepted_requests/${reqId}`), {
    patientId,
    totalPrice,
    eta: `${etaMin} mins`,
    acceptedAt: serverTimestamp(),
  });
}

export async function cancelRequest(reqId: string, patientId: string) {
  await updateDoc(doc(db, `patients/${patientId}/medicine_requests/${reqId}`), {
    status: "cancelled",
  });
}

// Mock functions for backwards compatibility where they were called synchronously
export function listRequests(): LiveRequest[] {
  return [];
}
export function getRequest(id: string): LiveRequest | undefined {
  return undefined;
}
export function subscribe(cb: () => void): () => void {
  return () => {};
}
export function seedDemoRequestsIfEmpty() {}
