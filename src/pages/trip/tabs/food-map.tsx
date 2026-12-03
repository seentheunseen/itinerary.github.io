// Leaflet map of food places. Same behaviour as before: markers for places
// with coordinates (or the Kaohsiung sample's), background geocoding for the
// rest (saved back to the trip), centring on the destination, and "my location".
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { nominatim, placeMapsUrl, resolveCoords } from "@/lib/maps";
import { KAOHSIUNG } from "@/lib/seed-kaohsiung";
import type { FoodPlace } from "@/lib/types";
import { useTripApi } from "../trip-context";

// OpenStreetMap tiles. (The CARTO tiles the old app used now need an API
// key.) In dark mode the .map-tiles filter in globals.css darkens them.
export const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const CAT_COLOR: Record<string, string> = { restaurant: "var(--line-1)", cafe: "var(--line-8)", nightmarket: "var(--line-4)" };

export function pin(category: string, visited?: boolean) {
  return L.divIcon({
    className: "",
    html: `<span style="display:block;width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${CAT_COLOR[category] ?? "var(--foreground)"};border:3px solid var(--background);box-shadow:0 1px 4px rgba(0,0,0,.35);opacity:${visited ? 0.55 : 1}"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    popupAnchor: [0, -22],
  });
}

/** Popup built from DOM nodes so place names are always treated as text. */
function popup(f: FoodPlace, href: string) {
  const el = document.createElement("div");
  el.style.minWidth = "160px";
  const b = document.createElement("strong");
  b.textContent = f.name;
  el.append(b);
  if (f.hours) {
    const h = document.createElement("div");
    h.textContent = f.hours;
    h.style.cssText = "font-size:12px;opacity:.75;margin-top:2px";
    el.append(h);
  }
  const a = document.createElement("a");
  a.href = href;
  a.target = "_blank";
  a.rel = "noreferrer";
  a.textContent = "Open in Google Maps";
  a.style.cssText = "display:inline-block;margin-top:6px;font-weight:600";
  el.append(a);
  return el;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function FoodMap({ places, focusId }: { places: FoodPlace[]; focusId?: string | null }) {
  const { meta, update, updateMeta } = useTripApi();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const me = useRef<L.LayerGroup | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(0);

  // Create the map once.
  useEffect(() => {
    if (!box.current) return;
    const hasCenter = !!(meta.centerLat && meta.centerLng);
    const m = L.map(box.current, { zoomControl: true }).setView(hasCenter ? [meta.centerLat!, meta.centerLng!] : [20, 0], hasCenter ? 13 : 2);
    map.current = m;
    L.tileLayer(TILES, {
      maxZoom: 19,
      className: "map-tiles",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    me.current = L.layerGroup().addTo(m);
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Markers, plus geocoding for places without coordinates.
  const key = places.map((p) => `${p.id}:${p.lat}:${p.lng}:${p.visited ? 1 : 0}`).join("|");
  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    markers.current.clear();
    let cancelled = false;
    const points: L.LatLngExpression[] = [];
    const missing: FoodPlace[] = [];

    const add = (lat: number, lng: number, f: FoodPlace) => {
      const mk = L.marker([lat, lng], { icon: pin(f.category, f.visited), title: f.name }).bindPopup(popup(f, placeMapsUrl(f, meta))).addTo(g);
      markers.current.set(f.id, mk);
      points.push([lat, lng]);
    };

    for (const f of places) {
      let { lat, lng } = f;
      if (!lat || !lng) {
        const def = KAOHSIUNG.food.find((d) => d.name === f.name || d.id === f.id);
        if (def) ({ lat, lng } = def);
      }
      if (lat && lng) add(lat, lng, f);
      else missing.push(f);
    }

    if (focusRef.current && markers.current.has(focusRef.current)) {
      // The focus effect below centres on it.
    } else if (points.length) m.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    else if (!(meta.centerLat && meta.centerLng) && meta.destination) {
      nominatim(meta.destination).then((c) => {
        if (!c || cancelled) return;
        m.setView([c.lat, c.lng], 13);
        // Kept with the trip details, as before, so the next open is instant.
        updateMeta({ centerLat: c.lat, centerLng: c.lng }, { localOnly: true });
      });
    }

    (async () => {
      setGeocoding(missing.length);
      for (let i = 0; i < missing.length; i++) {
        if (cancelled) return;
        if (i > 0) await pause(400);
        const f = missing[i];
        const c = await resolveCoords(f.maps, f.name, meta);
        setGeocoding((n) => Math.max(0, n - 1));
        if (!c || cancelled) continue;
        // Saved quietly; the marker appears when the trip data updates.
        update((d) => ({ ...d, food: d.food.map((x) => (x.id === f.id ? { ...x, lat: c.lat, lng: c.lng } : x)) }), { quiet: true });
      }
    })();

    return () => {
      cancelled = true;
      setGeocoding(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // "Show on map" from the list: centre on that place and open its pin. Runs
  // again when the markers change, e.g. once the place has been found.
  const focusRef = useRef(focusId);
  focusRef.current = focusId;
  useEffect(() => {
    const m = map.current;
    const mk = focusId ? markers.current.get(focusId) : undefined;
    if (!m || !mk) return;
    m.setView(mk.getLatLng(), 16);
    mk.openPopup();
  }, [focusId, key]);

  // Bring the map into view when a place is picked from the list.
  useEffect(() => {
    if (focusId) box.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [focusId]);

  const locate = () => {
    if (!navigator.geolocation) return toast.error("Your browser can't share its location.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        const m = map.current;
        if (m && me.current) {
          me.current.clearLayers();
          L.circle([lat, lng], { radius: accuracy, color: "#0076ad", fillColor: "#0076ad", fillOpacity: 0.1, weight: 1 }).addTo(me.current);
          L.circleMarker([lat, lng], { radius: 7, color: "#fff", weight: 3, fillColor: "#0076ad", fillOpacity: 1 }).bindPopup("You are here").addTo(me.current);
          m.setView([lat, lng], 15);
        }
        setLocating(false);
      },
      (err) => {
        toast.error("Couldn't get your location", { description: err.message });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="relative isolate overflow-hidden rounded-xl border">
      <div ref={box} className="h-[60svh] min-h-80 w-full sm:h-[460px]" role="region" aria-label="Map of food places" />
      <Button variant="outline" size="icon" className="absolute top-3 right-3 z-[500] size-11 bg-background shadow-md dark:bg-background dark:hover:bg-accent" onClick={locate} aria-label="Show my location" disabled={locating}>
        {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />}
      </Button>
      {geocoding > 0 && (
        <p role="status" className="absolute bottom-3 left-3 z-[500] flex items-center gap-2 rounded-full bg-background/95 px-3 py-1.5 text-sm shadow-md">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Finding {geocoding} {geocoding === 1 ? "place" : "places"}…
        </p>
      )}
    </div>
  );
}
