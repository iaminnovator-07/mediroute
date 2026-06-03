/**
 * Demo Pharmacy Seed Data
 *
 * This file contains demo pharmacy data for testing the MediRoute platform.
 * These pharmacies are pre-configured to receive prescription alerts
 * from demo patient accounts.
 *
 * IDs match demo-data.ts for consistency across demo mode.
 */

import { db } from "./firebase";
import { setDoc, doc, collection, getDocs } from "firebase/firestore";

export interface DemoPharmacy {
  id: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  phone: string;
  hours: string;
  rating: number;
  emergency: boolean;
  ownerId: string;
  inventory: Array<{
    name: string;
    quantity: number;
    price: number;
    available: boolean;
  }>;
}

// Demo pharmacy locations — IDs match demo-data.ts
export const DEMO_PHARMACIES: DemoPharmacy[] = [
  {
    id: "ph_apollo_bandra",
    name: "Apollo Pharmacy — Bandra West",
    address: "Linking Rd, Bandra West, Mumbai",
    city: "Mumbai",
    lat: 19.0606,
    lng: 72.8362,
    phone: "+912226400000",
    hours: "Open 24h",
    rating: 4.7,
    emergency: true,
    ownerId: "demo-pharmacy-001",
    inventory: [
      { name: "Ibuprofen", quantity: 150, price: 25, available: true },
      { name: "Paracetamol", quantity: 200, price: 15, available: true },
      { name: "Amoxicillin", quantity: 80, price: 120, available: true },
      { name: "Aspirin", quantity: 120, price: 20, available: true },
      { name: "Metformin", quantity: 90, price: 35, available: true },
      { name: "Lisinopril", quantity: 70, price: 50, available: true },
      { name: "Omeprazole", quantity: 100, price: 40, available: true },
      { name: "Cetirizine", quantity: 110, price: 30, available: true },
    ],
  },
  {
    id: "ph_medplus_andheri",
    name: "MedPlus — Andheri East",
    address: "Sakinaka Junction, Andheri East",
    city: "Mumbai",
    lat: 19.1106,
    lng: 72.8881,
    phone: "+912228470000",
    hours: "8AM – 11PM",
    rating: 4.5,
    emergency: false,
    ownerId: "demo-pharmacy-002",
    inventory: [
      { name: "Ibuprofen", quantity: 100, price: 25, available: true },
      { name: "Paracetamol", quantity: 180, price: 15, available: true },
      { name: "Salbutamol", quantity: 45, price: 85, available: true },
      { name: "Insulin", quantity: 20, price: 450, available: true },
      { name: "Atenolol", quantity: 60, price: 55, available: true },
      { name: "Amlodipine", quantity: 75, price: 45, available: true },
    ],
  },
  {
    id: "ph_wellness_dadar",
    name: "Wellness Forever — Dadar",
    address: "N C Kelkar Rd, Dadar West",
    city: "Mumbai",
    lat: 19.0186,
    lng: 72.8423,
    phone: "+912224310000",
    hours: "Open 24h",
    rating: 4.6,
    emergency: true,
    ownerId: "demo-pharmacy-003",
    inventory: [
      { name: "Ibuprofen", quantity: 130, price: 25, available: true },
      { name: "Paracetamol", quantity: 170, price: 15, available: true },
      { name: "Amoxicillin", quantity: 90, price: 120, available: true },
      { name: "Doxycycline", quantity: 50, price: 140, available: true },
      { name: "Levipil", quantity: 35, price: 200, available: true },
    ],
  },
  {
    id: "ph_noble_powai",
    name: "Noble Chemists — Powai",
    address: "Hiranandani Gardens, Powai",
    city: "Mumbai",
    lat: 19.1196,
    lng: 72.9083,
    phone: "+912225700000",
    hours: "9AM – 11PM",
    rating: 4.4,
    emergency: false,
    ownerId: "demo-pharmacy-004",
    inventory: [
      { name: "Ibuprofen", quantity: 120, price: 25, available: true },
      { name: "Cetirizine", quantity: 95, price: 30, available: true },
      { name: "Ciprofloxacin", quantity: 40, price: 150, available: true },
    ],
  },
  {
    id: "ph_lifecare_worli",
    name: "LifeCare Pharmacy — Worli",
    address: "Annie Besant Rd, Worli",
    city: "Mumbai",
    lat: 19.0098,
    lng: 72.817,
    phone: "+912224930000",
    hours: "Open 24h",
    rating: 4.8,
    emergency: true,
    ownerId: "demo-pharmacy-005",
    inventory: [
      { name: "Ibuprofen", quantity: 140, price: 25, available: true },
      { name: "Paracetamol", quantity: 190, price: 15, available: true },
      { name: "Diclofenac", quantity: 60, price: 35, available: true },
      { name: "Salbutamol", quantity: 35, price: 85, available: true },
    ],
  },
  {
    id: "ph_starhealth_juhu",
    name: "Star Health — Juhu",
    address: "Juhu Tara Rd, Juhu",
    city: "Mumbai",
    lat: 19.0992,
    lng: 72.8264,
    phone: "+912226115000",
    hours: "7AM – 12AM",
    rating: 4.3,
    emergency: false,
    ownerId: "demo-pharmacy-006",
    inventory: [
      { name: "Paracetamol", quantity: 200, price: 15, available: true },
      { name: "Aspirin", quantity: 150, price: 20, available: true },
      { name: "Serratiopeptidase", quantity: 80, price: 80, available: true },
    ],
  },
];

