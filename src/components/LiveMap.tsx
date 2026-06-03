// Real Google Maps view with markers + optional route polyline.
// Falls back to a cinematic HUD radar grid if VITE_GOOGLE_MAPS_API_KEY is missing.
import { useEffect, useRef, useState } from "react";
import { MapPin, Navigation, Satellite, Map } from "lucide-react";
import { hasMapsKey, loadGoogleMaps } from "@/lib/google-maps";

export type MapPharmacy = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  emergency?: boolean;
  active?: boolean;
};

export function LiveMap({
  origin,
  pharmacies,
  selectedId,
  height = 320,
  onSelect,
  showRoute = true,
}: {
  origin: { lat: number; lng: number };
  pharmacies: MapPharmacy[];
  selectedId?: string | null;
  height?: number;
  onSelect?: (id: string) => void;
  showRoute?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(!hasMapsKey());
  const [mapType, setMapType] = useState<"roadmap" | "satellite">("roadmap");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);

  useEffect(() => {
    if (!hasMapsKey() || !ref.current) return;
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let map: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const markers: any[] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let route: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let userMarker: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let pulse: any = null;

    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !ref.current) return;
        map = new maps.Map(ref.current, {
          center: origin,
          zoom: 13,
          disableDefaultUI: true,
          zoomControl: true,
          backgroundColor: "#0d1330",
          mapTypeId: mapType,
          styles: mapType === "roadmap" ? DARK_STYLE : [],
        });
        mapRef.current = map;

        userMarker = new maps.Marker({
          position: origin,
          map,
          icon: {
            path: maps.SymbolPath.CIRCLE,
            fillColor: "#3b82f6",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
            scale: 8,
          },
          zIndex: 100,
        });
        pulse = new maps.Circle({
          strokeColor: "#22d3ee",
          strokeOpacity: 0.5,
          strokeWeight: 1.5,
          fillColor: "#22d3ee",
          fillOpacity: 0.06,
          map,
          center: origin,
          radius: 1800,
        });
        pharmacies.forEach((p) => {
          const isSelected = selectedId === p.id;
          const m = new maps.Marker({
            position: { lat: p.lat, lng: p.lng },
            map,
            title: p.name,
            icon: {
              path: "M12 2C8 2 5 5 5 9c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z",
              fillColor: isSelected ? "#22d3ee" : p.emergency ? "#ef4444" : "#a78bfa",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 1.5,
              scale: isSelected ? 1.8 : 1.3,
              anchor: new maps.Point(12, 22),
            },
            zIndex: isSelected ? 50 : 10,
          });
          m.addListener("click", () => onSelect?.(p.id));
          markers.push(m);
        });
        const selected = pharmacies.find((p) => p.id === selectedId);
        if (showRoute && selected) {
          route = new maps.Polyline({
            path: [origin, { lat: selected.lat, lng: selected.lng }],
            geodesic: true,
            strokeColor: "#22d3ee",
            strokeOpacity: 0.0,
            strokeWeight: 0,
            icons: [
              {
                icon: {
                  path: "M 0,-1 0,1",
                  strokeOpacity: 1,
                  strokeColor: "#22d3ee",
                  strokeWeight: 3,
                  scale: 4,
                },
                offset: "0",
                repeat: "20px",
              },
            ],
            map,
          });
          const bounds = new maps.LatLngBounds();
          bounds.extend(origin);
          bounds.extend({ lat: selected.lat, lng: selected.lng });
          map.fitBounds(bounds, 80);
        }
        setReady(true);
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      markers.forEach((m) => m.setMap(null));
      route?.setMap(null);
      userMarker?.setMap(null);
      pulse?.setMap(null);
    };
  }, [origin, pharmacies, selectedId, onSelect, showRoute]);

  // Toggle map type on the fly
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setMapTypeId(mapType);
    if (mapType === "roadmap") {
      mapRef.current.setOptions({ styles: DARK_STYLE });
    } else {
      mapRef.current.setOptions({ styles: [] });
    }
  }, [mapType]);

  if (failed) {
    return (
      <FallbackMap
        origin={origin}
        pharmacies={pharmacies}
        selectedId={selectedId}
        onSelect={onSelect}
        height={height}
      />
    );
  }

  return (
    <div className="relative rounded-3xl overflow-hidden glass-strong" style={{ height }}>
      <div ref={ref} className="absolute inset-0" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-white/40">
          Loading live map…
        </div>
      )}

      {/* Map Type Toggle */}
      {ready && (
        <div className="absolute top-3 right-3 flex items-center gap-1 glass rounded-xl p-1 z-10">
          <button
            onClick={() => setMapType("roadmap")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-wider transition ${
              mapType === "roadmap"
                ? "gradient-primary text-white"
                : "text-white/50 hover:text-white"
            }`}
          >
            <Map className="h-3 w-3" /> Road
          </button>
          <button
            onClick={() => setMapType("satellite")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-wider transition ${
              mapType === "satellite"
                ? "bg-emerald-600 text-white"
                : "text-white/50 hover:text-white"
            }`}
          >
            <Satellite className="h-3 w-3" /> Satellite
          </button>
        </div>
      )}

      <div className="absolute bottom-3 right-3 text-[10px] text-white/40">Live · Google Maps</div>
    </div>
  );
}

