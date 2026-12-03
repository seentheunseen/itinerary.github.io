// The trip as a transit map: one station per day on a single line in the
// trip's colour. Finished days are filled in; today is ringed. Tapping a station
// jumps to that day in the itinerary.
import { shortDate, todayDayIndex, tripPhase } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useTripApi } from "./trip-context";

export function RouteMap({ onPick }: { onPick: (dayId: number) => void }) {
  const { meta, data } = useTripApi();
  const days = data.days;
  if (days.length === 0) return null;
  const today = todayDayIndex(meta, days.length);
  const past = tripPhase(meta) === "past";

  return (
    <nav aria-label="Days of the trip" className="no-scrollbar -mx-4 mt-6 overflow-x-auto px-4 print:hidden">
      <ol className="flex min-w-max sm:min-w-0">
        {days.map((d, i) => {
          const next = days[i + 1];
          const isToday = i === today;
          const done = past || (today >= 0 && i < today) || (d.stops.length > 0 && d.stops.every((s) => s.checked));
          return (
            <li key={d.id} className="relative min-w-16 flex-1">
              {next && (
                <span aria-hidden className="absolute top-[13px] left-1/2 h-1 w-full bg-[var(--trip)]" />
              )}
              <button
                type="button"
                onClick={() => onPick(d.id)}
                aria-label={`Day ${i + 1}, ${d.date}${d.theme ? ": " + d.theme : ""}${isToday ? " (today)" : ""}${done ? ", done" : ""}`}
                className="group relative flex w-full flex-col items-center gap-1.5 rounded-md pb-1 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "tabular flex size-[30px] items-center justify-center rounded-full border-[3px] border-[var(--trip)] bg-background text-xs font-bold transition-transform group-hover:scale-110",
                    done && "bg-[var(--trip)] text-background",
                  )}
                  style={isToday ? { boxShadow: "0 0 0 4px color-mix(in oklab, var(--trip) 30%, transparent)" } : undefined}
                >
                  {i + 1}
                </span>
                <span className={cn("signage whitespace-nowrap", isToday ? "text-foreground" : "text-muted-foreground")}>
                  {isToday ? "Today" : shortDate(d.date)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