/**
 * Initialize demo pharmacy data in Firebase Firestore
 * Call this once during app initialization or during demo setup
 */
export async function seedDemoPharmacies() {
  try {
    // Check if demo pharmacies already exist
    const existing = await getDocs(collection(db, "pharmacies"));
    const existingIds = existing.docs.map((d) => d.id);

    // Only seed if pharmacies collection is empty or demo pharmacies don't exist
    const demoPharmaciesExist = DEMO_PHARMACIES.some((p) => existingIds.includes(p.id));

    if (demoPharmaciesExist) {
      console.log("✓ Demo pharmacies already seeded");
      return;
    }

    // Create each demo pharmacy
    for (const pharmacy of DEMO_PHARMACIES) {
      // Create pharmacy document
      await setDoc(doc(db, "pharmacies", pharmacy.id), {
        name: pharmacy.name,
        address: pharmacy.address,
        city: pharmacy.city,
        active_location: {
          lat: pharmacy.lat,
          lng: pharmacy.lng,
        },
        phone: pharmacy.phone,
        hours: pharmacy.hours,
        rating: pharmacy.rating,
        emergency: pharmacy.emergency,
        owner_id: pharmacy.ownerId,
        created_at: new Date(),
        profile: {
          pharmacyName: pharmacy.name,
          address: pharmacy.address,
          rating: pharmacy.rating,
        },
        settings: {
          emergencyMode: pharmacy.emergency,
        },
      });

      // Create inventory subcollection items
      for (const item of pharmacy.inventory) {
        const inventoryId = `inv_${item.name.toLowerCase().replace(/\s+/g, "_")}`;
        await setDoc(doc(db, "pharmacies", pharmacy.id, "inventory", inventoryId), {
          name: item.name,
          available: item.available,
          quantity: item.quantity,
          price: item.price,
          updated_at: new Date(),
        });
      }

      console.log(`✓ Seeded pharmacy: ${pharmacy.name}`);
    }

    console.log("✓ All demo pharmacies seeded successfully");
  } catch (error) {
    console.error("Error seeding demo pharmacies:", error);
    throw error;
  }
}

/**
 * Get all demo pharmacy IDs (useful for filtering)
 */
export function getDemoPharmacyIds(): string[] {
  return DEMO_PHARMACIES.map((p) => p.id);
}

/**
 * Check if a pharmacy is a demo pharmacy
 */
export function isDemoPharmacy(pharmacyId: string): boolean {
  return getDemoPharmacyIds().includes(pharmacyId);
}
