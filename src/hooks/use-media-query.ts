import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
  );
}

/** Phones: forms open as bottom sheets and tabs move to the bottom bar. */
export const useIsMobile = () => useMediaQuery("(max-width: 639px)");
