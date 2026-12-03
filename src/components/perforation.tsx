// Ticket tear line: a dashed rule with a half-circle notch cut into each side
// of the card. `inset` is the card's horizontal padding so the rule spans the
// full card width and the notches sit on its edges.
import { cn } from "@/lib/utils";

export function Perforation({ inset = "1rem", className }: { inset?: string; className?: string }) {
  return (
    <div aria-hidden className={cn("relative my-4 border-t-2 border-dashed", className)} style={{ marginInline: `calc(-1 * ${inset})` }}>
      <span className="absolute -top-[11px] -left-[11px] size-5 rounded-full border bg-background [clip-path:inset(0_0_0_50%)]" />
      <span className="absolute -top-[11px] -right-[11px] size-5 rounded-full border bg-background [clip-path:inset(0_50%_0_0)]" />
    </div>
  );
}
