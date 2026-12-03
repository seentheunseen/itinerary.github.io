// Shapes of the data stored at /itineraries/{id} in Firebase Realtime Database.
// These match what the old app wrote; nothing here changes the schema.

export interface Stop {
  id: string;
  time: string;
  place: string;
  note: string;
  icon: string; // legacy emoji; still stored, shown only as a fallback
  checked: boolean;
  cost?: number | null;
}

export interface Day {
  id: number;
  date: string; // display text, e.g. "July 24 (Thu)"
  theme: string;
  emoji: string;
  color: string; // hex chosen by the person; mapped to a line colour for display
  stops: Stop[];
}

export const PACK_CATEGORIES = ["Documents", "Clothing", "Electronics", "Toiletries", "Other"] as const;
export type PackCategory = (typeof PACK_CATEGORIES)[number];

export interface PackItem {
  id: string;
  item: string;
  category?: string;
  done: boolean;
}

export interface BudgetItem {
  id: string;
  category: string;
  estimate: number | string;
  actual: number | string;
}

export type FoodCategory = "restaurant" | "cafe" | "nightmarket";

export interface FoodPlace {
  id: string;
  category: FoodCategory;
  name: string;
  desc: string;
  hours: string;
  maps: string;
  tag?: string;
  lat?: number | null;
  lng?: number | null;
  visited?: boolean;
}

export interface Note {
  id: string;
  icon: string;
  title: string;
  text: string;
}

export type BookingType = "flight" | "accommodation" | "transfer" | "other";

export interface Booking {
  id: string;
  type: BookingType;
  title: string;
  date: string;
  endDate: string;
  confirmCode: string;
  notes: string;
  bookingUrl: string;
}

export interface TripMeta {
  title?: string;
  destination?: string;
  coverEmoji?: string;
  startDate?: string; // ISO yyyy-mm-dd
  endDate?: string;
  daysCount?: number;
  route?: string;
  tags?: string[];
  status?: string;
  createdAt?: number;
  eyebrow?: string;
  centerLat?: number;
  centerLng?: number;
}

export interface TripData {
  days: Day[];
  packing: PackItem[];
  budget: BudgetItem[];
  food: FoodPlace[];
  notes: Note[];
  bookings: Booking[];
}

export const EMPTY_TRIP: TripData = { days: [], packing: [], budget: [], food: [], notes: [], bookings: [] };

export interface FirebaseConfig {
  apiKey: string;
  databaseURL: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}
