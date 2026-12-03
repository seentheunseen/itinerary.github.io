// The trip list on the landing page, from /itineraries.
import { useEffect, useState } from "react";
import { get, onValue, ref, remove, set } from "firebase/database";
import { clean, connect, getStoredConfig, storeConfig } from "@/lib/firebase";
import { buildNewTrip, KAOHSIUNG_ID, KAOHSIUNG_META, kaohsiungTrip, type NewTripInput } from "@/lib/seed";
import type { FirebaseConfig, TripMeta } from "@/lib/types";

export interface TripSummary {
  id: string;
  meta: TripMeta;
  dayCount: number;
}

export type TripsStatus = "no-config" | "loading" | "ready" | "error";

/** Writes the Kaohsiung sample if the database has no itineraries yet. */
async function seedKaohsiung(config: FirebaseConfig) {
  try {
    const db = connect(config);
    const r = ref(db, "itineraries/" + KAOHSIUNG_ID);
    if ((await get(r)).exists()) return;
    const { bookings: _unused, ...data } = kaohsiungTrip();
    await set(r, clean({ meta: KAOHSIUNG_META, ...data }));
  } catch (e) {
    console.warn("Seed failed:", e);
  }
}

export function useTrips() {
  const [config, setConfig] = useState<FirebaseConfig | null>(getStoredConfig);
  const [status, setStatus] = useState<TripsStatus>(config ? "loading" : "no-config");
  const [error, setError] = useState("");
  const [trips, setTrips] = useState<TripSummary[]>([]);

  useEffect(() => {
    if (!config) return;
    let unsub = () => {};
    try {
      const db = connect(config);
      unsub = onValue(
        ref(db, "itineraries"),
        (snap) => {
          if (!snap.exists()) {
            seedKaohsiung(config);
            setTrips([]);
            setStatus("ready");
            return;
          }
          const raw = snap.val() as Record<string, { meta?: TripMeta; days?: unknown }>;
          const list = Object.entries(raw)
            .map(([id, val]) => ({
              id,
              meta: val.meta || {},
              dayCount: val.days ? Object.keys(val.days).length : 0,
            }))
            .sort((a, b) => (a.meta.createdAt || 0) - (b.meta.createdAt || 0));
          setTrips(list);
          setStatus("ready");
        },
        (err) => {
          setError(err.message);
          setStatus("error");
        },
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus("error");
    }
    return () => unsub();
  }, [config]);

  const connectWith = (c: FirebaseConfig) => {
    storeConfig(c);
    setStatus("loading");
    setConfig(c);
  };

  /** Creates the itinerary and resolves with its id. */
  const createTrip = async (input: NewTripInput) => {
    if (!config) throw new Error("No database connected");
    const { id, meta, data } = buildNewTrip(input);
    await set(ref(connect(config), "itineraries/" + id), clean({ meta, ...data }));
    return id;
  };

  const deleteTrip = (id: string) => {
    if (!config) return Promise.resolve();
    return remove(ref(connect(config), "itineraries/" + id));
  };

  return { status, error, trips, connected: !!config, connectWith, createTrip, deleteTrip };
}
