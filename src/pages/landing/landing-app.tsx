// Trip list: every itinerary in the database, plus creating and deleting.
import { useEffect, useState, type CSSProperties } from "react";
import { ArrowRight, ChevronRight, Database, Plane, Plus, Trash2, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/confirm";
import { Field, FieldRow } from "@/components/field";
import { FormSheet } from "@/components/form-sheet";
import { Perforation } from "@/components/perforation";
import { ThemeMenu } from "@/components/theme-menu";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useTrips, type TripSummary } from "@/hooks/use-trips";
import { DEFAULT_FB_FORM } from "@/lib/firebase";
import { countdown, daysUntil, formatDateRange, parseISODate, parseRoute, tripPhase, type TripPhase } from "@/lib/format";
import { LINE_HEX_DARK, lineForId, lineVar } from "@/lib/lines";
import { KAOHSIUNG_ID, KAOHSIUNG_META } from "@/lib/seed";
import { cn } from "@/lib/utils";
import { FirebaseForm } from "../trip/setup-screen";

const PHASE: Record<TripPhase, string> = { live: "Happening now", upcoming: "Upcoming", past: "Past trip" };

/** A trip as a ticket: an accent band, the route big, a tear line, then dates and tags. */
function TripCard({ trip, onDelete }: { trip: TripSummary; onDelete?: () => void }) {
  const m = trip.meta;
  const phase = tripPhase(m);
  const days = trip.dayCount || m.daysCount || 0;
  const codes = parseRoute(m.route);
  const cd = phase === "upcoming" ? countdown(m) : "";
  const name = m.destination || m.title || "Untitled trip";
  return (
    <li
      style={{ "--trip": lineVar(lineForId(trip.id)) } as CSSProperties}
      className={cn(
        "group relative flex flex-col rounded-xl border bg-card p-5 pt-6 transition-[box-shadow,translate] focus-within:ring-[3px] focus-within:ring-ring/50 hover:-translate-y-0.5 hover:shadow-lg",
        phase === "past" && "opacity-90",
      )}
    >
      {/* Accent along the top edge, like a ticket's colour band */}
      <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1 rounded-t-[11px]", phase === "past" ? "bg-border" : "bg-[var(--trip)]")} />

      <div className="flex items-start gap-2">
        <p className={cn("signage flex-1 pt-2.5", phase === "live" ? "text-success" : "text-muted-foreground")}>
          {PHASE[phase]}
          {cd && <span className="text-foreground"> · {cd}</span>}
        </p>
        {onDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="relative z-10 -mt-1 -mr-2 size-10 text-muted-foreground hover:text-destructive"
            aria-label={`Delete ${m.title || m.destination || "trip"}`}
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        )}
      </div>

      {codes ? (
        <div className="mt-1 flex items-center gap-3" aria-hidden>
          <span className="text-3xl font-extrabold tracking-tight">{codes[0]}</span>
          <span className="relative flex flex-1 items-center justify-center">
            <span className="absolute inset-x-0 border-t-2 border-dashed border-input" />
            <span className="relative bg-card px-2 text-xl leading-none">{m.coverEmoji || <Plane className="size-5 text-muted-foreground" />}</span>
          </span>
          <span className="text-3xl font-extrabold tracking-tight">{codes[1]}</span>
        </div>
      ) : (
        <span className="mt-1 text-3xl leading-none" aria-hidden>
          {m.coverEmoji || "✈️"}
        </span>
      )}

      <h3 className="mt-3 text-xl leading-tight font-bold tracking-tight break-words">
        <a href={`app/?id=${encodeURIComponent(trip.id)}`} className="outline-none after:absolute after:inset-0 after:rounded-xl">
          {name}
        </a>
      </h3>
      {m.title && m.destination && <p className="text-sm text-muted-foreground">{m.title}</p>}
      {codes && <p className="sr-only">Route {m.route}</p>}

      <Perforation inset="1.25rem" className="my-5" />

      <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1">
        <dt className="signage text-muted-foreground">Dates</dt>
        <dt className="signage text-right text-muted-foreground">Days</dt>
        <dd className="font-semibold">{m.startDate ? formatDateRange(m.startDate, m.endDate) : "Not set"}</dd>
        <dd className="tabular text-right font-semibold">{days || "—"}</dd>
        {m.route && !codes && (
          <>
            <dt className="signage col-span-2 mt-2 text-muted-foreground">Route</dt>
            <dd className="col-span-2 font-semibold">{m.route}</dd>
          </>
        )}
      </dl>
      {!!m.tags?.length && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tags">
          {m.tags.map((t) => (
            <li key={t} className="rounded-full bg-muted px-2.5 py-0.5 text-sm">
              {t}
            </li>
          ))}
        </ul>
      )}
      <span className="mt-auto flex items-center gap-1 pt-5 text-sm font-semibold">
        Open itinerary <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </li>
  );
}

