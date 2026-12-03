import { lazy, Suspense, useMemo, useState } from "react";
import { Check, Clock, Coffee, List, Map as MapIcon, MapPin, Plus, Search, SearchX, Store, UtensilsCrossed, X, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Field } from "@/components/field";
import { FormSheet } from "@/components/form-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { uid } from "@/lib/format";
import { placeMapsUrl, resolveCoords } from "@/lib/maps";
import type { FoodCategory, FoodPlace } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTripApi } from "../trip-context";
import { ItemMenu, SectionHeader } from "./common";

// Leaflet only loads when the map is opened.
const FoodMap = lazy(() => import("./food-map").then((m) => ({ default: m.FoodMap })));
const LocationPicker = lazy(() => import("./location-picker").then((m) => ({ default: m.LocationPicker })));

export const FOOD_CATS: Record<FoodCategory, { label: string; plural: string; icon: LucideIcon }> = {
  restaurant: { label: "Restaurant", plural: "Restaurants", icon: UtensilsCrossed },
  cafe: { label: "Cafe", plural: "Cafes", icon: Coffee },
  nightmarket: { label: "Night market", plural: "Night markets", icon: Store },
};

type Filter = "all" | FoodCategory;


/** Same colours as the map pins. */
const CAT_LINE: Record<string, string> = { restaurant: "var(--line-1)", cafe: "var(--line-8)", nightmarket: "var(--line-4)" };

