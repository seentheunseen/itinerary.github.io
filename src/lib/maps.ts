// Google Maps links and geocoding, ported from the old app.
import type { Day, TripMeta } from "./types";

export function dayRouteUrl(day: Day, meta: TripMeta): string | null {
  const stops = day.stops.filter((s) => s.place && s.place.trim() !== "");
  if (stops.length === 0) return null;
  const suffix = meta.destination ? " " + meta.destination : "";
  const places = stops.map((s) => encodeURIComponent(s.place + suffix));
  if (places.length === 1) return `https://www.google.com/maps/search/?api=1&query=${places[0]}`;
  const origin = places[0];
  const destination = places[places.length - 1];
  const waypoints = places.slice(1, -1).join("|");
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}${
    waypoints ? "&waypoints=" + waypoints : ""
  }&travelmode=transit`;
}

/** Google Maps search link for a place with no saved URL. */
export function placeSearchUrl(name: string, meta: TripMeta): string {
  const suffix = meta.destination ? ", " + meta.destination : "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + suffix)}`;
}

/**
 * Link that opens Google Maps on this place: the app on phones, with the
 * place's card selected when the name is a clear match.
 * - A shared link to a specific place (maps.app.goo.gl, /maps/place/, a
 *   place id or cid) is kept: it already points at the exact place.
 * - Older "maps.google.com/?q=…" search links, and places with no link, use
 *   Google's cross-platform search link, which jumps to the top result.
 */
export function placeMapsUrl(place: { name: string; maps?: string }, meta: TripMeta): string {
  const saved = (place.maps || "").trim();
  if (saved && /goo\.gl\/|\/maps\/place\/|[?&](cid|query_place_id|ftid)=|\/maps\/dir\//.test(saved)) return saved;
  if (saved) {
    try {
      const q = new URL(saved).searchParams.get("q") || new URL(saved).searchParams.get("query");
      if (q) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
    } catch {
      /* not a URL: fall back to the name */
    }
  }
  return placeSearchUrl(place.name, meta);
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Coords {
  lat: number;
  lng: number;
}

/**
 * Finds coordinates for a place: first from a full Google Maps URL, then
 * Photon (good with restaurant names), then Nominatim with a few query forms.
 * Requests are spaced 400 ms apart to respect the free services' limits.
 */
export async function resolveCoords(mapsUrl: string | undefined, name: string, meta: TripMeta): Promise<Coords | null> {
  if (mapsUrl) {
    const m =
      mapsUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
      mapsUrl.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/) ||
      mapsUrl.match(/[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (m) return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };
  }
  if (!name) return null;

  const city = meta.destination ? meta.destination.split(",")[0].trim() : "";

  try {
    let url = `https://photon.komoot.io/api/?q=${encodeURIComponent(name + (city ? " " + city : ""))}&limit=1&lang=en`;
    if (meta.centerLat && meta.centerLng) url += `&lat=${meta.centerLat}&lon=${meta.centerLng}`;
    const json = await (await fetch(url)).json();
    if (json.features?.length > 0) {
      const [lng, lat] = json.features[0].geometry.coordinates;
      return { lat, lng };
    }
  } catch {
    /* fall through to Nominatim */
  }

  await pause(400);

  const queries = [city ? `${name}, ${city}` : name, city ? `${name} ${city}` : null, name].filter(Boolean) as string[];
  for (const q of queries) {
    const found = await nominatim(q);
    if (found) return found;
    await pause(400);
  }
  return null;
}

export async function nominatim(q: string): Promise<Coords | null> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`, {
      headers: { "Accept-Language": "en" },
    });
    const results = await res.json();
    if (results.length > 0) return { lat: parseFloat(results[0].lat), lng: parseFloat(results[0].lon) };
  } catch {
    /* network or parse error: treat as not found */
  }
  return null;
}

export interface PlaceResult extends Coords {
  name: string;
  /** Street, city and country, for telling similar names apart. */
  detail: string;
}

/** Up to 5 places matching a search, nearest the trip's destination first. */
export async function searchPlaces(query: string, meta: TripMeta): Promise<PlaceResult[]> {
  const q = query.trim();
  if (!q) return [];
  let url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5&lang=en`;
  if (meta.centerLat && meta.centerLng) url += `&lat=${meta.centerLat}&lon=${meta.centerLng}`;
  const json = await (await fetch(url)).json();
  type F = { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> };
  return (json.features as F[] | undefined ?? []).map((f) => {
    const p = f.properties;
    const street = [p.housenumber, p.street].filter(Boolean).join(" ");
    return {
      name: p.name || street || q,
      detail: [p.name ? street : "", p.district, p.city, p.country].filter(Boolean).join(", "),
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
    };
  });
}