const FLAP_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function reducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * One split-flap tile. On first show (and whenever its letter changes) it
 * flips through random letters, then lands on `ch`. `delay` staggers tiles
 * so a row settles left to right. With reduced motion it just shows `ch`.
 */
function FlapTile({ ch, delay }: { ch: string; delay: number }) {
  const [shown, setShown] = useState(() => (reducedMotion() ? ch : " "));
  const [flip, setFlip] = useState(0);

  useEffect(() => {
    if (reducedMotion()) {
      setShown(ch);
      return;
    }
    let step = 0;
    const steps = 6 + Math.floor(Math.random() * 4);
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      step++;
      setShown(step >= steps ? ch : FLAP_CHARS[Math.floor(Math.random() * FLAP_CHARS.length)]);
      setFlip((f) => f + 1);
      if (step < steps) timer = setTimeout(tick, 65);
    };
    timer = setTimeout(tick, delay);
    return () => clearTimeout(timer);
  }, [ch, delay]);

  return (
    <span className="relative flex h-[26px] w-[18px] items-center justify-center overflow-hidden rounded-[3px] bg-[#26262a] text-sm font-bold [perspective:80px]">
      <span key={flip} className={cn("block", flip > 0 && "flap")}>
        {shown}
      </span>
      {/* The hinge line across the middle of the tile */}
      <span aria-hidden className="absolute inset-x-0 top-[12.5px] h-px bg-[#0b0b0c]" />
    </span>
  );
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const BOARD_COLS = "grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-3 sm:grid-cols-[5rem_minmax(0,1fr)_9.5rem_7rem]";

/** "MNL KHH" for the flap tiles, or the destination's first word. Always 7 tiles. */
function routeTiles(m: TripSummary["meta"]): string[] {
  const codes = parseRoute(m.route);
  const text = codes ? `${codes[0]} ${codes[1]}` : (m.destination || m.title || "").split(",")[0].toUpperCase();
  return (text + "       ").slice(0, 7).split("");
}

function boardStatus(m: TripSummary["meta"]): { text: string; tone: string } {
  const phase = tripPhase(m);
  if (phase === "past") return { text: "Arrived", tone: "text-[#a3a3a8]" };
  if (phase === "live") return { text: "Now", tone: "text-[#4ccf83]" };
  const d = daysUntil(m);
  return { text: d === null ? "Planned" : `${d} ${d === 1 ? "day" : "days"}`, tone: "text-[#f0b44c]" };
}

/**
 * The board is always this many rows tall, whatever the number of trips:
 * open slots are blank flap tiles, and with more trips the last row becomes
 * a "+N more" link.
 */
const BOARD_ROWS = 4;

/**
 * Departures board: upcoming and live trips, soonest first. Past trips have
 * their own list below, so they don't take rows here.
 * The board is always dark, like a real one; in light mode it is near-black,
 * in dark mode it is a card with an edge. Its colours are fixed for that.
 */
