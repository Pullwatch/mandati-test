"use client";
// Home and More: a titled list of features. Each row opens its screen.
import { FEATURE_NAMES } from "./features.ts";
import type { FeatureId } from "./features.ts";
import { GlyphIcon } from "./icons.tsx";

export function ListScreen({
  title,
  intro,
  items,
  onOpen,
}: {
  title: string;
  intro?: string;
  items: readonly FeatureId[];
  onOpen: (feature: FeatureId) => void;
}) {
  return (
    <section className="ph-list-screen" aria-labelledby="ph-list-title">
      <header className="ph-head">
        <p className="ph-brand">Demo Bank <span className="ph-concept">Concept demo</span></p>
        <h1 id="ph-list-title" className="ph-title">{title}</h1>
        {intro ? <p className="ph-intro">{intro}</p> : null}
      </header>
      <ul className="ph-list">
        {items.map((f) => (
          <li key={f}>
            <button type="button" className="ph-row" aria-label={FEATURE_NAMES[f]} onClick={() => onOpen(f)}>
              <span className="ph-row-icon"><GlyphIcon name={f} /></span>
              <span className="ph-row-label" aria-hidden="true">{FEATURE_NAMES[f]}</span>
              <span className="ph-row-chev"><GlyphIcon name="chevron" /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
