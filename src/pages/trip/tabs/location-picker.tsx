// Pick a place's location: search by name, or tap the map, then drag the pin
// to fine-tune. Loaded only when a place form opens (Leaflet is lazy).
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Loader2, MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchPlaces, type Coords, type PlaceResult } from "@/lib/maps";
import type { FoodCategory, TripMeta } from "@/lib/types";
import { pin, TILES } from "./food-map";

interface Props {
  value: Coords | null;
  onChange: (c: Coords | null) => void;
  /** The place's name, used as the starting search. */
  name: string;
  category: FoodCategory;
  meta: TripMeta;
}

export function LocationPicker({ value, onChange, name, category, meta }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const latest = useRef(onChange);
  latest.current = onChange;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);

  // Create the map once.
  useEffect(() => {
    if (!box.current) return;
    const center: L.LatLngExpression | null = value
      ? [value.lat, value.lng]
      : meta.centerLat && meta.centerLng
        ? [meta.centerLat, meta.centerLng]
        : null;
    const m = L.map(box.current, { zoomControl: true }).setView(center ?? [20, 0], value ? 16 : center ? 13 : 2);
    L.tileLayer(TILES, { maxZoom: 19, className: "map-tiles", attribution: "&copy; OpenStreetMap" }).addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => latest.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    // The dialog animates open; measure again once it has its final size.
    const t = window.setTimeout(() => m.invalidateSize(), 250);
    return () => {
      window.clearTimeout(t);
      m.remove();
      map.current = null;
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the pin in step with the value.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!value) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    const ll = L.latLng(value.lat, value.lng);
    if (!marker.current) {
      marker.current = L.marker(ll, { draggable: true, icon: pin(category), keyboard: false }).addTo(m);
      marker.current.on("dragend", () => {
        const p = marker.current!.getLatLng();
        latest.current({ lat: p.lat, lng: p.lng });
      });
    } else {
      marker.current.setLatLng(ll);
      marker.current.setIcon(pin(category));
    }
  }, [value, category]);

  const search = async (q = query || name) => {
    if (!q.trim()) return;
    setQuery(q);
    setSearching(true);
    setFailed(false);
    try {
      setResults(await searchPlaces(q, meta));
    } catch {
      setFailed(true);
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const choose = (r: PlaceResult) => {
    onChange({ lat: r.lat, lng: r.lng });
    map.current?.setView([r.lat, r.lng], 17);
    setResults(null);
  };

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault(); // don't submit the form
                search();
              }
            }}
            placeholder={name ? `Search “${name}”` : "Search for the place"}
            aria-label="Search for the place on the map"
            className="h-10 pl-9"
          />
        </div>
        <Button type="button" variant="outline" className="h-10" onClick={() => search()} disabled={searching || !(query || name).trim()}>
          {searching ? <Loader2 className="animate-spin" aria-hidden /> : <Search aria-hidden />}
          <span className="max-sm:sr-only">Search</span>
        </Button>
      </div>

      {results && (
        <ul className="overflow-hidden rounded-lg border bg-popover" aria-label="Search results">
          {results.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">
              {failed ? "Search isn't available right now. Tap the map instead." : "Nothing found. Try another name, or tap the map."}
            </li>
          ) : (
            results.map((r, i) => (
              <li key={i} className="border-b last:border-b-0">
                <button
                  type="button"
                  onClick={() => choose(r)}
                  className="flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold break-words">{r.name}</span>
                    {r.detail && <span className="block text-xs break-words text-muted-foreground">{r.detail}</span>}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}

      <div className="relative isolate overflow-hidden rounded-lg border">
        {/* data-vaul-no-drag: panning the map mustn't drag the phone sheet closed */}
        <div ref={box} data-vaul-no-drag className="h-56 w-full sm:h-64" role="application" aria-label="Map: tap to place the pin" />
      </div>

      <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        {value ? (
          <>
            <span className="tabular">
              Pinned at {value.lat.toFixed(5)}, {value.lng.toFixed(5)} · drag the pin to adjust
            </span>
            <Button type="button" variant="ghost" size="sm" className="h-9" onClick={() => onChange(null)}>
              <X aria-hidden /> Remove pin
            </Button>
          </>
        ) : (
          <span>Search above or tap the map to place the pin. Left empty, it's found from the name when you save.</span>
        )}
      </div>
    </div>
  );
}
