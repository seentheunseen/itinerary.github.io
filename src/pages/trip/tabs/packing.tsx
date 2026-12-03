import { useState } from "react";
import { Luggage, Plus, RotateCcw } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Field } from "@/components/field";
import { FormSheet } from "@/components/form-sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { uid } from "@/lib/format";
import { PACK_CATEGORIES, type PackItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTripApi } from "../trip-context";
import { AddRow, ItemMenu, SectionHeader } from "./common";

const catOf = (p: PackItem) => ((PACK_CATEGORIES as readonly string[]).includes(p.category ?? "") ? p.category! : "Other");

export function Packing({ print = false }: { print?: boolean }) {
  const { data, update } = useTripApi();
  const [form, setForm] = useState<{ item?: PackItem } | null>(null);
  const done = data.packing.filter((p) => p.done).length;
  const total = data.packing.length;
  const pct = Math.round((done / (total || 1)) * 100);

  const toggle = (id: string) => update((d) => ({ ...d, packing: d.packing.map((p) => (p.id !== id ? p : { ...p, done: !p.done })) }));

  const remove = (p: PackItem) => {
    const index = data.packing.findIndex((x) => x.id === p.id);
    update((d) => ({ ...d, packing: d.packing.filter((x) => x.id !== p.id) }), {
      undo: {
        message: `Removed ${p.item}`,
        apply: (d) => {
          const packing = [...d.packing];
          packing.splice(Math.min(index, packing.length), 0, p);
          return { ...d, packing };
        },
      },
    });
  };

  const resetAll = () => {
    const before = new Map(data.packing.map((p) => [p.id, p.done]));
    update((d) => ({ ...d, packing: d.packing.map((p) => ({ ...p, done: false })) }), {
      undo: {
        message: "Unchecked all items",
        apply: (d) => ({ ...d, packing: d.packing.map((p) => ({ ...p, done: before.get(p.id) ?? p.done })) }),
      },
    });
  };

  return (
    <>
      <SectionHeader
        title="Packing"
        meta={total ? `${done} of ${total} packed` : undefined}
        action={
          done > 0 && !print ? (
            <Button variant="outline" onClick={resetAll} className="h-10 sm:h-9">
              <RotateCcw aria-hidden /> Uncheck all
            </Button>
          ) : null
        }
      />

      {total === 0 ? (
        <EmptyState icon={Luggage} title="Nothing to pack yet" action={<Button size="lg" onClick={() => setForm({})}><Plus /> Add item</Button>}>
          Build a checklist so nothing gets left behind.
        </EmptyState>
      ) : (
        <>
          <Progress value={pct} className="mb-6 h-2 print:hidden" aria-label={`${pct}% packed`} />
          <div className="grid gap-6">
            {PACK_CATEGORIES.map((cat) => {
              const items = data.packing.filter((p) => catOf(p) === cat);
              if (!items.length) return null;
              const catDone = items.filter((p) => p.done).length;
              return (
                <section key={cat} className="break-inside-avoid" aria-label={cat}>
                  <h3 className="mb-2 flex items-baseline justify-between text-sm font-semibold">
                    {cat}
                    <span className="tabular font-normal text-muted-foreground">
                      {catDone}/{items.length}
                    </span>
                  </h3>
                  <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                    {items.map((p) => (
                      <li key={p.id} className="flex items-center gap-1 pr-1">
                        <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-3 py-2 pl-4">
                          <Checkbox checked={p.done} onCheckedChange={() => toggle(p.id)} className="size-5" disabled={print} />
                          <span className={cn("min-w-0 break-words", p.done && "text-muted-foreground line-through")}>{p.item}</span>
                        </label>
                        <ItemMenu label={p.item} onEdit={() => setForm({ item: p })} onDelete={() => remove(p)} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          {!print && (
            <div className="mt-6">
              <AddRow onClick={() => setForm({})}>
                <Plus className="size-4" aria-hidden /> Add item
              </AddRow>
            </div>
          )}
        </>
      )}

      {form && <PackForm item={form.item} onClose={() => setForm(null)} />}
    </>
  );
}

function PackForm({ item, onClose }: { item?: PackItem; onClose: () => void }) {
  const { update } = useTripApi();
  const [name, setName] = useState(item?.item ?? "");
  const [category, setCategory] = useState(item ? catOf(item) : "Other");
  const [tried, setTried] = useState(false);
  const error = !name.trim() ? "Enter an item" : "";

  const submit = () => {
    setTried(true);
    if (error) return;
    if (item) update((d) => ({ ...d, packing: d.packing.map((p) => (p.id !== item.id ? p : { ...p, item: name.trim(), category })) }));
    else update((d) => ({ ...d, packing: [...d.packing, { id: "p" + uid(), item: name.trim(), category, done: false }] }));
    onClose();
  };

  return (
    <FormSheet open onOpenChange={(o) => !o && onClose()} title={item ? "Edit item" : "Add item"} submitLabel={item ? "Save item" : "Add item"} onSubmit={submit}>
      <Field label="Item" error={tried ? error : ""}>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Power bank" autoFocus={!item} />
      </Field>
      <Field label="Category">
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PACK_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </FormSheet>
  );
}
