// Trip page layout: sticky top bar, trip header, tabs (top on desktop,
// bottom bar on phones), content, and scroll-to-top.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowUp, Check, CloudOff, Loader2, MoreHorizontal, Pencil, Printer, TriangleAlert } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { ThemeMenu } from "@/components/theme-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { countdown, formatTripDates, num, peso, tripPhase } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requestDay } from "./goto-day";
import { MetaForm } from "./meta-form";
import { RouteMap } from "./route-map";
import { TABS, type TabId } from "./tab-list";
import { useTripApi } from "./trip-context";

function SyncStatus() {
  const { sync, demo, online } = useTripApi();
  if (demo)
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <CloudOff className="size-4" aria-hidden /> <span className="max-sm:sr-only">Demo · not saved</span>
      </span>
    );
  if (!online)
    return (
      <span role="status" className="flex items-center gap-1.5 text-xs font-medium text-warning">
        <CloudOff className="size-4" aria-hidden /> <span>Offline<span className="max-sm:sr-only"> · changes sync when you're back</span></span>
      </span>
    );
  const map = {
    idle: { icon: <span className="size-2 rounded-full bg-success" />, text: "Live" },
    saving: { icon: <Loader2 className="size-4 animate-spin" />, text: "Saving…" },
    saved: { icon: <Check className="size-4 text-success" />, text: "Saved" },
    error: { icon: <TriangleAlert className="size-4 text-destructive" />, text: "Not saved" },
  }[sync];
  return (
    <span role="status" aria-live="polite" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <span aria-hidden className="flex size-4 items-center justify-center">{map.icon}</span>
      <span className={cn(sync === "idle" && "max-sm:sr-only")}>{map.text}</span>
    </span>
  );
}

export function TripShell({ tab, onTab, children }: { tab: TabId; onTab: (t: TabId) => void; children: ReactNode }) {
  const { meta, data } = useTripApi();
  const [editMeta, setEditMeta] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [titleInBar, setTitleInBar] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setTitleInBar(!e.isIntersecting), { rootMargin: "-56px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const title = meta.destination || meta.title || "Trip";
  const subtitle = meta.title && meta.destination && meta.title !== meta.destination ? meta.title : "";
  const packDone = data.packing.filter((p) => p.done).length;
  const totalEst = data.budget.reduce((s, b) => s + num(b.estimate), 0);
  const cd = countdown(meta);
  const live = tripPhase(meta) === "live";

  const goToDay = (id: number) => {
    if (tab !== "itinerary") onTab("itinerary");
    requestDay(id);
  };

  return (
    <div className="min-h-svh pb-24 sm:pb-12">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75 print:hidden">
        {/* Same width as the trip list's top bar, so nothing jumps between pages */}
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-2 sm:px-4">
          <Button asChild variant="ghost" className="h-10 gap-1.5 px-2.5">
            <a href="../">
              <ArrowLeft aria-hidden />
              <span>Trips</span>
            </a>
          </Button>
          <div
            className={cn(
              "min-w-0 flex-1 truncate text-sm font-semibold transition-opacity",
              titleInBar ? "opacity-100" : "opacity-0",
            )}
            aria-hidden={!titleInBar}
          >
            {title}
          </div>
          <SyncStatus />
          <ThemeMenu />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-10" aria-label="Trip actions">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={() => setEditMeta(true)}>
                <Pencil /> Edit trip details
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => window.print()}>
                <Printer /> Print or save as PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Trip header: a band in the trip's colour, with the route map */}
      <div className="bg-trip-tint bg-dots-trip border-b print:bg-transparent print:bg-none">
      <div ref={headerRef} className="mx-auto max-w-3xl px-4 pt-6 pb-5 sm:pt-10 sm:pb-7">
        {(meta.route || meta.eyebrow) && (
          <p className="signage mb-2 flex flex-wrap items-center gap-x-2 text-muted-foreground">
            <span aria-hidden className="h-1 w-5 rounded-full bg-[var(--trip)]" />
            {[meta.route, meta.eyebrow].filter(Boolean).join(" · ")}
          </p>
        )}
        <div className="flex items-start gap-3">
          <h1 className="min-w-0 flex-1 text-[2.25rem] leading-[1.02] font-extrabold tracking-tighter text-balance sm:text-6xl">{title}</h1>
          <IconButton label="Edit trip details" onClick={() => setEditMeta(true)} className="mt-1 print:hidden">
            <Pencil />
          </IconButton>
        </div>
        <p className="mt-2 text-muted-foreground">
          {[subtitle, formatTripDates(meta, data.days.length)].filter(Boolean).join(" · ") || "Add dates in trip details"}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          {cd && (
            <Badge className={cn("h-7 border-transparent px-2.5 text-[13px]", live ? "bg-success text-success-foreground" : "bg-[var(--trip)] text-background")}>
              {cd}
            </Badge>
          )}
          <Badge variant="outline" className="h-7 bg-background px-2.5 text-[13px]">
            {packDone}/{data.packing.length} packed
          </Badge>
          {totalEst > 0 && (
            <Badge variant="outline" className="tabular h-7 bg-background px-2.5 text-[13px]">
              {peso(totalEst)} budget
            </Badge>
          )}
        </div>
        <RouteMap onPick={goToDay} />
      </div>
      </div>

      {/* Desktop tabs */}
      <nav
        aria-label="Trip sections"
        className="sticky top-14 z-30 hidden border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:block print:hidden"
      >
        <div className="no-scrollbar mx-auto flex max-w-3xl gap-1 overflow-x-auto overflow-y-hidden px-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTab(id)}
              aria-current={tab === id ? "page" : undefined}
              className={cn(
                "relative flex h-12 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                tab === id && "text-foreground after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-[var(--trip)]",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </nav>

      <main key={tab} className="mx-auto max-w-3xl px-4 pt-5 duration-200 animate-in fade-in sm:pt-8">
        {children}
      </main>

      {/* Mobile bottom tabs */}
      <nav
        aria-label="Trip sections"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden print:hidden"
      >
        <div className="grid grid-cols-6">
          {TABS.map(({ id, short, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTab(id)}
              aria-current={tab === id ? "page" : undefined}
              className={cn(
                "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground",
                "focus-visible:bg-accent focus-visible:outline-none",
                tab === id && "text-foreground",
              )}
            >
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", tab === id && "bg-trip-soft text-[var(--trip)]")}>
                <Icon className="size-5" aria-hidden />
              </span>
              {short}
            </button>
          ))}
        </div>
      </nav>

      {showTop && (
        <Button
          variant="outline"
          size="icon"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed right-4 bottom-20 z-30 size-11 rounded-full shadow-md sm:right-8 sm:bottom-8 print:hidden"
        >
          <ArrowUp />
        </Button>
      )}

      {editMeta && <MetaForm open onOpenChange={setEditMeta} />}
    </div>
  );
}
