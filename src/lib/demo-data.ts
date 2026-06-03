// Demo data used as fallback when Firestore collections are empty.
// Replace by seeding `pharmacies`, `medicines`, `inventory` collections in
// Firebase Console → Firestore → (Start collection).

export type DemoHospital = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone: string | null;
  hours: string;
  openNow: boolean;
  connectedPharmacyIds: string[];
};

export type DemoPharmacy = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone: string | null;
  hours: string | null;
  rating: number | null;
  emergency: boolean;
};

export const DEMO_PHARMACIES: DemoPharmacy[] = [
  {
    id: "ph_apollo_bandra",
    name: "Apollo Pharmacy — Bandra West",
    address: "Linking Rd, Bandra West, Mumbai",
    lat: 19.0606,
    lng: 72.8362,
    phone: "+912226400000",
    hours: "Open 24h",
    rating: 4.7,
    emergency: true,
  },
  {
    id: "ph_medplus_andheri",
    name: "MedPlus — Andheri East",
    address: "Sakinaka Junction, Andheri East",
    lat: 19.1106,
    lng: 72.8881,
    phone: "+912228470000",
    hours: "8AM – 11PM",
    rating: 4.5,
    emergency: false,
  },
  {
    id: "ph_wellness_dadar",
    name: "Wellness Forever — Dadar",
    address: "N C Kelkar Rd, Dadar West",
    lat: 19.0186,
    lng: 72.8423,
    phone: "+912224310000",
    hours: "Open 24h",
    rating: 4.6,
    emergency: true,
  },
  {
    id: "ph_noble_powai",
    name: "Noble Chemists — Powai",
    address: "Hiranandani Gardens, Powai",
    lat: 19.1196,
    lng: 72.9083,
    phone: "+912225700000",
    hours: "9AM – 11PM",
    rating: 4.4,
    emergency: false,
  },
  {
    id: "ph_lifecare_worli",
    name: "LifeCare Pharmacy — Worli",
    address: "Annie Besant Rd, Worli",
    lat: 19.0098,
    lng: 72.817,
    phone: "+912224930000",
    hours: "Open 24h",
    rating: 4.8,
    emergency: true,
  },
  {
    id: "ph_starhealth_juhu",
    name: "Star Health — Juhu",
    address: "Juhu Tara Rd, Juhu",
    lat: 19.0992,
    lng: 72.8264,
    phone: "+912226115000",
    hours: "7AM – 12AM",
    rating: 4.3,
    emergency: false,
  },
];

export const DEMO_HOSPITALS: DemoHospital[] = [
  {
    id: "hosp_kem",
    name: "KEM Hospital",
    address: "Parel, Mumbai",
    lat: 19.0047,
    lng: 72.8194,
    phone: "+912224136000",
    hours: "Open 24/7",
    openNow: true,
    connectedPharmacyIds: [
      "ph_apollo_bandra",
      "ph_lifecare_worli",
      "ph_medplus_andheri",
      "ph_wellness_dadar",
    ],
  },
  {
    id: "hosp_sion",
    name: "Sion Hospital",
    address: "Sion, Mumbai",
    lat: 19.0367,
    lng: 72.8566,
    phone: "+912222670000",
    hours: "6AM – 11PM",
    openNow: true,
    connectedPharmacyIds: [
      "ph_wellness_dadar",
      "ph_apollo_bandra",
      "ph_lifecare_worli",
      "ph_noble_powai",
    ],
  },
  {
    id: "hosp_cooper",
    name: "Cooper Hospital",
    address: "Colaba, Mumbai",
    lat: 18.9476,
    lng: 72.8329,
    phone: "+912226254000",
    hours: "7AM – 10PM",
    openNow: true,
    connectedPharmacyIds: [
      "ph_lifecare_worli",
      "ph_apollo_bandra",
      "ph_wellness_dadar",
      "ph_starhealth_juhu",
    ],
  },
  {
    id: "hosp_jj",
    name: "JJ Hospital",
    address: "Byculla, Mumbai",
    lat: 19.0108,
    lng: 72.8258,
    phone: "+912223020000",
    hours: "Open 24/7",
    openNow: true,
    connectedPharmacyIds: [
      "ph_apollo_bandra",
      "ph_medplus_andheri",
      "ph_wellness_dadar",
      "ph_noble_powai",
    ],
  },
  {
    id: "hosp_lilavati",
    name: "Lilavati Hospital",
    address: "Bandra West, Mumbai",
    lat: 19.0599,
    lng: 72.8269,
    phone: "+912226651111",
    hours: "8AM – 11PM",
    openNow: true,
    connectedPharmacyIds: [
      "ph_apollo_bandra",
      "ph_starhealth_juhu",
      "ph_medplus_andheri",
      "ph_lifecare_worli",
    ],
  },
  {
    id: "hosp_hinduja",
    name: "Hinduja Hospital",
    address: "Mahim, Mumbai",
    lat: 19.0387,
    lng: 72.8256,
    phone: "+912266307676",
    hours: "6AM – 12AM",
    openNow: true,
    connectedPharmacyIds: [
      "ph_apollo_bandra",
      "ph_wellness_dadar",
      "ph_starhealth_juhu",
      "ph_noble_powai",
    ],
  },
];

export type DemoInventoryItem = {
  id: string;
  pharmacy_id: string;
  medicine_id: string;
  price: number;
  stock: number;
  medicine: { name: string; mrp: number; strength: string };
};

const MEDICINES = [
  { id: "med_aug625", name: "Augmentin 625 Duo", strength: "625mg", mrp: 240 },
  { id: "med_pan40", name: "Pan 40", strength: "40mg", mrp: 152 },
  { id: "med_crocin", name: "Crocin Advance 500", strength: "500mg", mrp: 32 },
  { id: "med_glycomet", name: "Glycomet 500", strength: "500mg", mrp: 28 },
  { id: "med_dolo650", name: "Dolo 650", strength: "650mg", mrp: 35 },
  { id: "med_azithral", name: "Azithral 500", strength: "500mg", mrp: 92 },
  { id: "med_combiflam", name: "Combiflam", strength: "—", mrp: 38 },
  { id: "med_ecospirin", name: "Ecosprin 75", strength: "75mg", mrp: 12 },
];

export const DEMO_INVENTORY: DemoInventoryItem[] = DEMO_PHARMACIES.flatMap((p) =>
  MEDICINES.map((m, i) => ({
    id: `${p.id}_${m.id}`,
    pharmacy_id: p.id,
    medicine_id: m.id,
    price: Math.round(m.mrp * (0.78 + (i % 4) * 0.05)),
    stock: 10 + ((p.name.length + i * 7) % 90),
    medicine: { name: m.name, mrp: m.mrp, strength: m.strength },
  })),
);
