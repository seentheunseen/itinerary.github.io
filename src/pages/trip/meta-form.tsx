// Edit trip details (title, destination, dates). Same fields as the old modal.
import { useState } from "react";
import { Field, FieldRow } from "@/components/field";
import { FormSheet } from "@/components/form-sheet";
import { Input } from "@/components/ui/input";
import { useTripApi } from "./trip-context";

export function MetaForm({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { meta, updateMeta } = useTripApi();
  const [title, setTitle] = useState(meta.title ?? "");
  const [destination, setDestination] = useState(meta.destination ?? "");
  const [startDate, setStart] = useState(meta.startDate ?? "");
  const [endDate, setEnd] = useState(meta.endDate ?? "");
  const [tried, setTried] = useState(false);

  const endError = startDate && endDate && endDate < startDate ? "End date must be on or after the start date" : "";

  const submit = () => {
    setTried(true);
    if (endError) return;
    updateMeta({ title: title.trim(), destination: destination.trim(), startDate, endDate });
    onOpenChange(false);
  };

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Trip details" submitLabel="Save trip details" onSubmit={submit}>
      <Field label="Trip title">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Kaohsiung Trip" />
      </Field>
      <Field label="Destination" hint="Used to find places on the map, e.g. “Kaohsiung, Taiwan”">
        <Input value={destination} onChange={(e) => setDestination(e.target.value)} />
      </Field>
      <FieldRow>
        <Field label="Start date">
          <Input type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="End date" error={tried ? endError : ""}>
          <Input type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEnd(e.target.value)} />
        </Field>
      </FieldRow>
    </FormSheet>
  );
}
