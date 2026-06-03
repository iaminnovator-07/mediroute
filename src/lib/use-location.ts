import { useEffect, useState } from "react";

// Default origin: Bandra West, Mumbai — used until live geolocation resolves.
export const DEFAULT_ORIGIN = { lat: 19.06, lng: 72.83 };

export function useLiveLocation() {
  const [coords, setCoords] = useState(DEFAULT_ORIGIN);
  const [status, setStatus] = useState<"idle" | "live" | "denied" | "unsupported">("idle");

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unsupported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus("live");
      },
      () => setStatus("denied"),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60_000 },
    );
  }, []);

  return { coords, status };
}
