import { useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { MapPinOff, TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTrip } from "@/hooks/use-trip";
import { TripShell } from "./shell";
import { tabFromHash, type TabId } from "./tab-list";
import { TripContext } from "./trip-context";
import { PrintAll, TabContent } from "./tabs";
import { SetupScreen } from "./setup-screen";

function Loading() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-20" aria-busy="true" aria-label="Loading trip">
      <Skeleton className="h-11 w-2/3" />
      <Skeleton className="mt-3 h-5 w-1/2" />
      <div className="mt-5 flex gap-2">
        <Skeleton className="h-7 w-28 rounded-full" />
        <Skeleton className="h-7 w-24 rounded-full" />
      </div>
      <Skeleton className="mt-10 h-48 w-full rounded-xl" />
      <Skeleton className="mt-4 h-48 w-full rounded-xl" />
    </div>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-lg px-4 pt-24">{children}</div>;
}

export function TripApp({ id }: { id: string }) {
  const api = useTrip(id);
  const [tab, setTab] = useState<TabId>(tabFromHash);
  const [printing, setPrinting] = useState(false);

  // Tab lives in the hash (#packing) so Back and reloads keep it.
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const goTab = (t: TabId) => {
    history.replaceState(null, "", t === "itinerary" ? location.pathname + location.search : "#" + t);
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  // Printing renders every section, as before.
  useEffect(() => {
    // Paper is white: print with the light theme even in dark mode.
    const root = document.documentElement;
    let wasDark = false;
    const before = () => {
      wasDark = root.classList.contains("dark");
      root.classList.remove("dark");
      flushSync(() => setPrinting(true));
    };
    const after = () => {
      root.classList.toggle("dark", wasDark);
      setPrinting(false);
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  if (api.status === "setup") return <SetupScreen onConnect={api.connectWith} onDemo={api.startDemo} />;
  if (api.status === "loading") return <Loading />;
  if (api.status === "not-found")
    return (
      <Centered>
        <EmptyState icon={MapPinOff} title="Trip not found" action={<Button asChild><a href="../">Back to all trips</a></Button>}>
          There's no itinerary called “{id}”. It may have been deleted.
        </EmptyState>
      </Centered>
    );
  if (api.status === "error")
    return (
      <Centered>
        <EmptyState icon={TriangleAlert} title="Couldn't load this trip" action={<Button onClick={() => location.reload()}>Try again</Button>}>
          {api.error || "The database didn't respond."}
        </EmptyState>
      </Centered>
    );

  return (
    <TripContext.Provider value={api}>
      <TripShell tab={tab} onTab={goTab}>
        {printing ? <PrintAll /> : <TabContent tab={tab} />}
      </TripShell>
    </TripContext.Provider>
  );
}
