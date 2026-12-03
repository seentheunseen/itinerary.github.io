// Budget: estimate vs actual per category, edited inline like before.
import { useEffect, useState } from "react";
import { Plus, Wallet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Field } from "@/components/field";
import { FormSheet } from "@/components/form-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { num, peso, uid } from "@/lib/format";
import type { BudgetItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTripApi } from "../trip-context";
import { AddRow, ItemMenu, SectionHeader, LineProgress } from "./common";

/** Number input that saves when it loses focus or Enter is pressed. */
function MoneyInput({ value, label, onCommit, className }: { value: number | string; label: string; onCommit: (v: string) => void; className?: string }) {
  const [v, setV] = useState(String(value ?? ""));
  useEffect(() => setV(String(value ?? "")), [value]);
  const commit = () => {
    const clean = v.trim().replace(/[₱,\s]/g, "");
    if (clean !== "" && isNaN(+clean)) return setV(String(value ?? ""));
    if (clean !== String(value ?? "")) onCommit(clean);
  };
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground" aria-hidden>
        ₱
      </span>
      <Input
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        inputMode="decimal"
        placeholder="—"
        aria-label={label}
        className={cn("tabular h-10 pl-6 text-right", className)}
      />
    </div>
  );
}

export function Budget({ print = false }: { print?: boolean }) {
  const { data, update } = useTripApi();
  const [form, setForm] = useState<{ item?: BudgetItem } | null>(null);
  const totalEst = data.budget.reduce((s, b) => s + num(b.estimate), 0);
  const totalAct = data.budget.reduce((s, b) => s + num(b.actual), 0);
  const diff = totalEst - totalAct;

  const setField = (id: string, field: "estimate" | "actual", value: string) =>
    update((d) => ({ ...d, budget: d.budget.map((b) => (b.id !== id ? b : { ...b, [field]: value })) }));

  const remove = (b: BudgetItem) => {
    const index = data.budget.findIndex((x) => x.id === b.id);
    update((d) => ({ ...d, budget: d.budget.filter((x) => x.id !== b.id) }), {
      undo: {
        message: `Removed ${b.category}`,
        apply: (d) => {
          const budget = [...d.budget];
          budget.splice(Math.min(index, budget.length), 0, b);
          return { ...d, budget };
        },
      },
    });
  };

  return (
    <>
      <SectionHeader title="Budget" meta="Edit any amount; it saves when you leave the field." />

      {data.budget.length === 0 ? (
        <EmptyState icon={Wallet} title="No budget yet" action={<Button size="lg" onClick={() => setForm({})}><Plus /> Add category</Button>}>
          Add categories like flights and food, then track what you actually spend.
        </EmptyState>
      ) : (
        <>
          {/* Totals first: the figure people come here for */}
          <div className="mb-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl border bg-card p-4">
              <p className="signage text-muted-foreground">Estimated</p>
              <p className="tabular mt-1 text-2xl font-bold">{peso(totalEst)}</p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="signage text-muted-foreground">Spent</p>
              <p className="tabular mt-1 text-2xl font-bold">{totalAct > 0 ? peso(totalAct) : "—"}</p>
              {totalAct > 0 && (
                <p className={cn("mt-1 text-sm font-medium", diff >= 0 ? "text-success" : "text-destructive")}>
                  {diff >= 0 ? `${peso(diff)} under budget` : `${peso(-diff)} over budget`}
                </p>
              )}
              {totalEst > 0 && (
                <LineProgress
                  value={(totalAct / totalEst) * 100}
                  tone={diff < 0 ? "danger" : "trip"}
                  label={`${Math.round((totalAct / totalEst) * 100)}% of the budget spent`}
                  className="mt-3"
                />
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="hidden grid-cols-[minmax(0,1fr)_8.5rem_8.5rem_2.5rem] gap-3 border-b px-4 py-2.5 signage text-muted-foreground sm:grid">
              <span>Category</span>
              <span className="text-right">Estimate</span>
              <span className="text-right">Actual</span>
              <span />
            </div>
            <ul className="divide-y">
              {data.budget.map((b) => (
                <li
                  key={b.id}
                  className="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_8.5rem_8.5rem_2.5rem] sm:py-2"
                >
                  <span className="font-medium break-words">{b.category}</span>
                  <div className="col-span-2 col-start-1 row-start-2 grid grid-cols-2 gap-3 sm:contents">
                    <label className="grid gap-1 sm:block">
                      <span className="text-xs text-muted-foreground sm:hidden">Estimate</span>
                      {print ? (
                        <span className="tabular block text-right">{peso(num(b.estimate))}</span>
                      ) : (
                        <MoneyInput value={b.estimate} label={`${b.category} estimate`} onCommit={(v) => setField(b.id, "estimate", v)} />
                      )}
                    </label>
                    <label className="grid gap-1 sm:block">
                      <span className="text-xs text-muted-foreground sm:hidden">Actual</span>
                      {print ? (
                        <span className="tabular block text-right">{b.actual !== "" ? peso(num(b.actual)) : "—"}</span>
                      ) : (
                        <MoneyInput value={b.actual} label={`${b.category} actual`} onCommit={(v) => setField(b.id, "actual", v)} />
                      )}
                    </label>
                  </div>
                  <ItemMenu label={b.category} onEdit={() => setForm({ item: b })} onDelete={() => remove(b)} className="col-start-2 row-start-1 justify-self-end sm:col-start-4" />
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-t bg-muted/50 px-4 py-3 font-semibold sm:grid-cols-[minmax(0,1fr)_8.5rem_8.5rem_2.5rem]">
              <span>Total</span>
              <span className="tabular text-right max-sm:hidden">{peso(totalEst)}</span>
              <span className="tabular text-right max-sm:hidden">{totalAct > 0 ? peso(totalAct) : "—"}</span>
              <span className="tabular text-right sm:hidden">
                {peso(totalEst)}
                {totalAct > 0 && <span className="font-normal text-muted-foreground"> · {peso(totalAct)} spent</span>}
              </span>
            </div>
          </div>

          {!print && (
            <div className="mt-6">
              <AddRow onClick={() => setForm({})}>
                <Plus className="size-4" aria-hidden /> Add category
              </AddRow>
            </div>
          )}
        </>
      )}

      {form && <BudgetForm item={form.item} onClose={() => setForm(null)} />}
    </>
  );
}

function BudgetForm({ item, onClose }: { item?: BudgetItem; onClose: () => void }) {
  const { update } = useTripApi();
  const [category, setCategory] = useState(item?.category ?? "");
  const [estimate, setEstimate] = useState(item ? String(item.estimate ?? "") : "");
  const [tried, setTried] = useState(false);
  const nameError = !category.trim() ? "Enter a category name" : "";
  const estError = estimate && isNaN(+estimate) ? "Enter a number" : "";

  const submit = () => {
    setTried(true);
    if (nameError || estError) return;
    if (item) update((d) => ({ ...d, budget: d.budget.map((b) => (b.id !== item.id ? b : { ...b, category: category.trim(), estimate: estimate === "" ? 0 : +estimate })) }));
    else update((d) => ({ ...d, budget: [...d.budget, { id: "b" + uid(), category: category.trim(), estimate: estimate === "" ? 0 : +estimate, actual: "" }] }));
    onClose();
  };

  return (
    <FormSheet open onOpenChange={(o) => !o && onClose()} title={item ? "Edit category" : "Add category"} submitLabel={item ? "Save category" : "Add category"} onSubmit={submit}>
      <Field label="Category" error={tried ? nameError : ""}>
        <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Transport" autoFocus={!item} />
      </Field>
      <Field label="Estimate (₱)" optional error={tried ? estError : ""}>
        <Input value={estimate} onChange={(e) => setEstimate(e.target.value)} inputMode="decimal" placeholder="0" />
      </Field>
    </FormSheet>
  );
}
