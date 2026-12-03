import { createContext, useContext } from "react";
import type { TripApi } from "@/hooks/use-trip";

export const TripContext = createContext<TripApi | null>(null);

export function useTripApi(): TripApi {
  const api = useContext(TripContext);
  if (!api) throw new Error("useTripApi outside TripContext");
  return api;
}
