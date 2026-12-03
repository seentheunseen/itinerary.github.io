import { CalendarDays, Luggage, NotebookPen, Ticket, UtensilsCrossed, Wallet, type LucideIcon } from "lucide-react";

export type TabId = "itinerary" | "packing" | "budget" | "food" | "notes" | "bookings";

export const TABS: { id: TabId; label: string; short: string; icon: LucideIcon }[] = [
  { id: "itinerary", label: "Itinerary", short: "Plan", icon: CalendarDays },
  { id: "packing", label: "Packing", short: "Packing", icon: Luggage },
  { id: "budget", label: "Budget", short: "Budget", icon: Wallet },
  { id: "food", label: "Food & cafes", short: "Food", icon: UtensilsCrossed },
  { id: "notes", label: "Notes", short: "Notes", icon: NotebookPen },
  { id: "bookings", label: "Bookings", short: "Bookings", icon: Ticket },
];

export function tabFromHash(): TabId {
  const h = location.hash.slice(1);
  return (TABS.find((t) => t.id === h)?.id ?? "itinerary") as TabId;
}
