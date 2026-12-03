import { useState } from "react";
import { NotebookPen, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Field } from "@/components/field";
import { FormSheet } from "@/components/form-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { uid } from "@/lib/format";
import type { Note } from "@/lib/types";
import { useTripApi } from "../trip-context";
import { ItemMenu, SectionHeader } from "./common";

export function Notes({ print = false }: { print?: boolean }) {
  const { data, update } = useTripApi();
  const [form, setForm] = useState<{ note?: Note } | null>(null);

  const remove = (n: Note) => {
    const index = data.notes.findIndex((x) => x.id === n.id);
    update((d) => ({ ...d, notes: d.notes.filter((x) => x.id !== n.id) }), {
      undo: {
        message: `Deleted “${n.title || "note"}”`,
        apply: (d) => {
          const notes = [...d.notes];
          notes.splice(Math.min(index, notes.length), 0, n);
          return { ...d, notes };
        },
      },
    });
  };

  return (
    <>
      <SectionHeader
        title="Notes"
        action={
          !print && (
            <Button onClick={() => setForm({})} className="h-10 sm:h-9">
              <Plus aria-hidden /> Add note
            </Button>
          )
        }
      />
      {data.notes.length === 0 ? (
        <EmptyState icon={NotebookPen} title="No notes yet">
          Jot down tips, reminders, addresses or anything worth remembering.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {data.notes.map((n) => (
            <li key={n.id} className="relative flex flex-col overflow-hidden rounded-xl border bg-card p-4 pl-5 break-inside-avoid">
              <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-[var(--trip)]" />
              <div className="flex items-start gap-3">
                {n.icon && (
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-trip-soft text-lg" aria-hidden>
                    {n.icon}
                  </span>
                )}
                <h3 className="min-w-0 flex-1 pt-1.5 text-lg leading-snug font-bold break-words">{n.title || "Untitled"}</h3>
                <ItemMenu label={n.title || "note"} onEdit={() => setForm({ note: n })} onDelete={() => remove(n)} />
              </div>
              {n.text && <p className="mt-2 text-sm break-words whitespace-pre-wrap text-muted-foreground">{n.text}</p>}
            </li>
          ))}
        </ul>
      )}
      {form && <NoteForm note={form.note} onClose={() => setForm(null)} />}
    </>
  );
}

function NoteForm({ note, onClose }: { note?: Note; onClose: () => void }) {
  const { update } = useTripApi();
  const [icon, setIcon] = useState(note?.icon ?? "📝");
  const [title, setTitle] = useState(note?.title ?? "");
  const [text, setText] = useState(note?.text ?? "");
  const [tried, setTried] = useState(false);
  const error = !title.trim() && !text.trim() ? "Add a title or some text" : "";

  const submit = () => {
    setTried(true);
    if (error) return;
    const fields = { icon: icon.trim(), title: title.trim(), text: text.trim() };
    if (note) update((d) => ({ ...d, notes: d.notes.map((n) => (n.id !== note.id ? n : { ...n, ...fields })) }));
    else update((d) => ({ ...d, notes: [...d.notes, { id: "n" + uid(), ...fields }] }));
    onClose();
  };

  return (
    <FormSheet open onOpenChange={(o) => !o && onClose()} title={note ? "Edit note" : "Add note"} submitLabel={note ? "Save note" : "Add note"} onSubmit={submit}>
      <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3">
        <Field label="Emoji" optional>
          <Input value={icon} onChange={(e) => setIcon(e.target.value)} maxLength={4} className="text-center text-lg" />
        </Field>
        <Field label="Title" error={tried ? error : ""}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Getting around" autoFocus={!note} />
        </Field>
      </div>
      <Field label="Note">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="MRT covers most spots; take a taxi to Fo Guang Shan." />
      </Field>
    </FormSheet>
  );
}
