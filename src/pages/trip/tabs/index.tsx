import type { TabId } from "../tab-list";
import { Bookings } from "./bookings";
import { Budget } from "./budget";
import { Food } from "./food";
import { Itinerary } from "./itinerary";
import { Notes } from "./notes";
import { Packing } from "./packing";

export function TabContent({ tab }: { tab: TabId }) {
  switch (tab) {
    case "packing":
      return <Packing />;
    case "budget":
      return <Budget />;
    case "food":
      return <Food />;
    case "notes":
      return <Notes />;
    case "bookings":
      return <Bookings />;
    default:
      return <Itinerary />;
  }
}

/** Every section at once, for print / save as PDF (same sections as before). */
export function PrintAll() {
  return (
    <div className="grid gap-10">
      <section>
        <Itinerary print />
      </section>
      <section className="break-before-page">
        <Packing print />
      </section>
      <section className="break-before-page">
        <Budget print />
      </section>
      <section className="break-before-page">
        <Bookings print />
      </section>
      <section className="break-before-page">
        <Notes print />
      </section>
    </div>
  );
}
