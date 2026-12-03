// "Jump to this day" requests from the route map to the itinerary. The
// itinerary may not be mounted yet (another tab is open), so the request is
// kept until it is.
import { useEffect, useRef } from "react";

const EVENT = "trip:goto-day";
let pending: number | null = null;

export function requestDay(id: number) {
  pending = id;
  window.dispatchEvent(new Event(EVENT));
}

export function useDayRequests(handler: (id: number) => void) {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    const run = () => {
      if (pending === null) return;
      const id = pending;
      pending = null;
      latest.current(id);
    };
    run();
    window.addEventListener(EVENT, run);
    return () => window.removeEventListener(EVENT, run);
  }, []);
}
