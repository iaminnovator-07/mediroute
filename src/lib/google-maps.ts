// Lazy-load the Google Maps JS SDK.
/* eslint-disable @typescript-eslint/no-explicit-any */
let promise: Promise<any> | null = null;

export const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
export const hasMapsKey = () => Boolean(GOOGLE_MAPS_KEY);

export function loadGoogleMaps(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("SSR"));
  if (!GOOGLE_MAPS_KEY) return Promise.reject(new Error("Missing VITE_GOOGLE_MAPS_API_KEY"));
  const w = window as any;
  if (w.google?.maps) return Promise.resolve(w.google.maps);
  if (promise) return promise;
  promise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-google-maps]");
    if (existing) {
      existing.addEventListener("load", () => resolve(w.google.maps));
      existing.addEventListener("error", () => reject(new Error("Maps failed to load")));
      return;
    }
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_KEY}&libraries=places,geometry&v=weekly`;
    s.async = true;
    s.defer = true;
    s.dataset.googleMaps = "1";
    s.onload = () => resolve(w.google.maps);
    s.onerror = () => reject(new Error("Maps failed to load"));
    document.head.appendChild(s);
  });
  return promise;
}
