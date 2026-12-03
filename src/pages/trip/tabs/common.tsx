import type { ReactNode } from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function SectionHeader({ title, meta, action }: { title: string; meta?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {meta && <p className="mt-0.5 text-sm text-muted-foreground">{meta}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2 print:hidden">{action}</div>}
    </div>
  );
}

/** "⋯" menu with Edit and Delete, used on every list item. */
export function ItemMenu({
  label,
  onEdit,
  onDelete,
  extra,
  className,
}: {
  label: string;
  onEdit?: () => void;
  onDelete?: () => void;
  extra?: ReactNode;
  className?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={cn("size-10 shrink-0 sm:size-9 print:hidden", className)} aria-label={`Actions for ${label}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {extra}
        {onEdit && (
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil /> Edit
          </DropdownMenuItem>
        )}
        {onDelete && (
          <>
            {(extra || onEdit) && <DropdownMenuSeparator />}
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2 /> Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Dashed full-width "add" button at the end of a list. */
export function AddRow({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-input text-sm font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none print:hidden"
    >
      {children}
    </button>
  );
}

/** Progress drawn as a stretch of line between two stations. */
export function LineProgress({ value, label, tone = "trip", className }: { value: number; label: string; tone?: "trip" | "danger"; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const color = tone === "danger" ? "var(--destructive)" : "var(--trip)";
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn("relative flex h-4 items-center print:hidden", className)}
    >
      <span aria-hidden className="absolute inset-x-1 h-1 rounded-full bg-border" />
      <span aria-hidden className="absolute left-1 h-1 rounded-full transition-[width] duration-500" style={{ width: `calc(${pct}% - 0.5rem)`, background: color }} />
      <span aria-hidden className="relative size-3.5 rounded-full border-[3px] bg-background" style={{ borderColor: color }} />
      <span
        aria-hidden
        className="relative ml-auto size-3.5 rounded-full border-[3px] bg-background"
        style={{ borderColor: pct >= 100 ? color : "var(--input)", background: pct >= 100 ? color : undefined }}
      />
    </div>
  );
}