export function Food() {
  const { data, meta, update } = useTripApi();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [untried, setUntried] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const [focus, setFocus] = useState<string | null>(null);

  const showOnMap = (id: string) => {
    setFocus(id);
    setView("map");
  };
  const [form, setForm] = useState<{ place?: FoodPlace } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.food.filter(
      (p) =>
        (filter === "all" || p.category === filter) &&
        (!untried || !p.visited) &&
        (!q || [p.name, p.desc, p.tag].some((t) => (t ?? "").toLowerCase().includes(q))),
    );
  }, [data.food, filter, search, untried]);

  const tried = data.food.filter((p) => p.visited).length;

  const toggleVisited = (id: string) => update((d) => ({ ...d, food: d.food.map((f) => (f.id !== id ? f : { ...f, visited: !f.visited })) }));

  const remove = (p: FoodPlace) => {
    const index = data.food.findIndex((x) => x.id === p.id);
    update((d) => ({ ...d, food: d.food.filter((x) => x.id !== p.id) }), {
      undo: {
        message: `Removed ${p.name}`,
        apply: (d) => {
          const food = [...d.food];
          food.splice(Math.min(index, food.length), 0, p);
          return { ...d, food };
        },
      },
    });
  };

  const clearFilters = () => {
    setFilter("all");
    setSearch("");
    setUntried(false);
  };

  return (
    <>
      <SectionHeader
        title="Food & cafes"
        meta={data.food.length ? `${data.food.length} places · ${tried} tried` : undefined}
        action={
          <Button onClick={() => setForm({})} className="h-10 sm:h-9">
            <Plus aria-hidden /> Add place
          </Button>
        }
      />

      {data.food.length === 0 ? (
        <EmptyState icon={UtensilsCrossed} title="No places saved yet">
          Save restaurants, cafes and night markets you want to try, and see them on a map.
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 grid gap-3">
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search places or dishes"
                  aria-label="Search food places"
                  className="h-10 pl-9"
                />
              </div>
              <ToggleGroup type="single" variant="outline" value={view} onValueChange={(v) => {
                  if (!v) return;
                  setView(v as "list" | "map");
                  setFocus(null);
                }} aria-label="View">
                <ToggleGroupItem value="list" aria-label="List view" className="h-10 px-3">
                  <List /> <span className="max-sm:sr-only">List</span>
                </ToggleGroupItem>
                <ToggleGroupItem value="map" aria-label="Map view" className="h-10 px-3">
                  <MapIcon /> <span className="max-sm:sr-only">Map</span>
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
              <ToggleGroup type="single" value={filter} onValueChange={(v) => setFilter((v || "all") as Filter)} className="gap-2" aria-label="Category">
                {(["all", "restaurant", "cafe", "nightmarket"] as const).map((k) => {
                  const Icon = k === "all" ? MapPin : FOOD_CATS[k].icon;
                  return (
                    <ToggleGroupItem
                      key={k}
                      value={k}
                      className="h-10 shrink-0 rounded-full! border px-3.5 data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background"
                    >
                      <Icon aria-hidden /> {k === "all" ? "All" : FOOD_CATS[k].plural}
                    </ToggleGroupItem>
                  );
                })}
              </ToggleGroup>
              <Toggle
                pressed={untried}
                onPressedChange={setUntried}
                className="h-10 shrink-0 rounded-full border px-3.5 data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background"
              >
                <Check aria-hidden /> Not tried yet
              </Toggle>
            </div>
          </div>

          {view === "map" ? (
            <Suspense fallback={<Skeleton className="h-[60svh] min-h-80 w-full rounded-xl sm:h-[460px]" />}>
              <FoodMap places={filtered} focusId={focus} />
            </Suspense>
          ) : filtered.length === 0 ? (
            <EmptyState icon={SearchX} title="No places match" action={<Button variant="outline" onClick={clearFilters}><X /> Clear filters</Button>}>
              Try a different search or category.
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filtered.map((p) => {
                const cat = FOOD_CATS[p.category] ?? FOOD_CATS.restaurant;
                const color = CAT_LINE[p.category] ?? CAT_LINE.restaurant;
                return (
                  <li key={p.id} className={cn("flex flex-col rounded-xl border bg-card p-4", p.visited && "bg-muted/40")}>
                    <div className="flex items-start gap-3">
                      <span
                        className="flex size-10 shrink-0 items-center justify-center rounded-full"
                        style={{ background: `color-mix(in oklab, ${color} 15%, transparent)`, color }}
                      >
                        <cat.icon className="size-5" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="signage text-muted-foreground">{cat.label}</p>
                        <h3 className="mt-0.5 text-lg leading-snug font-bold break-words">{p.name}</h3>
                      </div>
                      <ItemMenu label={p.name} onEdit={() => setForm({ place: p })} onDelete={() => remove(p)} />
                    </div>
                    {p.desc && <p className="mt-3 text-sm break-words">{p.desc}</p>}
                    {p.hours && (
                      <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
                        <Clock className="mt-0.5 size-4 shrink-0" aria-hidden /> {p.hours}
                      </p>
                    )}
                    <div className="mt-auto flex flex-wrap gap-2 pt-4">
                      <Button
                        variant={p.visited ? "secondary" : "outline"}
                        size="sm"
                        className="h-10 sm:h-9"
                        aria-pressed={!!p.visited}
                        onClick={() => toggleVisited(p.id)}
                      >
                        <Check className={cn(!p.visited && "opacity-40")} aria-hidden /> {p.visited ? "Tried" : "Mark as tried"}
                      </Button>
                      <Button variant="ghost" size="sm" className="h-10 sm:h-9" onClick={() => showOnMap(p.id)}>
                        <MapIcon aria-hidden /> Show on map
                      </Button>
                      <Button asChild variant="ghost" size="sm" className="h-10 sm:h-9">
                        <a href={placeMapsUrl(p, meta)} target="_blank" rel="noreferrer">
                          <MapPin aria-hidden /> Google Maps
                        </a>
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {form && <FoodForm place={form.place} onClose={() => setForm(null)} />}
    </>
  );
}

function FoodForm({ place, onClose }: { place?: FoodPlace; onClose: () => void }) {
  const { meta, update } = useTripApi();
  const [name, setName] = useState(place?.name ?? "");
  const [category, setCategory] = useState<FoodCategory>(place?.category ?? "restaurant");
  const [desc, setDesc] = useState(place?.desc ?? "");
  const [hours, setHours] = useState(place?.hours ?? "");
  const [maps, setMaps] = useState(place?.maps ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(place?.lat && place?.lng ? { lat: place.lat, lng: place.lng } : null);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = {
    name: !name.trim() ? "Enter the place's name" : "",
    maps: maps.trim() && !/^https?:\/\//.test(maps.trim()) ? "Paste a full link starting with https://" : "",
  };

  const submit = async () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const next: FoodPlace = {
      ...(place ?? { id: "f" + uid() }),
      name: name.trim(),
      category,
      desc: desc.trim(),
      hours: hours.trim(),
      maps: maps.trim(),
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    };
    // As before: find coordinates when none were given.
    if (!next.lat || !next.lng) {
      setSaving(true);
      const c = await resolveCoords(next.maps, next.name, meta);
      if (c) {
        next.lat = c.lat;
        next.lng = c.lng;
      }
    }
    if (place) update((d) => ({ ...d, food: d.food.map((f) => (f.id !== place.id ? f : next)) }));
    else update((d) => ({ ...d, food: [...d.food, next] }));
    onClose();
  };

  return (
    <FormSheet
      open
      onOpenChange={(o) => !o && !saving && onClose()}
      title={place ? "Edit place" : "Add place"}
      submitLabel={saving ? "Finding on the map…" : place ? "Save place" : "Add place"}
      submitting={saving}
      onSubmit={submit}
    >
      <Field label="Name" error={tried ? errors.name : ""}>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ruifeng Night Market" autoFocus={!place} />
      </Field>
      <Field label="Type">
        <Select value={category} onValueChange={(v) => setCategory(v as FoodCategory)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(FOOD_CATS) as FoodCategory[]).map((k) => {
              const C = FOOD_CATS[k];
              return (
                <SelectItem key={k} value={k}>
                  <C.icon /> {C.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Description" optional>
        <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} placeholder="What to order, why it's worth it" />
      </Field>
      <Field label="Opening hours" optional>
        <Input value={hours} onChange={(e) => setHours(e.target.value)} placeholder="5 PM – 12 AM · Tue–Sun" />
      </Field>
      <Field label="Google Maps link" optional hint={tried && errors.maps ? undefined : "For the exact place: in Google Maps tap Share → Copy link, then paste it here"} error={tried ? errors.maps : ""}>
        <Input value={maps} onChange={(e) => setMaps(e.target.value)} inputMode="url" placeholder="https://maps.google.com/…" />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">
          Location on the map <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <Suspense fallback={<Skeleton className="h-72 w-full rounded-lg" />}>
          <LocationPicker value={coords} onChange={setCoords} name={name.trim()} category={category} meta={meta} />
        </Suspense>
      </fieldset>
    </FormSheet>
  );
}
