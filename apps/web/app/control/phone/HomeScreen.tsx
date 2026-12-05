"use client";
// Home: static demo layout. Header controls are decoration only (pressed effect, no action).
import type { ReactNode } from "react";
import type { FeatureId } from "./features.ts";
import { FEATURE_NAMES } from "./features.ts";
import { GlyphIcon } from "./icons.tsx";
import { DEMO, RAIL_NAMES, STATUS_LABELS, formatGel, maskedAccount, railShares, remainingTetri, spentTetri } from "./demoData.ts";

const noop = () => {};

function Deco({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <button type="button" className={className} aria-label={`${label} (decoration, no action)`} onClick={noop}>
      {children}
    </button>
  );
}

export function HomeScreen({ onOpen }: { onOpen: (feature: FeatureId) => void }) {
  const remaining = remainingTetri();
  const budget = DEMO.mandate.budgetTetri;
  const leftPct = Math.max(0, Math.min(100, (remaining / budget) * 100));
  const status = STATUS_LABELS[DEMO.mandate.status];
  const shares = railShares();

  return (
    <section className="ph-home-screen" aria-labelledby="ph-home-title">
      <header className="ph-hhead">
        <Deco label="Profile" className="ph-avatar">
          <span aria-hidden="true">{DEMO.owner.initials}</span>
        </Deco>
        <Deco label="Search" className="ph-search">
          <GlyphIcon name="search" />
          <span aria-hidden="true">Search</span>
        </Deco>
        <Deco label="Notifications" className="ph-icon-btn">
          <GlyphIcon name="bell" />
        </Deco>
        <Deco label="Scan" className="ph-icon-btn">
          <GlyphIcon name="scan" />
        </Deco>
      </header>
      <h1 id="ph-home-title" className="ph-sr">Home</h1>
      <p className="ph-brand ph-brand-home">
        Demo Bank <span className="ph-concept">Concept demo</span> <span className="ph-mock">Demo data</span>
      </p>

      <button
        type="button"
        className="ph-card ph-wallet"
        aria-label={`Mandate wallet, ${DEMO.owner.name}: ${formatGel(remaining)} left of ${formatGel(budget)}, ${status}, ${maskedAccount()}`}
        onClick={() => onOpen("mandate")}
      >
        <span className="ph-wallet-top" aria-hidden="true">
          <span className="ph-card-kicker">Mandate wallet</span>
          <span className={`ph-chip ph-chip-${DEMO.mandate.status}`}>{status}</span>
        </span>
        <span className="ph-wallet-owner" aria-hidden="true">{DEMO.owner.name}</span>
        <span className="ph-wallet-amount" aria-hidden="true">
          {formatGel(remaining)}
          <span className="ph-wallet-of"> of {formatGel(budget)}</span>
        </span>
        <span className="ph-meter" aria-hidden="true">
          <span style={{ width: `${leftPct}%` }} />
        </span>
        <span className="ph-wallet-foot" aria-hidden="true">
          <span>{maskedAccount()}</span>
          <span>Approval above {formatGel(DEMO.mandate.stepUpTetri)}</span>
        </span>
      </button>

      <div className="ph-pair">
        <button
          type="button"
          className="ph-card ph-half"
          aria-label={`Spending: ${formatGel(spentTetri())}. ${shares.map((s) => `${RAIL_NAMES[s.rail]} ${formatGel(s.tetri)}`).join(", ")}`}
          onClick={() => onOpen("payments")}
        >
          <span className="ph-card-kicker" aria-hidden="true">Spending</span>
          <span className="ph-half-amount" aria-hidden="true">{formatGel(spentTetri())}</span>
          <span className="ph-segments" aria-hidden="true">
            {shares.map((s) => (
              <span key={s.rail} className={`ph-seg ph-seg-${s.rail}`} style={{ width: `${s.percent}%` }} />
            ))}
          </span>
          <span className="ph-legend" aria-hidden="true">
            {shares.map((s) => (
              <span key={s.rail}>
                <i className={`ph-dot ph-seg-${s.rail}`} />
                {s.rail === "tbc" ? "Bank" : "Solana"} {formatGel(s.tetri)}
              </span>
            ))}
          </span>
        </button>
        <button
          type="button"
          className="ph-card ph-half"
          aria-label={`Rails: ${DEMO.rails.map((r) => `${r.name} ${r.on ? "on" : "off"}`).join(", ")}`}
          onClick={() => onOpen("vault")}
        >
          <span className="ph-card-kicker" aria-hidden="true">Rails</span>
          <span className="ph-rail-chips" aria-hidden="true">
            {DEMO.rails.map((r) => (
              <span key={r.id} className={`ph-rail-chip${r.on ? " is-on" : ""}`}>
                <i className={`ph-dot ph-seg-${r.id}`} />
                {r.name}
              </span>
            ))}
          </span>
          <span className="ph-half-note" aria-hidden="true">Two locks on every payment</span>
        </button>
      </div>

      <div className="ph-tiles">
        {(["approvals", "vault", "audit", "demoPanel"] as const).map((f) => (
          <button key={f} type="button" className="ph-tile" aria-label={FEATURE_NAMES[f]} onClick={() => onOpen(f)}>
            <span className="ph-tile-icon"><GlyphIcon name={f} /></span>
            <span className="ph-tile-label" aria-hidden="true">{FEATURE_NAMES[f]}</span>
          </button>
        ))}
      </div>

      <button type="button" className="ph-card ph-wide ph-shop" aria-label="Shop with agent" onClick={() => onOpen("shop")}>
        <span className="ph-wide-icon"><GlyphIcon name="shop" /></span>
        <span className="ph-wide-text" aria-hidden="true">
          <span className="ph-wide-title">Shop with agent</span>
          <span className="ph-wide-sub">Pharmacy and grocery, within your mandate</span>
        </span>
        <span className="ph-row-chev"><GlyphIcon name="chevron" /></span>
      </button>

      <button type="button" className="ph-card ph-wide ph-revoke" aria-label="Revoke mandate" onClick={() => onOpen("revoke")}>
        <span className="ph-wide-icon"><GlyphIcon name="revoke" /></span>
        <span className="ph-wide-text" aria-hidden="true">
          <span className="ph-wide-title">Revoke mandate</span>
          <span className="ph-wide-sub">Stops the agent on both rails</span>
        </span>
        <span className="ph-row-chev"><GlyphIcon name="chevron" /></span>
      </button>
    </section>
  );
}