function FallbackMap({
  origin,
  pharmacies,
  selectedId,
  onSelect,
  height,
}: {
  origin: { lat: number; lng: number };
  pharmacies: MapPharmacy[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  height: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const sweepAngleRef = useRef(0);

  // Map lat/lng => percentage coords within svg viewport
  const project = (lat: number, lng: number) => {
    const x = 50 + (lng - origin.lng) * 600;
    const y = 50 + (origin.lat - lat) * 600;
    return { x: Math.max(5, Math.min(95, x)), y: Math.max(5, Math.min(95, y)) };
  };
  const sel = pharmacies.find((p) => p.id === selectedId);
  const originPt = project(origin.lat, origin.lng);

  // Animated radar sweep on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const cy = H / 2;
      const maxR = Math.min(W, H) * 0.44;

      // Rotating sweep gradient (sonar wedge)
      const angle = sweepAngleRef.current;
      // Radar sweep drawn manually via arc below

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const sweepGrad = ctx.createLinearGradient(0, 0, maxR, 0);
      sweepGrad.addColorStop(0, "rgba(16,185,129,0.45)");
      sweepGrad.addColorStop(1, "rgba(16,185,129,0)");
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, 0, Math.PI * 0.35);
      ctx.closePath();
      ctx.fillStyle = sweepGrad;
      ctx.fill();
      ctx.restore();

      sweepAngleRef.current = (sweepAngleRef.current + 0.012) % (Math.PI * 2);
      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <div
      className="relative rounded-3xl overflow-hidden"
      style={{ height, background: "oklch(0.10 0.04 265)" }}
    >
      {/* Animated radar canvas */}
      <canvas
        ref={canvasRef}
        width={600}
        height={height}
        className="absolute inset-0 w-full h-full opacity-70"
      />

      {/* HUD SVG: grid, sonar rings, route line */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id="glow-cyan">
            <feGaussianBlur stdDeviation="0.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-green">
            <feGaussianBlur stdDeviation="0.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Fine coordinate grid */}
        {Array.from({ length: 21 }).map((_, i) => (
          <g key={i}>
            <line
              x1="0"
              x2="100"
              y1={i * 5}
              y2={i * 5}
              stroke="oklch(0.72 0.19 240 / 0.12)"
              strokeWidth="0.08"
            />
            <line
              y1="0"
              y2="100"
              x1={i * 5}
              x2={i * 5}
              stroke="oklch(0.72 0.19 240 / 0.12)"
              strokeWidth="0.08"
            />
          </g>
        ))}

        {/* Major grid lines */}
        {[20, 40, 60, 80].map((v) => (
          <g key={v}>
            <line
              x1="0"
              x2="100"
              y1={v}
              y2={v}
              stroke="oklch(0.72 0.19 240 / 0.22)"
              strokeWidth="0.15"
            />
            <line
              y1="0"
              y2="100"
              x1={v}
              x2={v}
              stroke="oklch(0.72 0.19 240 / 0.22)"
              strokeWidth="0.15"
            />
          </g>
        ))}

        {/* Concentric sonar rings centered on user origin */}
        {[8, 16, 24, 34, 45].map((r, i) => (
          <circle
            key={r}
            cx={originPt.x}
            cy={originPt.y}
            r={r}
            fill="none"
            stroke={i === 0 ? "oklch(0.72 0.88 160 / 0.6)" : "oklch(0.72 0.19 240 / 0.25)"}
            strokeWidth={i === 0 ? "0.3" : "0.15"}
            strokeDasharray={i > 0 ? "1.5 1" : undefined}
            filter="url(#glow-cyan)"
          />
        ))}

        {/* Cross-hair on user position */}
        <line
          x1={originPt.x - 5}
          x2={originPt.x + 5}
          y1={originPt.y}
          y2={originPt.y}
          stroke="#22d3ee"
          strokeWidth="0.25"
          filter="url(#glow-cyan)"
        />
        <line
          y1={originPt.y - 5}
          y2={originPt.y + 5}
          x1={originPt.x}
          x2={originPt.x}
          stroke="#22d3ee"
          strokeWidth="0.25"
          filter="url(#glow-cyan)"
        />

        {/* Route dashed line to selected pharmacy */}
        {sel &&
          (() => {
            const b = project(sel.lat, sel.lng);
            return (
              <line
                x1={originPt.x}
                y1={originPt.y}
                x2={b.x}
                y2={b.y}
                stroke="#22d3ee"
                strokeWidth="0.5"
                strokeDasharray="2.5 1.2"
                filter="url(#glow-cyan)"
              />
            );
          })()}

        {/* HUD corner brackets */}
        <path
          d="M 3 3 L 3 9 M 3 3 L 9 3"
          stroke="#22d3ee"
          strokeWidth="0.35"
          fill="none"
          filter="url(#glow-cyan)"
        />
        <path
          d="M 97 3 L 97 9 M 97 3 L 91 3"
          stroke="#22d3ee"
          strokeWidth="0.35"
          fill="none"
          filter="url(#glow-cyan)"
        />
        <path
          d="M 3 97 L 3 91 M 3 97 L 9 97"
          stroke="#22d3ee"
          strokeWidth="0.35"
          fill="none"
          filter="url(#glow-cyan)"
        />
        <path
          d="M 97 97 L 97 91 M 97 97 L 91 97"
          stroke="#22d3ee"
          strokeWidth="0.35"
          fill="none"
          filter="url(#glow-cyan)"
        />

        {/* Horizontal scan line */}
        <line
          x1="0"
          x2="100"
          y1="50"
          y2="50"
          stroke="oklch(0.72 0.88 160 / 0.08)"
          strokeWidth="0.8"
        />

        {/* Coordinate text labels */}
        <text x="3" y="6.5" fontSize="1.5" fill="#22d3ee" opacity="0.6" fontFamily="monospace">
          {origin.lat.toFixed(4)}°N
        </text>
        <text x="3" y="9" fontSize="1.5" fill="#22d3ee" opacity="0.6" fontFamily="monospace">
          {origin.lng.toFixed(4)}°E
        </text>
        <text
          x="68"
          y="6.5"
          fontSize="1.5"
          fill="oklch(0.72 0.88 160)"
          opacity="0.7"
          fontFamily="monospace"
        >
          SYGNIX HUD
        </text>
        <text
          x="71"
          y="9"
          fontSize="1.5"
          fill="oklch(0.72 0.88 160)"
          opacity="0.5"
          fontFamily="monospace"
        >
          RADAR MODE
        </text>

        {/* Pharmacy ping marks on SVG (static, behind interactive buttons) */}
        {pharmacies.map((ph) => {
          const p = project(ph.lat, ph.lng);
          const active = ph.id === selectedId;
          return (
            <g key={ph.id}>
              {active && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="6"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="0.3"
                  strokeDasharray="1.5 1"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={active ? "1.8" : "1.2"}
                fill={active ? "#22d3ee" : ph.emergency ? "#ef4444" : "#a78bfa"}
                filter="url(#glow-green)"
              />
            </g>
          );
        })}
      </svg>

      {/* User position pulsating dot */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${originPt.x}%`, top: `${originPt.y}%` }}
      >
        <span
          className="absolute rounded-full bg-[#22d3ee]/30 animate-ping"
          style={{ height: 32, width: 32, marginLeft: -16, marginTop: -16 }}
        />
        <span
          className="absolute rounded-full bg-[#22d3ee]/15 animate-ping"
          style={{ height: 52, width: 52, marginLeft: -26, marginTop: -26, animationDelay: "0.4s" }}
        />
        <div className="h-3.5 w-3.5 rounded-full bg-[#22d3ee] shadow-[0_0_14px_4px_#22d3ee]" />
      </div>

      {/* Interactive pharmacy buttons */}
      {pharmacies.map((ph) => {
        const p = project(ph.lat, ph.lng);
        const active = ph.id === selectedId;
        return (
          <button
            key={ph.id}
            onClick={() => onSelect?.(ph.id)}
            className="absolute -translate-x-1/2 -translate-y-1/2 group z-10"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            <div
              className={`relative h-8 w-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                active
                  ? "bg-[#22d3ee] shadow-[0_0_20px_6px_#22d3ee80] scale-125"
                  : ph.emergency
                    ? "bg-red-500/90 shadow-[0_0_12px_3px_rgba(239,68,68,0.5)]"
                    : "bg-[#a78bfa]/80 shadow-[0_0_10px_2px_rgba(167,139,250,0.4)]"
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-white" />
            </div>
            <div className="absolute top-9 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] text-white bg-black/70 backdrop-blur px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition border border-white/10">
              {ph.name}
            </div>
          </button>
        );
      })}

      {/* HUD status bar */}
      <div className="absolute bottom-0 inset-x-0 px-4 py-2.5 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-[#10b981] animate-pulse shadow-[0_0_6px_2px_#10b981]" />
          <span className="text-[10px] text-[#10b981] font-mono tracking-wider uppercase">
            {pharmacies.length} Pharmacies Detected
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-white/40 font-mono">
          <Navigation className="h-3 w-3" />
          Add VITE_GOOGLE_MAPS_API_KEY for live map
        </div>
      </div>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const DARK_STYLE: any[] = [
  { elementType: "geometry", stylers: [{ color: "#0f1430" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8892b0" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0f1430" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1a2148" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#252c5f" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#1e2f6e" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#091031" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  {
    featureType: "administrative",
    elementType: "geometry.stroke",
    stylers: [{ color: "#1a2457" }],
  },
];
