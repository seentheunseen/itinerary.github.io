// Itinerary: each day is a transit line, each stop a station.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { closestCenter, DndContext, MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, CalendarPlus, Check, GripVertical, Plus, Route } from "lucide-react";
import { useConfirm } from "@/components/confirm";
import { EmptyState } from "@/components/empty-state";
import { Field, FieldRow } from "@/components/field";
import { FormSheet } from "@/components/form-sheet";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { isoToDisplayDate, num, peso, shortDate, suggestNextDate, todayDayIndex, uid } from "@/lib/format";
import { LINE_HEX, LINE_NAMES, lineOf, lineVar } from "@/lib/lines";
import { dayRouteUrl } from "@/lib/maps";
import type { Day, Stop } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useDayRequests } from "../goto-day";
import { useTripApi } from "../trip-context";
import { AddRow, ItemMenu, SectionHeader } from "./common";

type StopFormState = { dayId: number; stop?: Stop } | null;
type DayFormState = { day?: Day } | null;

export function Itinerary({ print = false }: { print?: boolean }) {
  const { data, meta, update } = useTripApi();
  const confirm = useConfirm();
  const [filter, setFilter] = useState<number | null>(null);
  const [stopForm, setStopForm] = useState<StopFormState>(null);
  const [dayForm, setDayForm] = useState<DayFormState>(null);
  const today = todayDayIndex(meta, data.days.length);

  // Route map station tapped: show all days, then bring that day into view.
  useDayRequests((id) => {
    setFilter(null);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const card = document.getElementById(`day-card-${id}`);
        if (!card) return;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        document.getElementById(`day-${id}`)?.focus({ preventScroll: true });
      }),
    );
  });

  const deleteDay = async (day: Day, index: number) => {
    const ok = await confirm({
      title: `Delete Day ${index + 1}?`,
      description:
        day.stops.length > 0
          ? `“${day.theme}” and its ${day.stops.length} ${day.stops.length === 1 ? "stop" : "stops"} will be removed.`
          : `“${day.theme}” will be removed.`,
      confirmLabel: "Delete day",
      destructive: true,
    });
    if (!ok) return;
    if (filter === day.id) setFilter(null);
    update((d) => ({ ...d, days: d.days.filter((x) => x.id !== day.id) }), {
      undo: {
        message: `Deleted Day ${index + 1}`,
        apply: (d) => {
          const days = [...d.days];
          days.splice(Math.min(index, days.length), 0, day);
          return { ...d, days };
        },
      },
    });
  };

  if (data.days.length === 0) {
    return (
      <>
        <SectionHeader title="Itinerary" />
        <EmptyState
          icon={CalendarPlus}
          title="No days yet"
          action={
            <Button onClick={() => setDayForm({})} size="lg">
              <Plus /> Add the first day
            </Button>
          }
        >
          Add a day, then the places you'll visit. Each day becomes its own line.
        </EmptyState>
        {dayForm && <DayForm state={dayForm} onClose={() => setDayForm(null)} />}
      </>
    );
  }

  const visible = !print && filter ? data.days.filter((d) => d.id === filter) : data.days;
  const totalStops = data.days.reduce((s, d) => s + d.stops.length, 0);
  const doneStops = data.days.reduce((s, d) => s + d.stops.filter((x) => x.checked).length, 0);

  return (
    <>
      <SectionHeader
        title="Itinerary"
        meta={`${data.days.length} ${data.days.length === 1 ? "day" : "days"} · ${doneStops} of ${totalStops} stops done`}
      />

      {/* Day filter: one chip per line */}
      {!print && (
        <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label="Show day">
          <FilterChip active={filter === null} onClick={() => setFilter(null)}>
            All days
          </FilterChip>
          {data.days.map((d, i) => {
            const line = lineOf(d, i);
            return (
              <FilterChip key={d.id} active={filter === d.id} onClick={() => setFilter(filter === d.id ? null : d.id)} line={line}>
                <span
                  className="flex size-5 items-center justify-center rounded-full text-[11px] font-bold text-white dark:text-[#111]"
                  style={{ background: lineVar(line) }}
                  aria-hidden
                >
                  {i + 1}
                </span>
                <span className="sr-only">Day {i + 1}, </span>
                {shortDate(d.date)}
                {i === today && <span className="text-xs font-semibold text-success">Today</span>}
              </FilterChip>
            );
          })}
        </div>
      )}

      <div className="grid gap-6">
        {visible.map((day) => {
          const index = data.days.indexOf(day);
          return (
            <DayCard
              key={day.id}
              day={day}
              index={index}
              isToday={index === today}
              print={print}
              onAddStop={() => setStopForm({ dayId: day.id })}
              onEditStop={(stop) => setStopForm({ dayId: day.id, stop })}
              onEditDay={() => setDayForm({ day })}
              onDeleteDay={() => deleteDay(day, index)}
            />
          );
        })}
      </div>

      {!print && (
        <div className="mt-6">
          <AddRow onClick={() => setDayForm({})}>
            <Plus className="size-4" aria-hidden /> Add day
          </AddRow>
        </div>
      )}

      {stopForm && <StopForm state={stopForm} onClose={() => setStopForm(null)} />}
      {dayForm && <DayForm state={dayForm} onClose={() => setDayForm(null)} />}
    </>
  );
}

