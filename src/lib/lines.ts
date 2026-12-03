// Day "line" colours. Stored day colours are free-form hex from the old app;
// for display each day gets one of the 8 tested line colours instead, so every
// line keeps its contrast in both themes.
import type { Day } from "./types";

/** Light-theme hex of each line, as written to the database for new days. */
export const LINE_HEX = ["#d6001c", "#b35500", "#0076ad", "#7a3e9d", "#1a7f45", "#00807a", "#c02672", "#8a5a2b"];
export const LINE_NAMES = ["Red", "Orange", "Blue", "Purple", "Green", "Teal", "Pink", "Brown"];

/** 1-based line number for a day: its saved line colour, or its position. */
export function lineOf(day: Pick<Day, "color">, index: number): number {
  const i = LINE_HEX.indexOf((day.color || "").toLowerCase());
  return (i >= 0 ? i : index % LINE_HEX.length) + 1;
}

/** CSS colour value for a line, following the theme. */
export function lineVar(line: number): string {
  return `var(--line-${line})`;
}

/** A steady line number (1–8) for a trip, from its id, so each trip keeps its colour. */
export function lineForId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (Math.abs(h) % LINE_HEX.length) + 1;
}

/** Dark-theme hex of each line, for surfaces that stay dark in both themes. */
export const LINE_HEX_DARK = ["#ff5468", "#ff9f3d", "#3fb3ec", "#c08ae0", "#4ccf83", "#2ed1c6", "#ff6fb3", "#d9a46c"];
