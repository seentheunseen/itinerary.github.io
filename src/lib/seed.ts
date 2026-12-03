// Starting content for new itineraries, ported unchanged from the old landing page.
import { longDisplayDate, parseISODate } from "./format";
import { KAOHSIUNG } from "./seed-kaohsiung";
import type { BudgetItem, Day, PackItem, TripData, TripMeta } from "./types";

export const KAOHSIUNG_ID = "kaohsiung-2025";

export const KAOHSIUNG_META: TripMeta = {
  title: "Kaohsiung Trip",
  destination: "Kaohsiung, Taiwan",
  coverEmoji: "🇹🇼",
  startDate: "2025-07-24",
  endDate: "2025-07-28",
  daysCount: 5,
  route: "MNL → KHH",
  tags: ["Night Markets", "Temples", "Art District", "Seafood"],
  status: "upcoming",
  createdAt: 1721779200000,
};

export function kaohsiungTrip(): TripData {
  return structuredClone({ ...KAOHSIUNG, bookings: [] });
}

export const DEFAULT_PACKING: PackItem[] = [
  { id: "p1", item: "Passport + travel docs", category: "Documents", done: false },
  { id: "p2", item: "Travel insurance", category: "Documents", done: false },
  { id: "p3", item: "Local currency (cash)", category: "Documents", done: false },
  { id: "p4", item: "Credit / debit card", category: "Documents", done: false },
  { id: "p5", item: "Phone + charger", category: "Electronics", done: false },
  { id: "p6", item: "Power bank", category: "Electronics", done: false },
  { id: "p7", item: "Universal travel adapter", category: "Electronics", done: false },
  { id: "p8", item: "Earphones / headphones", category: "Electronics", done: false },
  { id: "p9", item: "Clothes (tops, bottoms, undies)", category: "Clothing", done: false },
  { id: "p10", item: "Comfortable walking shoes", category: "Clothing", done: false },
  { id: "p11", item: "Light jacket / hoodie", category: "Clothing", done: false },
  { id: "p12", item: "Toiletries (toothbrush, etc.)", category: "Toiletries", done: false },
  { id: "p13", item: "Deodorant", category: "Toiletries", done: false },
  { id: "p14", item: "Sunscreen", category: "Toiletries", done: false },
  { id: "p15", item: "Reusable water bottle", category: "Other", done: false },
  { id: "p16", item: "Medicines & first aid", category: "Other", done: false },
  { id: "p17", item: "Snacks for travel", category: "Other", done: false },
  { id: "p18", item: "Small day bag / backpack", category: "Other", done: false },
];

export const DEFAULT_BUDGET: BudgetItem[] = [
  { id: "b1", category: "Flights (round trip)", estimate: 0, actual: "" },
  { id: "b2", category: "Accommodation", estimate: 0, actual: "" },
  { id: "b3", category: "Daily food", estimate: 0, actual: "" },
  { id: "b4", category: "Transportation", estimate: 0, actual: "" },
  { id: "b5", category: "Attractions & activities", estimate: 0, actual: "" },
  { id: "b6", category: "Shopping & souvenirs", estimate: 0, actual: "" },
  { id: "b7", category: "Contingency / misc", estimate: 0, actual: "" },
];

// Old palette kept for stored data; the UI maps these onto line colours.
const DAY_COLORS = ["#C8956C", "#7B9E6B", "#5B8FA8", "#9B7BA8", "#C8956C", "#7B9E6B", "#5B8FA8"];
const DAY_EMOJIS = ["📍", "🗺", "🏙", "🍜", "🎭", "🌅", "🛫"];

export interface NewTripInput {
  title: string;
  destination: string;
  coverEmoji: string;
  startDate: string;
  endDate: string;
  tags: string[];
}

export function buildNewTrip(input: NewTripInput): { id: string; meta: TripMeta; data: Omit<TripData, "bookings"> } {
  const s = input.startDate ? parseISODate(input.startDate) : null;
  const e = input.endDate ? parseISODate(input.endDate) : null;
  const daysCount = s && e ? Math.max(1, Math.round((e.getTime() - s.getTime()) / 86_400_000) + 1) : 1;
  const status = s && s > new Date() ? "upcoming" : "past";

  const days: Day[] = Array.from({ length: daysCount }, (_, i) => {
    const d = s ? new Date(s.getTime() + i * 86_400_000) : null;
    return {
      id: i + 1,
      date: d ? longDisplayDate(d) : `Day ${i + 1}`,
      theme: `Day ${i + 1}`,
      emoji: DAY_EMOJIS[i % DAY_EMOJIS.length],
      color: DAY_COLORS[i % DAY_COLORS.length],
      stops: [],
    };
  });

  return {
    id: "itin-" + Math.random().toString(36).slice(2, 10),
    meta: {
      title: input.title,
      destination: input.destination,
      coverEmoji: input.coverEmoji || "✈️",
      startDate: input.startDate,
      endDate: input.endDate,
      daysCount,
      route: "",
      tags: input.tags,
      status,
      createdAt: Date.now(),
    },
    data: { days, packing: structuredClone(DEFAULT_PACKING), budget: structuredClone(DEFAULT_BUDGET), food: [], notes: [] },
  };
}
