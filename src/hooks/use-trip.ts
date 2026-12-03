// Live connection to one itinerary at /itineraries/{id}.
// Same behaviour as the old app: every change writes the whole itinerary
// ({ meta, ...data }) with set(), and onValue keeps every open device in sync.
import { useCallback, useEffect, useRef, useState } from "react";
import { onValue, ref, set } from "firebase/database";
import { toast } from "sonner";
import { clean, connect, getStoredConfig, storeConfig } from "@/lib/firebase";
import { toArr } from "@/lib/format";
import { KAOHSIUNG_META, kaohsiungTrip } from "@/lib/seed";
import { EMPTY_TRIP, type Day, type FirebaseConfig, type TripData, type TripMeta } from "@/lib/types";

export type TripStatus = "setup" | "loading" | "ready" | "not-found" | "error";
export type SyncState = "idle" | "saving" | "saved" | "error";

export interface UpdateOptions {
  /** Shows a toast with an Undo button that applies this change. */
  undo?: { message: string; apply: (d: TripData) => TripData };
  /** Writes without the "Saved" indicator (background updates such as geocoding). */
  quiet?: boolean;
}

function normalise(val: Record<string, unknown>): { meta: TripMeta; data: TripData } {
  return {
    meta: (val.meta as TripMeta) || {},
    data: {
      days: toArr<Day>(val.days).map((d) => ({ ...d, stops: toArr(d.stops) })),
      packing: toArr(val.packing),
      budget: toArr(val.budget),
      food: toArr(val.food),
      notes: toArr(val.notes),
      bookings: toArr(val.bookings),
    },
  };
}

export function useTrip(id: string) {
  const [config, setConfig] = useState<FirebaseConfig | null>(getStoredConfig);
  const [demo, setDemo] = useState(false);
  const [status, setStatus] = useState<TripStatus>(config ? "loading" : "setup");
  const [error, setError] = useState("");
  const [meta, setMeta] = useState<TripMeta>({});
  const [data, setData] = useState<TripData>(EMPTY_TRIP);
  const [sync, setSync] = useState<SyncState>("idle");
  // Firebase's own connection flag. Offline edits are queued by Firebase and
  // sent when the connection returns.
  const [online, setOnline] = useState(true);

  // Latest values for callbacks that outlive a render (undo, async geocoding).
  const latest = useRef({ meta, data });
  latest.current = { meta, data };
  const syncTimer = useRef<number>(undefined);

  useEffect(() => {
    if (!config || demo) return;
    let unsub = () => {};
    try {
      const db = connect(config);
      unsub = onValue(
        ref(db, "itineraries/" + id),
        (snap) => {
          if (!snap.exists()) {
            setStatus("not-found");
            return;
          }
          const next = normalise(snap.val());
          setMeta(next.meta);
          setData(next.data);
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
  }, [config, demo, id]);

  useEffect(() => {
    if (!config || demo) return;
    let seen = false;
    // .info/connected starts false before the first connect; only report
    // "offline" after we've been online once, or after a few seconds.
    const timer = window.setTimeout(() => (seen = true), 4000);
    const unsub = onValue(ref(connect(config), ".info/connected"), (snap) => {
      const on = snap.val() === true;
      if (on) seen = true;
      if (seen) setOnline(on);
    });
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, [config, demo]);

  useEffect(() => {
    document.title = (meta.title || "Itinerary") + " · Trip";
  }, [meta.title]);

  const write = useCallback(
    (nextMeta: TripMeta, nextData: TripData, quiet = false) => {
      // Optimistic: show the change now; Firebase echoes it back through onValue.
      setMeta(nextMeta);
      setData(nextData);
      if (demo || !config) return Promise.resolve();
      if (!quiet) setSync("saving");
      return set(ref(connect(config), "itineraries/" + id), clean({ meta: nextMeta, ...nextData }))
        .then(() => {
          if (quiet) return;
          setSync("saved");
          window.clearTimeout(syncTimer.current);
          syncTimer.current = window.setTimeout(() => setSync("idle"), 2500);
        })
        .catch((e: Error) => {
          setSync("error");
          toast.error("Couldn't save", { description: e.message });
        });
    },
    [config, demo, id],
  );

  /** Applies a change to the trip data and saves it. */
  const update = useCallback(
    (fn: (d: TripData) => TripData, opts: UpdateOptions = {}) => {
      const { meta: m, data: d } = latest.current;
      write(m, fn(d), opts.quiet);
      if (opts.undo) {
        const { message, apply } = opts.undo;
        toast(message, {
          action: { label: "Undo", onClick: () => write(latest.current.meta, apply(latest.current.data)) },
        });
      }
    },
    [write],
  );

  const updateMeta = useCallback(
    (patch: Partial<TripMeta>, opts: { quiet?: boolean; localOnly?: boolean } = {}) => {
      const { meta: m, data: d } = latest.current;
      if (opts.localOnly) return setMeta({ ...m, ...patch });
      write({ ...m, ...patch }, d, opts.quiet);
    },
    [write],
  );

  const connectWith = (c: FirebaseConfig) => {
    storeConfig(c);
    setStatus("loading");
    setConfig(c);
  };

  /** Offline demo: the Kaohsiung sample, kept in memory only. */
  const startDemo = () => {
    setDemo(true);
    setMeta(KAOHSIUNG_META);
    setData(kaohsiungTrip());
    setStatus("ready");
  };

  return { status, error, meta, data, sync, online, demo, update, updateMeta, connectWith, startDemo };
}

export type TripApi = ReturnType<typeof useTrip>;
