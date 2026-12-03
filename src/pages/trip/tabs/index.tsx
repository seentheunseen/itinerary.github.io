// Placeholder sections; the real screens land in step 4.
import { TABS, type TabId } from "../tab-list";

export function TabContent({ tab }: { tab: TabId }) {
  const t = TABS.find((x) => x.id === tab)!;
  return <h2 className="text-2xl font-bold tracking-tight">{t.label}</h2>;
}

export function PrintAll() {
  return (
    <>
      {TABS.filter((t) => t.id !== "food").map((t) => (
        <section key={t.id}>
          <h2 className="text-2xl font-bold">{t.label}</h2>
        </section>
      ))}
    </>
  );
}