function DepartureBoard({ trips, loading }: { trips: TripSummary[]; loading: boolean }) {
  const now = new Date();
  const today = now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const overflow = trips.length > BOARD_ROWS;
  const shown = trips.slice(0, overflow ? BOARD_ROWS - 1 : BOARD_ROWS);
  const more = trips.length - shown.length;
  const blanks = BOARD_ROWS - shown.length - (more > 0 ? 1 : 0) - (trips.length === 0 ? 1 : 0);
  return (
    <section
      aria-labelledby="h-board"
      className="min-w-0 flex-[1.4_1_32rem] rounded-2xl border border-[#111] bg-[#111] px-4 pt-5 pb-2 text-[#f4f4f5] shadow-[0_24px_48px_-24px_rgba(0,0,0,0.45)] sm:px-6 dark:border-border dark:bg-card"
    >
      <div className="flex items-center justify-between border-b border-[#2c2c30] pb-3.5">
        <h2 id="h-board" className="signage flex items-center gap-2.5 text-[0.8125rem]">
          <Plane className="size-[18px] text-[#f0b44c]" aria-hidden />
          Departures
        </h2>
        <span className="tabular text-sm text-[#a3a3a8]">{today}</span>
      </div>
      <div className={cn(BOARD_COLS, "signage pt-3 pb-1.5 text-[0.6875rem] text-[#a3a3a8]")} aria-hidden>
        <span>Date</span>
        <span>Destination</span>
        <span className="hidden sm:block">Route</span>
        <span className="text-right">Status</span>
      </div>
      {loading ? (
        <div aria-busy="true" aria-label="Loading trips">
          {Array.from({ length: BOARD_ROWS }, (_, i) => (
            <div key={i} className="flex min-h-14 items-center border-t border-[#26262a]">
              <span className="h-4 w-2/3 animate-pulse rounded bg-[#26262a]" />
            </div>
          ))}
        </div>
      ) : (
        <ul>
          {trips.length === 0 && (
            <li className="flex min-h-14 items-center border-t border-[#26262a] text-[#a3a3a8]">No departures scheduled. Plan a trip and it will show up here.</li>
          )}
          {shown.map((t, row) => {
            const m = t.meta;
            const past = tripPhase(m) === "past";
            const s = boardStatus(m);
            const start = m.startDate ? parseISODate(m.startDate) : null;
            // City only, like a real board: "Kaohsiung, Taiwan" → "Kaohsiung".
            const name = (m.destination || m.title || "Untitled trip").split(",")[0];
            return (
              <li
                key={t.id}
                className="animate-in fill-mode-both fade-in slide-in-from-top-1 border-t border-[#26262a] duration-500"
                style={{ animationDelay: `${row * 120}ms` }}
              >
                <a
                  href={`app/?id=${encodeURIComponent(t.id)}`}
                  className={cn(
                    BOARD_COLS,
                    "-mx-2 min-h-14 items-center rounded-md px-2 transition-colors outline-none hover:bg-white/5 focus-visible:ring-[3px] focus-visible:ring-white/50",
                    past ? "text-[#a3a3a8]" : "text-[#f4f4f5]",
                  )}
                >
                  <span className="tabular font-bold">{start ? `${MONTHS[start.getMonth()]} ${String(start.getDate()).padStart(2, "0")}` : "—"}</span>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: LINE_HEX_DARK[lineForId(t.id) - 1] }} />
                    <span className="truncate text-[1.0625rem] font-bold">{name}</span>
                  </span>
                  <span className="hidden gap-[3px] sm:flex" aria-hidden>
                    {routeTiles(m).map((ch, i) => (
                      <FlapTile key={i} ch={ch} delay={row * 180 + i * 70} />
                    ))}
                  </span>
                  {m.route && <span className="sr-only">Route {m.route}</span>}
                  <span className={cn("signage text-right text-[0.8125rem] tracking-[0.06em]", s.tone)}>{s.text}</span>
                </a>
              </li>
            );
          })}
          {more > 0 && (
            <li className="border-t border-[#26262a]">
              <a
                href="#h-current"
                className="-mx-2 flex min-h-14 items-center justify-between rounded-md px-2 font-semibold text-[#a3a3a8] transition-colors outline-none hover:bg-white/5 hover:text-[#f4f4f5] focus-visible:ring-[3px] focus-visible:ring-white/50"
              >
                +{more} more upcoming
                <ChevronRight className="size-4" aria-hidden />
              </a>
            </li>
          )}
          {Array.from({ length: blanks }, (_, i) => {
            // A light sweeps each open slot left to right, one row after another.
            const sweep = (col: number) => ({ animationDelay: `${i * 220 + col * 70}ms` });
            return (
              <li key={`blank-${i}`} aria-hidden className={cn(BOARD_COLS, "min-h-14 items-center border-t border-[#26262a]")}>
                <span className="board-idle h-[26px] w-12 rounded-[3px]" style={sweep(0)} />
                <span className="board-idle h-[26px] w-28 rounded-[3px]" style={sweep(1)} />
                <span className="hidden gap-[3px] sm:flex">
                  {Array.from({ length: 7 }, (_, j) => (
                    <span key={j} className="board-idle h-[26px] w-[18px] rounded-[3px]" style={sweep(3 + j)} />
                  ))}
                </span>
                <span className="board-idle ml-auto h-[26px] w-14 rounded-[3px]" style={sweep(11)} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** A past trip as one compact row: code bubble, name, dates. */
function PastRow({ trip, onDelete }: { trip: TripSummary; onDelete?: () => void }) {
  const m = trip.meta;
  const codes = parseRoute(m.route);
  const days = trip.dayCount || m.daysCount || 0;
  const name = m.destination || m.title || "Untitled trip";
  return (
    <li className="group relative flex min-h-16 items-center gap-3.5 px-4 py-2.5 focus-within:bg-accent/50 hover:bg-accent/50">
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-extrabold">
        {codes ? codes[1] : m.coverEmoji || <Plane className="size-4" />}
      </span>
      <span className="min-w-0 flex-1">
        <a href={`app/?id=${encodeURIComponent(trip.id)}`} className="block font-bold break-words outline-none after:absolute after:inset-0">
          {name}
        </a>
        <span className="block text-sm text-muted-foreground">
          {m.startDate ? formatDateRange(m.startDate, m.endDate) : "No dates"}
          {days ? ` · ${days} ${days === 1 ? "day" : "days"}` : ""}
        </span>
      </span>
      {onDelete && (
        <Button
          variant="ghost"
          size="icon"
          className="relative z-10 size-10 text-muted-foreground hover:text-destructive"
          aria-label={`Delete ${m.title || name}`}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      )}
      <ChevronRight className="size-[18px] shrink-0 text-muted-foreground" aria-hidden />
    </li>
  );
}

function CreateForm({ onClose, create }: { onClose: () => void; create: ReturnType<typeof useTrips>["createTrip"] }) {
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [coverEmoji, setEmoji] = useState("");
  const [startDate, setStart] = useState("");
  const [endDate, setEnd] = useState("");
  const [tags, setTags] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = {
    title: !title.trim() ? "Give the trip a name" : "",
    destination: !destination.trim() ? "Enter where you're going" : "",
    end: startDate && endDate && endDate < startDate ? "Must be on or after the start date" : "",
  };

  const submit = async () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    try {
      const id = await create({
        title: title.trim(),
        destination: destination.trim(),
        coverEmoji: coverEmoji.trim(),
        startDate,
        endDate,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      });
      location.href = "app/?id=" + encodeURIComponent(id);
    } catch (e) {
      setSaving(false);
      toast.error("Couldn't create the itinerary", { description: e instanceof Error ? e.message : String(e) });
    }
  };

  return (
    <FormSheet
      open
      onOpenChange={(o) => !o && !saving && onClose()}
      title="New itinerary"
      description="Days are created from your dates, with a starter packing list and budget."
      submitLabel={saving ? "Creating…" : "Create itinerary"}
      submitting={saving}
      onSubmit={submit}
    >
      <Field label="Trip name" error={tried ? errors.title : ""}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tokyo Trip" autoFocus />
      </Field>
      <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-3">
        <Field label="Destination" error={tried ? errors.destination : ""}>
          <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Tokyo, Japan" />
        </Field>
        <Field label="Emoji" optional>
          <Input value={coverEmoji} onChange={(e) => setEmoji(e.target.value)} placeholder="✈️" maxLength={4} className="text-center text-lg" />
        </Field>
      </div>
      <FieldRow>
        <Field label="Start date" optional>
          <Input type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="End date" optional error={tried ? errors.end : ""}>
          <Input type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEnd(e.target.value)} />
        </Field>
      </FieldRow>
      <Field label="Tags" optional hint="Separate with commas, e.g. Temples, Sushi, Anime">
        <Input value={tags} onChange={(e) => setTags(e.target.value)} />
      </Field>
    </FormSheet>
  );
}

export function LandingApp() {
  const { status, error, trips, connectWith, createTrip, deleteTrip } = useTrips();
  const confirm = useConfirm();
  const [creating, setCreating] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [bannerHidden, setBannerHidden] = useState(false);

  // Without a database (or if it fails), show the Kaohsiung sample like before.
  const fallback: TripSummary[] = [{ id: KAOHSIUNG_ID, meta: KAOHSIUNG_META, dayCount: 5 }];
  const list = status === "ready" ? trips : status === "no-config" || status === "error" ? fallback : [];
  const canEdit = status === "ready";
  // Soonest first; trips without a start date go last.
  const current = list
    .filter((t) => tripPhase(t.meta) !== "past")
    .sort((a, b) => (a.meta.startDate || "9999").localeCompare(b.meta.startDate || "9999"));
  // Most recent first.
  const past = list
    .filter((t) => tripPhase(t.meta) === "past")
    .sort((a, b) => (b.meta.startDate || "").localeCompare(a.meta.startDate || ""));

  const remove = async (t: TripSummary) => {
    const name = t.meta.title || t.meta.destination || "this trip";
    const ok = await confirm({
      title: `Delete ${name}?`,
      description: "The whole itinerary, packing list, budget, places, notes and bookings will be deleted for everyone. This can't be undone.",
      confirmLabel: "Delete itinerary",
      destructive: true,
    });
    if (!ok) return;
    deleteTrip(t.id)
      .then(() => toast.success(`Deleted ${name}`))
      .catch((e: Error) => toast.error("Couldn't delete", { description: e.message }));
  };

  const newTile = canEdit && (
    <li>
      <button
        type="button"
        onClick={() => setCreating(true)}
        className="flex h-full min-h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-background/60 p-5 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-muted">
          <Plus className="size-6" aria-hidden />
        </span>
        <span className="font-semibold text-foreground">New itinerary</span>
        <span className="text-sm">Plan your next trip</span>
      </button>
    </li>
  );

  return (
    // Faint dot grid behind everything, like a terminal floor plan.
    <div className="bg-dots min-h-svh pb-16">
      <header className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <span className="flex items-center gap-2 font-bold tracking-tight">
          {/* The site mark: a plane taking off along a dotted route (same as the tab icon) */}
          <svg aria-hidden viewBox="6 12 52 42" className="h-6 w-7.5">
            <path d="M8 52C18 50 24 44 28 38" fill="none" stroke="var(--trip)" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="1 7" />
            <path
              transform="translate(26 14) scale(1.25)"
              fill="currentColor"
              d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"
            />
          </svg>
          Itineraries
        </span>
        <ThemeMenu />
      </header>

      <main className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-8 pt-8 pb-10 sm:pt-12 sm:pb-14">
          <div className="min-w-0 flex-[1_1_20rem]">
            <p className="signage mb-4 text-muted-foreground">Terminal · All trips</p>
            <h1 className="text-[2.75rem] leading-[1] font-extrabold tracking-tighter sm:text-7xl">Where to next?</h1>
            <p className="mt-4 max-w-sm text-lg text-muted-foreground">Day-by-day plans, packing lists and budgets for every trip.</p>
            {canEdit && (
              <Button onClick={() => setCreating(true)} className="mt-7 h-12 px-5 text-base font-bold">
                <Plus className="size-[18px]" aria-hidden /> New itinerary
              </Button>
            )}
          </div>
          <DepartureBoard trips={current} loading={status === "loading"} />
        </div>

        {status === "no-config" && !bannerHidden && (
          <div className="mb-8 flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
              <Database className="size-5" aria-hidden />
            </span>
            <p className="flex-1 text-sm">
              <span className="font-semibold">Connect your database</span> to create trips and sync them between devices.
            </p>
            <div className="flex gap-2">
              <Button onClick={() => setConnectOpen(true)} className="h-10">
                Connect Firebase
              </Button>
              <Button variant="ghost" size="icon" className="size-10" aria-label="Dismiss" onClick={() => setBannerHidden(true)}>
                <X />
              </Button>
            </div>
          </div>
        )}

        {status === "error" && (
          <div role="alert" className="mb-8 flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
            <p>
              <span className="font-semibold">Couldn't load your trips.</span> {error} Showing the sample trip instead.
            </p>
          </div>
        )}

        {status === "loading" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading trips">
            {[0, 1].map((i) => (
              <div key={i} className="rounded-xl border bg-card p-5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-3 h-8 w-3/4" />
                <Skeleton className="mt-5 h-4 w-1/2" />
                <Skeleton className="mt-3 h-6 w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-start gap-x-10 gap-y-10">
            {(current.length > 0 || canEdit) && (
              <section aria-labelledby="h-current" className="min-w-0 flex-[999_1_32rem]">
                <h2 id="h-current" className="signage mb-3 scroll-mt-6 text-muted-foreground">
                  {current.length ? "Upcoming trips" : "Plan a trip"}
                </h2>
                <ul className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", !past.length && "lg:grid-cols-3")}>
                  {current.map((t) => (
                    <TripCard key={t.id} trip={t} onDelete={canEdit ? () => remove(t) : undefined} />
                  ))}
                  {newTile}
                </ul>
              </section>
            )}
            {past.length > 0 && (
              <section aria-labelledby="h-past" className="min-w-0 flex-[1_1_18rem]">
                <h2 id="h-past" className="signage mb-3 text-muted-foreground">
                  Past trips
                </h2>
                <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                  {past.map((t) => (
                    <PastRow key={t.id} trip={t} onDelete={canEdit ? () => remove(t) : undefined} />
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </main>

      {creating && <CreateForm onClose={() => setCreating(false)} create={createTrip} />}

      <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Connect Firebase</DialogTitle>
            <DialogDescription>Your trips sync across devices through your Firebase Realtime Database.</DialogDescription>
          </DialogHeader>
          <FirebaseForm
            initial={DEFAULT_FB_FORM}
            submitLabel="Connect and load trips"
            onConnect={(c) => {
              setConnectOpen(false);
              connectWith(c);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
