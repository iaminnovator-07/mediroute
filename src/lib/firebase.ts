// Firebase initialization for MediRoute AI (SYGNIX).
// Fill in your Firebase project keys in `.env` (see `.env.example`).
//
// All keys MUST be prefixed with VITE_ so Vite exposes them to the browser.
// These are PUBLIC client keys (safe to ship). Restrict access via Firebase
// Security Rules + Auth domain settings, NOT by hiding the keys.

import { initializeApp, getApps, getApp, type FirebaseOptions } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Fallback config keeps Firebase SDK from throwing during demo mode where
// no .env keys are configured. Firebase API calls will still fail, but the
// app shell + demo auth keep working.
const firebaseConfig: FirebaseOptions = {
  apiKey: "AIzaSyBZJZeKhNnOrkZFPGkHKj5Vc4Ixk45VJhE",
  authDomain: "medirout.firebaseapp.com",
  projectId: "medirout",
  storageBucket: "medirout.firebasestorage.app",
  messagingSenderId: "314799796299",
  appId: "1:314799796299:web:cf46c2503accf25567ddce",
  measurementId: "G-5Z2WG0MH6Y",
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);
export const googleProvider = new GoogleAuthProvider();

import { collection, doc, CollectionReference, DocumentReference } from "firebase/firestore";

// Helper functions for Firestore collections and documents

// Patients
export const getPatientDoc = (uid: string) => doc(db, "patients", uid);
export const getPatientProfileDoc = (uid: string) => doc(db, `patients/${uid}`);
export const getPatientPrescriptionsCol = (uid: string) =>
  collection(db, `patients/${uid}/prescriptions`);
export const getPatientOrdersCol = (uid: string) => collection(db, `patients/${uid}/orders`);
export const getPatientActiveLocationDoc = (uid: string) =>
  doc(db, `patients/${uid}/active_location`);

// Pharmacies
export const getPharmacyDoc = (uid: string) => doc(db, "pharmacies", uid);
export const getPharmacyProfileDoc = (uid: string) => doc(db, `pharmacies/${uid}`);
export const getPharmacyInventoryCol = (uid: string) =>
  collection(db, `pharmacies/${uid}/inventory`);
export const getPharmacyIncomingRequestsCol = (uid: string) =>
  collection(db, `pharmacies/${uid}/incoming_requests`);
export const getPharmacyAcceptedRequestsCol = (uid: string) =>
  collection(db, `pharmacies/${uid}/accepted_requests`);
