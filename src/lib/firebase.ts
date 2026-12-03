// Firebase connection. The config lives in localStorage under "fb_config",
// the same key and shape the old app used, so existing setups carry over.
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getDatabase, type Database } from "firebase/database";
import type { FirebaseConfig } from "./types";

const KEY = "fb_config";

/** Pre-filled values for the setup form (from the old landing page). */
export const DEFAULT_FB_FORM = {
  apiKey: "AIzaSyADGFHy9mzr1-9SajpWDL4lXBefZ9ZTFP4",
  databaseURL: "https://kaohsiung-itinerary-default-rtdb.asia-southeast1.firebasedatabase.app/",
};

export function getStoredConfig(): FirebaseConfig | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}

export function makeConfig(apiKey: string, databaseURL: string): FirebaseConfig {
  return { apiKey, databaseURL, authDomain: "", projectId: "", storageBucket: "", messagingSenderId: "", appId: "" };
}

export function storeConfig(config: FirebaseConfig) {
  localStorage.setItem(KEY, JSON.stringify(config));
}

let app: FirebaseApp | null = null;
let db: Database | null = null;

export function connect(config: FirebaseConfig): Database {
  if (db) return db;
  app = getApps()[0] ?? initializeApp(config);
  db = getDatabase(app);
  return db;
}

/** Firebase rejects undefined anywhere in a write; JSON drops it (null stays). */
export function clean<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}