function FilterChip({ active, onClick, line, children }: { active: boolean; onClick: () => void; line?: number; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative flex h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors",
        "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        active ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:bg-accent",
      )}
      style={active && line ? { background: lineVar(line), borderColor: lineVar(line) } : undefined}
    >
      {children}
    </button>
  );
}

interface DayCardProps {
  day: Day;
  index: number;
  isToday: boolean;
  print: boolean;
  onAddStop: () => void;
  onEditStop: (s: Stop) => void;
  onEditDay: () => void;
  onDeleteDay: () => void;
}

function DayCard({ day, index, isToday, print, onAddStop, onEditStop, onEditDay, onDeleteDay }: DayCardProps) {
  const { meta, update } = useTripApi();
  const line = lineOf(day, index);
  const cost = day.stops.reduce((s, x) => s + num(x.cost), 0);
  const route = dayRouteUrl(day, meta);
  // Drag a stop by its row: with a mouse, move 4px; on touch, press and hold
  // (so normal scrolling still works). Keyboard and screen-reader users
  // reorder with Move up / Move down in each stop's menu.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );

  const move = (stopId: string, toIndexOf: (from: number) => number) =>
    update((d) => ({
      ...d,
      days: d.days.map((x) => {
        if (x.id !== day.id) return x;
        const from = x.stops.findIndex((s) => s.id === stopId);
        const to = toIndexOf(from);
        return from < 0 || to < 0 || to >= x.stops.length || to === from ? x : { ...x, stops: arrayMove(x.stops, from, to) };
      }),
    }));

  // Draw the line the first time the card scrolls into view.
  const ref = useRef<HTMLElement>(null);
  const [drawn, setDrawn] = useState(print);
  useEffect(() => {
    if (drawn || !ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setDrawn(true), { rootMargin: "0px 0px -15% 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [drawn]);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const target = day.stops.findIndex((s) => s.id === over.id);
    move(String(active.id), () => target);
  };

  return (
    <section
      ref={ref}
      id={`day-card-${day.id}`}
      data-drawn={drawn}
      className="relative scroll-mt-20 rounded-xl border bg-card p-3 break-inside-avoid sm:scroll-mt-32 sm:p-5"
      style={{ "--day": lineVar(line) } as CSSProperties}
      aria-labelledby={`day-${day.id}`}
    >
      <header className="mb-4 flex items-start gap-3">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-base font-bold text-white dark:text-[#111]"
          style={{ background: "var(--day)" }}
          aria-hidden
        >
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="signage text-muted-foreground">
            Day {index + 1} · {day.date}
            {isToday && <span className="ml-2 rounded-full bg-success px-1.5 py-0.5 text-success-foreground">Today</span>}
          </p>
          <h3 id={`day-${day.id}`} tabIndex={-1} className="mt-0.5 text-lg leading-snug font-bold outline-none sm:text-xl">
            {day.theme}
          </h3>
          {cost > 0 && <p className="tabular text-sm text-muted-foreground">{peso(cost)} planned</p>}
        </div>
        {route && (
          <Button asChild variant="outline" size="sm" className="size-10 shrink-0 p-0 sm:h-9 sm:w-auto sm:px-3 print:hidden">
            <a href={route} target="_blank" rel="noreferrer">
              <Route aria-hidden /> <span className="max-sm:sr-only">Route</span>
            </a>
          </Button>
        )}
        <ItemMenu
          label={`Day ${index + 1}`}
          onEdit={onEditDay}
          onDelete={onDeleteDay}
          extra={
            <DropdownMenuItem onSelect={onAddStop}>
              <Plus /> Add stop
            </DropdownMenuItem>
          }
        />
      </header>

      {day.stops.length === 0 ? (
        <p className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">No stops on this day yet.</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[restrictToVerticalAxis, restrictToParentElement]}>
          <SortableContext items={day.stops.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <ol>
              {day.stops.map((s, i) => (
                <StopRow
                  key={s.id}
                  index={i}
                  day={day}
                  stop={s}
                  first={i === 0}
                  last={i === day.stops.length - 1}
                  print={print}
                  onEdit={() => onEditStop(s)}
                  onMove={(dir) => move(s.id, (from) => from + dir)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}

      {!print && (
        <Button variant="ghost" onClick={onAddStop} className="mt-2 h-10 w-full justify-start gap-2 pl-[5.75rem] text-muted-foreground sm:pl-[7.25rem]">
          <Plus aria-hidden /> Add stop
        </Button>
      )}
    </section>
  );
}

interface StopRowProps {
  index: number;
  day: Day;
  stop: Stop;
  first: boolean;
  last: boolean;
  print: boolean;
  onEdit: () => void;
  onMove: (dir: -1 | 1) => void;
}

function StopRow({ index, day, stop, first, last, print, onEdit, onMove }: StopRowProps) {
  const { update } = useTripApi();
  const [pop, setPop] = useState(false);
  // The whole row is the drag source for mouse and touch. dnd-kit's ARIA
  // attributes (keyboard drag instructions) are left off: keyboard and
  // screen-reader users reorder with Move up / Move down instead.
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: stop.id });

  const toggle = () => {
    if (!stop.checked) setPop(true);
    update((d) => ({
      ...d,
      days: d.days.map((x) => (x.id !== day.id ? x : { ...x, stops: x.stops.map((s) => (s.id !== stop.id ? s : { ...s, checked: !s.checked })) })),
    }));
  };

  const remove = () => {
    const index = day.stops.findIndex((s) => s.id === stop.id);
    update((d) => ({ ...d, days: d.days.map((x) => (x.id !== day.id ? x : { ...x, stops: x.stops.filter((s) => s.id !== stop.id) })) }), {
      undo: {
        message: `Removed ${stop.place || "stop"}`,
        apply: (d) => ({
          ...d,
          days: d.days.map((x) => {
            if (x.id !== day.id) return x;
            const stops = [...x.stops];
            stops.splice(Math.min(index, stops.length), 0, stop);
            return { ...x, stops };
          }),
        }),
      },
    });
  };

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...(print ? {} : listeners)}
      className={cn(
        "group/stop relative grid grid-cols-[3.25rem_2.5rem_minmax(0,1fr)_auto] items-start select-none sm:grid-cols-[4.75rem_2.5rem_minmax(0,1fr)_auto] sm:select-auto",
        isDragging && "z-10 rounded-lg bg-card shadow-lg ring-1 ring-border",
      )}
    >
      <span className="tabular pt-2.5 pr-1 text-right text-[13px] leading-tight font-bold break-words sm:text-sm">{stop.time}</span>

      {/* Rail and station */}
      <span className="relative flex h-full justify-center">
        <span
          aria-hidden
          style={{ "--i": index } as CSSProperties}
          className={cn("rail absolute w-1 bg-[var(--day)]", first ? "top-5" : "top-0", last ? "h-5" : "bottom-0", first && last && "hidden")}
        />
        <button
          type="button"
          onClick={toggle}
          role="checkbox"
          aria-checked={stop.checked}
          aria-label={`${stop.place || "Stop"}: mark as ${stop.checked ? "not done" : "done"}`}
          disabled={print}
          className="relative z-[1] flex size-10 items-center justify-center rounded-full focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded-full border-[3px] border-[var(--day)] bg-card transition-colors",
              stop.checked && "bg-[var(--day)]",
              pop && "station-pop",
            )}
            onAnimationEnd={() => setPop(false)}
          >
            {stop.checked && <Check className="size-3 text-white dark:text-[#111]" strokeWidth={4} aria-hidden />}
          </span>
        </button>
      </span>

      <button
        type="button"
        onClick={onEdit}
        disabled={print}
        className="min-w-0 rounded-md px-1 pt-2 pb-4 text-left hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label={`Edit ${stop.place || "stop"}`}
      >
        <span className={cn("block font-semibold break-words", stop.checked && "text-muted-foreground line-through")}>
          {stop.place || "Untitled stop"}
          {num(stop.cost) > 0 && <span className="tabular ml-2 text-sm font-medium text-muted-foreground">{peso(num(stop.cost))}</span>}
        </span>
        {stop.note && <span className="mt-0.5 block text-sm break-words text-muted-foreground">{stop.note}</span>}
      </button>

      <span className="flex items-center pt-0.5 print:hidden">
        <span
          aria-hidden
          title="Drag to reorder"
          className="hidden size-9 cursor-grab items-center justify-center rounded-md text-muted-foreground group-hover/stop:bg-accent active:cursor-grabbing sm:flex"
        >
          <GripVertical className="size-4" />
        </span>
        <ItemMenu
          label={stop.place || "stop"}
          onEdit={onEdit}
          onDelete={remove}
          extra={
            <>
              <DropdownMenuItem disabled={first} onSelect={() => onMove(-1)}>
                <ArrowUp /> Move up
              </DropdownMenuItem>
              <DropdownMenuItem disabled={last} onSelect={() => onMove(1)}>
                <ArrowDown /> Move down
              </DropdownMenuItem>
            </>
          }
        />
      </span>
    </li>
  );
}

function StopForm({ state, onClose }: { state: NonNullable<StopFormState>; onClose: () => void }) {
  const { update } = useTripApi();
  const s = state.stop;
  const [time, setTime] = useState(s?.time ?? "");
  const [place, setPlace] = useState(s?.place ?? "");
  const [note, setNote] = useState(s?.note ?? "");
  const [cost, setCost] = useState(s?.cost ? String(s.cost) : "");
  const [tried, setTried] = useState(false);

  const placeError = !place.trim() ? "Enter a place name" : "";
  const costError = cost && (isNaN(+cost) || +cost < 0) ? "Enter an amount of 0 or more" : "";

  const submit = () => {
    setTried(true);
    if (placeError || costError) return;
    const fields = { time: time.trim(), place: place.trim(), note: note.trim(), cost: cost ? +cost : null };
    update((d) => ({
      ...d,
      days: d.days.map((x) => {
        if (x.id !== state.dayId) return x;
        if (s) return { ...x, stops: x.stops.map((y) => (y.id !== s.id ? y : { ...y, ...fields })) };
        return { ...x, stops: [...x.stops, { id: uid(), icon: "📍", checked: false, ...fields }] };
      }),
    }));
    onClose();
  };

  return (
    <FormSheet open onOpenChange={(o) => !o && onClose()} title={s ? "Edit stop" : "Add stop"} submitLabel={s ? "Save stop" : "Add to itinerary"} onSubmit={submit}>
      <Field label="Place" error={tried ? placeError : ""}>
        <Input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Pier 2 Art Center" autoFocus={!s} />
      </Field>
      <FieldRow>
        <Field label="Time" optional>
          <Input value={time} onChange={(e) => setTime(e.target.value)} placeholder="3:00 PM" />
        </Field>
        <Field label="Cost (₱)" optional error={tried ? costError : ""}>
          <Input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="0" />
        </Field>
      </FieldRow>
      <Field label="Notes" optional>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Opening hours, how to get there, what to try" />
      </Field>
    </FormSheet>
  );
}

function LinePicker({ value, onChange }: { value: number; onChange: (line: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Line colour" className="flex flex-wrap gap-2">
      {LINE_HEX.map((_, i) => {
        const line = i + 1;
        const on = value === line;
        return (
          <button
            key={line}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={LINE_NAMES[i]}
            onClick={() => onChange(line)}
            className={cn(
              "flex size-10 items-center justify-center rounded-full ring-offset-2 ring-offset-background focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
              on && "ring-2 ring-foreground",
            )}
            style={{ background: lineVar(line) }}
          >
            {on && <Check className="size-4 text-white dark:text-[#111]" strokeWidth={3} aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

function DayForm({ state, onClose }: { state: NonNullable<DayFormState>; onClose: () => void }) {
  const { data, meta, update } = useTripApi();
  const existing = state.day;
  const index = existing ? data.days.indexOf(existing) : data.days.length;
  const [date, setDate] = useState(existing ? existing.date : suggestNextDate(meta, data.days.length));
  const [theme, setTheme] = useState(existing?.theme ?? "");
  const [line, setLine] = useState(existing ? lineOf(existing, index) : (data.days.length % LINE_HEX.length) + 1);

  const submit = () => {
    const color = LINE_HEX[line - 1];
    if (existing) {
      update((d) => ({ ...d, days: d.days.map((x) => (x.id !== existing.id ? x : { ...x, date: date.trim(), theme: theme.trim() || x.theme, color })) }));
    } else {
      const id = data.days.reduce((m, d) => Math.max(m, +d.id || 0), 0) + 1;
      update((d) => ({
        ...d,
        days: [...d.days, { id, date: isoToDisplayDate(date) || date, theme: theme.trim() || "Day", emoji: "📅", color, stops: [] }],
      }));
    }
    onClose();
  };

  return (
    <FormSheet open onOpenChange={(o) => !o && onClose()} title={existing ? `Edit Day ${index + 1}` : "Add day"} submitLabel={existing ? "Save day" : "Add day"} onSubmit={submit}>
      {existing ? (
        <Field label="Date" hint="Shown as written, e.g. “Jul 24 (Thu)”">
          <Input value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      ) : (
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      )}
      <Field label="Title">
        <Input value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="Temples, art and night market" />
      </Field>
      <div className="grid gap-2">
        <span className="text-sm font-medium">Line colour</span>
        <LinePicker value={line} onChange={setLine} />
      </div>
    </FormSheet>
  );
}

