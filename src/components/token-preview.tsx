// Step 0 placeholder: shows the Direction C tokens in the current theme so the
// scaffold can be checked in a browser. Replaced by real screens in step 4.
import { ThemeMenu as ThemeSwitcher } from "@/components/theme-menu";

const SURFACES = ["background", "card", "muted", "accent", "border", "input", "primary", "destructive", "success"];
const STOPS = [
  { t: "7:00 AM", p: "Lotus Pond Scenic Area", done: true },
  { t: "10:00 AM", p: "Sunfong Temple", done: true },
  { t: "3:00 PM", p: "Pier 2 Art Center", done: false },
];

export function TokenPreview({ title, note }: { title: string; note: string }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-muted-foreground">{note}</p>
        </div>
        <ThemeSwitcher />
      </div>

      <h2 className="mt-10 mb-3 text-sm font-semibold text-muted-foreground">Surfaces</h2>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {SURFACES.map((s) => (
          <div key={s} className="text-xs">
            <div className="h-12 rounded-md border" style={{ background: `var(--${s})` }} />
            <div className="mt-1 text-muted-foreground">{s}</div>
          </div>
        ))}
      </div>

      <h2 className="mt-10 mb-3 text-sm font-semibold text-muted-foreground">Day lines</h2>
      <div className="flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <span
            key={n}
            className="inline-flex size-9 items-center justify-center rounded-full text-sm font-bold text-white dark:text-[#111]"
            style={{ background: `var(--line-${n})` }}
          >
            {n}
          </span>
        ))}
      </div>

      <h2 className="mt-10 mb-3 text-sm font-semibold text-muted-foreground">Timeline</h2>
      <ol className="rounded-xl border bg-card p-5" style={{ ["--day" as string]: "var(--line-1)" }}>
        {STOPS.map((s, i) => (
          <li key={s.p} className="relative grid grid-cols-[4.5rem_1.25rem_1fr] gap-3 pb-5 last:pb-0">
            <span className="tabular text-right text-sm font-bold">{s.t}</span>
            <span className="relative flex justify-center">
              {i < STOPS.length - 1 && (
                <span className="absolute top-3 -bottom-5 w-1 bg-[var(--day)]" aria-hidden />
              )}
              <span
                className="relative mt-0.5 size-4 rounded-full border-[3px] border-[var(--day)]"
                style={{ background: s.done ? "var(--day)" : "var(--card)" }}
              />
            </span>
            <span className={s.done ? "text-muted-foreground line-through" : "font-semibold"}>{s.p}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
