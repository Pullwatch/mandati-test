"use client";
// Screen state for the phone. Tabs and opened items are browser history entries, so the phone's own
// back gesture works too. URL: ?tab=<tab> or ?feature=<id>.
import { useCallback, useEffect, useRef, useState } from "react";
import { ListScreen } from "./ListScreen.tsx";
import { TabBar } from "./TabBar.tsx";
import { UnderDevelopment } from "./UnderDevelopment.tsx";
import { isFeatureId } from "./features.ts";
import type { FeatureId } from "./features.ts";
import { HOME, HOME_ITEMS, MORE_ITEMS, backOf, featureOnScreen, isTabId, sameView, searchFor } from "./nav.ts";
import type { TabId, View } from "./nav.ts";

type Entry = { ph: true; view: View; prev: View | null };

function readEntry(state: unknown): Entry | null {
  const s = state as Partial<Entry> | null;
  if (!s?.ph || !s.view || !isTabId(s.view.tab)) return null;
  if (s.view.feature !== null && !isFeatureId(s.view.feature)) return null;
  return s as Entry;
}

export function PhoneApp({ initialView }: { initialView: View }) {
  const [view, setView] = useState<View>(initialView);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.history.replaceState({ ph: true, view: initialView, prev: null } satisfies Entry, "");
    const onPop = (e: PopStateEvent) => setView(readEntry(e.state)?.view ?? HOME);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [initialView]);

  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [view]);

  const go = useCallback(
    (next: View) => {
      if (sameView(next, view)) return;
      window.history.pushState({ ph: true, view: next, prev: view } satisfies Entry, "", window.location.pathname + searchFor(next));
      setView(next);
    },
    [view],
  );

  const back = useCallback(() => {
    const target = backOf(view);
    const entry = readEntry(window.history.state);
    // If the previous history entry is where Back leads, step back in history; otherwise replace.
    if (entry?.prev && sameView(entry.prev, target)) {
      window.history.back();
      return;
    }
    window.history.replaceState({ ph: true, view: target, prev: null } satisfies Entry, "", window.location.pathname + searchFor(target));
    setView(target);
  }, [view]);

  const selectTab = (tab: TabId) => go({ tab, feature: null });
  const open = (feature: FeatureId) => go({ tab: view.tab, feature });

  return (
    <div className="ph-app">
      <div className="ph-scroll" ref={scroller}>
        <Screen view={view} onOpen={open} onBack={back} />
      </div>
      <TabBar active={view.tab} onSelect={selectTab} />
    </div>
  );
}

function Screen({ view, onOpen, onBack }: { view: View; onOpen: (f: FeatureId) => void; onBack: () => void }) {
  const feature = featureOnScreen(view);
  if (feature) {
    // No feature screen exists yet, so every feature shows Under development. As screens are built, they go
    // here behind isReady(feature) from features.ts.
    return <UnderDevelopment feature={feature} onBack={onBack} />;
  }
  if (view.tab === "more") return <ListScreen title="More" items={MORE_ITEMS} onOpen={onOpen} />;
  return <ListScreen title="Home" intro="Your shopping agent, under your rules." items={HOME_ITEMS} onOpen={onOpen} />;
}
