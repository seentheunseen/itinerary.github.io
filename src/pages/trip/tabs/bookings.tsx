import { useState } from "react";
import { BedDouble, Bus, Copy, ExternalLink, Plane, Plus, Ticket, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/confirm";
import { EmptyState } from "@/components/empty-state";
import { Field, FieldRow } from "@/components/field";
import { FormSheet } from "@/components/form-sheet";
import { Perforation } from "@/components/perforation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateRange, isoToDisplayDate, uid } from "@/lib/format";
import type { Booking, BookingType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTripApi } from "../trip-context";
import { ItemMenu, SectionHeader } from "./common";

const TYPES: Record<BookingType, { label: string; icon: LucideIcon }> = {
  flight: { label: "Flight", icon: Plane },
  accommodation: { label: "Accommodation", icon: BedDouble },
  transfer: { label: "Transfer", icon: Bus },
  other: { label: "Other", icon: Ticket },
};

function dates(b: Booking) {
  if (!b.date) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(b.date) && (!b.endDate || /^\d{4}-\d{2}-\d{2}$/.test(b.endDate)))
    return b.endDate && b.endDate !== b.date ? formatDateRange(b.date, b.endDate) : formatDateRange(b.date);
  return b.date + (b.endDate ? ` → ${b.endDate}` : "");
}

