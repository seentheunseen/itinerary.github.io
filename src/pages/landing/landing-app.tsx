// Trip list: every itinerary in the database, plus creating and deleting.
import { useState } from "react";
import { ArrowRight, Database, Plane, Plus, Trash2, TriangleAlert, X } from "lucide-react";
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
import { countdown, formatDateRange, parseRoute, tripPhase, type TripPhase } from "@/lib/format";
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
  const past = list.filter((t) => tripPhase(t.meta) === "past");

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

  const grid = (items: TripSummary[], withNew: boolean) => (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {items.map((t) => (
        <TripCard key={t.id} trip={t} onDelete={canEdit ? () => remove(t) : undefined} />
      ))}
      {withNew && canEdit && (
        <li>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex h-full min-h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input p-5 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Plus className="size-6" aria-hidden />
            </span>
            <span className="font-semibold text-foreground">New itinerary</span>
            <span className="text-sm">Plan your next trip</span>
          </button>
        </li>
      )}
    </ul>
  );

  return (
    <div className="min-h-svh pb-16">
      <header className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <span className="flex items-center gap-2 font-bold tracking-tight">
          <span aria-hidden className="flex size-5 items-center justify-center rounded-full border-[3px] border-foreground" />
          Itineraries
        </span>
        <ThemeMenu />
      </header>

      <main className="mx-auto max-w-5xl px-4">
        <div className="pt-8 pb-8 sm:pt-14">
          <h1 className="text-[2.75rem] leading-[1] font-extrabold tracking-tighter sm:text-7xl">Where to next?</h1>
          <p className="mt-4 text-lg text-muted-foreground">Day-by-day plans, packing lists and budgets for every trip.</p>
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
              <div key={i} className="rounded-xl border p-5">
                <div className="flex gap-3">
                  <Skeleton className="size-12 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="mt-2 h-6 w-3/4" />
                  </div>
                </div>
                <Skeleton className="mt-5 h-4 w-1/2" />
                <Skeleton className="mt-3 h-6 w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {(current.length > 0 || canEdit) && (
              <section aria-labelledby="h-current" className="mb-10">
                <h2 id="h-current" className="signage mb-3 text-muted-foreground">
                  {current.length ? "Upcoming trips" : "Plan a trip"}
                </h2>
                {grid(current, true)}
              </section>
            )}
            {past.length > 0 && (
              <section aria-labelledby="h-past">
                <h2 id="h-past" className="signage mb-3 text-muted-foreground">
                  Past trips
                </h2>
                {grid(past, false)}
              </section>
            )}
          </>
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