export function Bookings({ print = false }: { print?: boolean }) {
  const { data, update } = useTripApi();
  const confirm = useConfirm();
  const [form, setForm] = useState<{ booking?: Booking } | null>(null);
  const sorted = [...data.bookings].sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  const remove = async (b: Booking) => {
    // Confirmation kept from before: booking references are hard to re-enter.
    const ok = await confirm({ title: "Remove this booking?", description: b.title || undefined, confirmLabel: "Remove", destructive: true });
    if (!ok) return;
    update((d) => ({ ...d, bookings: d.bookings.filter((x) => x.id !== b.id) }), {
      undo: { message: `Removed ${b.title || "booking"}`, apply: (d) => ({ ...d, bookings: [...d.bookings, b] }) },
    });
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied ${code}`);
    } catch {
      toast.error("Couldn't copy; select the code to copy it.");
    }
  };

  return (
    <>
      <SectionHeader
        title="Bookings"
        action={
          !print && (
            <Button onClick={() => setForm({})} className="h-10 sm:h-9">
              <Plus aria-hidden /> Add booking
            </Button>
          )
        }
      />
      {sorted.length === 0 ? (
        <EmptyState icon={Ticket} title="No bookings yet">
          Keep flight numbers, hotel confirmations and transfer details in one place.
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {sorted.map((b) => {
            const t = TYPES[b.type] ?? TYPES.other;
            const when = dates(b);
            return (
              <li key={b.id} className="relative rounded-xl border bg-card p-5 break-inside-avoid">
                {/* Boarding pass: what and when on top, the details below the tear line */}
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-trip-soft text-[var(--trip)]">
                    <t.icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="signage text-muted-foreground">{t.label}</p>
                    <h3 className="mt-0.5 text-lg leading-snug font-bold break-words">{b.title || "Untitled"}</h3>
                  </div>
                  <ItemMenu label={b.title || "booking"} onEdit={() => setForm({ booking: b })} onDelete={() => remove(b)} />
                </div>
                {(when || b.confirmCode) && (
                  <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
                    {when && (
                      <div>
                        <dt className="signage text-muted-foreground">{b.type === "accommodation" ? "Stay" : "Date"}</dt>
                        <dd className="mt-0.5 font-semibold">{when}</dd>
                      </div>
                    )}
                    {b.confirmCode && (
                      <div className="min-w-0">
                        <dt className="signage text-muted-foreground">Reference</dt>
                        <dd className="flex items-center gap-1">
                          <code
                            className={cn(
                              "font-mono font-bold break-all select-all",
                              b.confirmCode.length > 12 ? "text-base" : "text-xl tracking-widest",
                            )}
                          >
                            {b.confirmCode}
                          </code>
                          <Button variant="ghost" size="icon" className="size-9 print:hidden" aria-label={`Copy reference ${b.confirmCode}`} onClick={() => copy(b.confirmCode)}>
                            <Copy />
                          </Button>
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
                {(b.notes || b.bookingUrl) && (
                  <>
                    <Perforation inset="1.25rem" />
                    {b.notes && <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">{b.notes}</p>}
                    {b.bookingUrl && (
                      <Button asChild variant="link" className="mt-1 h-10 px-0 print:hidden">
                        <a href={b.bookingUrl} target="_blank" rel="noreferrer">
                          View booking <ExternalLink aria-hidden />
                        </a>
                      </Button>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {form && <BookingForm booking={form.booking} onClose={() => setForm(null)} />}
    </>
  );
}

function BookingForm({ booking, onClose }: { booking?: Booking; onClose: () => void }) {
  const { update } = useTripApi();
  const [type, setType] = useState<BookingType>(booking?.type ?? "flight");
  const [title, setTitle] = useState(booking?.title ?? "");
  const [date, setDate] = useState(booking?.date ?? "");
  const [endDate, setEndDate] = useState(booking?.endDate ?? "");
  const [confirmCode, setCode] = useState(booking?.confirmCode ?? "");
  const [notes, setNotes] = useState(booking?.notes ?? "");
  const [url, setUrl] = useState(booking?.bookingUrl ?? "");
  const [tried, setTried] = useState(false);

  const errors = {
    title: !title.trim() ? "Enter a title, e.g. the airline and route" : "",
    end: date && endDate && endDate < date ? "Must be on or after the start date" : "",
    url: url.trim() && !/^https?:\/\//.test(url.trim()) ? "Paste a full link starting with https://" : "",
  };

  const submit = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const next: Booking = {
      id: booking?.id ?? "bk" + uid(),
      type,
      title: title.trim(),
      date,
      endDate,
      confirmCode: confirmCode.trim(),
      notes: notes.trim(),
      bookingUrl: url.trim(),
    };
    if (booking) update((d) => ({ ...d, bookings: d.bookings.map((b) => (b.id !== booking.id ? b : next)) }));
    else update((d) => ({ ...d, bookings: [...d.bookings, next] }));
    onClose();
  };

  const isIso = (v: string) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v);

  return (
    <FormSheet open onOpenChange={(o) => !o && onClose()} title={booking ? "Edit booking" : "Add booking"} submitLabel={booking ? "Save booking" : "Add booking"} onSubmit={submit}>
      <Field label="Type">
        <Select value={type} onValueChange={(v) => setType(v as BookingType)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(TYPES) as BookingType[]).map((k) => {
              const T = TYPES[k];
              return (
                <SelectItem key={k} value={k}>
                  <T.icon /> {T.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Title" error={tried ? errors.title : ""}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Cebu Pacific MNL → KHH" autoFocus={!booking} />
      </Field>
      <FieldRow>
        <Field label={type === "accommodation" ? "Check-in" : "Date"} optional hint={isIso(date) ? undefined : `Saved as “${isoToDisplayDate(date)}”`}>
          <Input type={isIso(date) ? "date" : "text"} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label={type === "accommodation" ? "Check-out" : "End date"} optional error={tried ? errors.end : ""}>
          <Input type={isIso(endDate) ? "date" : "text"} value={endDate} min={date || undefined} onChange={(e) => setEndDate(e.target.value)} />
        </Field>
      </FieldRow>
      <Field label="Confirmation or reference number" optional>
        <Input value={confirmCode} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" autoCapitalize="characters" spellCheck={false} />
      </Field>
      <Field label="Notes" optional>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Terminal, seat, check-in time" />
      </Field>
      <Field label="Booking link" optional error={tried ? errors.url : ""}>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder="https://…" />
      </Field>
    </FormSheet>
  );
}
