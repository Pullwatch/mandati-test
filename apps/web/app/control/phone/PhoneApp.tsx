"use client";
// Screen state for the phone. Tabs and opened items are browser history entries, so the phone's own
// back gesture works too. URL: ?tab=<tab> or ?feature=<id>, plus ?mandate=<id> when given.
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../../../lib/api.ts";
import { getSession, subscribeSession } from "../../../lib/session.ts";
import { ApprovalsScreen } from "./ApprovalsScreen.tsx";
import { HomeScreen } from "./HomeScreen.tsx";
import { ListScreen } from "./ListScreen.tsx";
import { MandateScreen } from "./MandateScreen.tsx";
import { PaymentsScreen } from "./PaymentsScreen.tsx";
import { TabBar } from "./TabBar.tsx";
import { UnderDevelopment } from "./UnderDevelopment.tsx";
import type { WalletState } from "./WalletCard.tsx";
import { isFeatureId, isReady } from "./features.ts";
import type { FeatureId } from "./features.ts";
import { loadPayments, loadWallet, resolveMandateId } from "./live.ts";
import type { Load, PaymentRow, WalletModel } from "./live.ts";
import { HOME, MORE_ITEMS, backOf, featureOnScreen, isTabId, openFrom, sameView, searchFor } from "./nav.ts";
import type { TabId, View } from "./nav.ts";
import { useLoad } from "./useLoad.ts";
import { PullIndicator, usePullToRefresh } from "./PullToRefresh.tsx";
import { AuditScreen } from "./AuditScreen.tsx";
import { VaultScreen } from "./VaultScreen.tsx";
import { DemoPanelScreen } from "./DemoPanelScreen.tsx";
import { RevokeScreen } from "./RevokeScreen.tsx";
import { loadHealth } from "./demoPanel.ts";
import type { HealthRow } from "./demoPanel.ts";
import { revokeMandate } from "./revoke.ts";
import type { RevokeResult } from "./revoke.ts";
import { loadAudit, verifyAudit } from "./audit.ts";
import type { AuditModel, VerifyResult } from "./audit.ts";
import { loadVault } from "./vault.ts";
import type { VaultModel } from "./vault.ts";
import { usePoll } from "./usePoll.ts";
import type { Polled } from "./usePoll.ts";
import { loadApprovals } from "./approvals.ts";
import type { ApprovalItem } from "./approvals.ts";

const client = createClient();
const APPROVALS_POLL_MS = 4_000;

type Entry = { ph: true; view: View; prev: View | null };

function readEntry(state: unknown): Entry | null {
  const s = state as Partial<Entry> | null;
  if (!s?.ph || !s.view || !isTabId(s.view.tab)) return null;
  if (s.view.feature !== null && !isFeatureId(s.view.feature)) return null;
  return s as Entry;
}

function sessionMandate(): { id: string; source: "live" | "mock" } | null {
  const s = getSession();
  return s ? { id: s.signed.mandate.id, source: s.source } : null;
}

export function PhoneApp({ initialView, mandateParam }: { initialView: View; mandateParam?: string }) {
  const [view, setView] = useState<View>(initialView);
  const scroller = useRef<HTMLDivElement>(null);
  const urlMandate = resolveMandateId(mandateParam, null);

  // undefined until the browser session has been read (after mount), so the server render shows "loading".
  const [mandateId, setMandateId] = useState<string | null | undefined>(urlMandate ?? undefined);
  const readSession = useCallback(() => {
    if (!urlMandate) setMandateId(resolveMandateId(undefined, sessionMandate()));
  }, [urlMandate]);
  useEffect(() => {
    if (urlMandate) return;
    readSession();
    return subscribeSession(readSession);
  }, [urlMandate, readSession]);

  const [wallet, retryWallet] = useLoad<WalletModel>(
    isReady("mandate") && mandateId ? mandateId : null,
    () => loadWallet(client, mandateId as string),
  );
  // Screens with live data reload each time they are opened (the key includes a visit counter).
  const onScreen = featureOnScreen(view);
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    if (onScreen) setVisit((v) => v + 1);
  }, [onScreen]);
  const keyFor = (f: FeatureId) => (isReady(f) && mandateId && onScreen === f ? `${mandateId}#${f}#${visit}` : null);
  const [payments, retryPayments] = useLoad<PaymentRow[]>(keyFor("payments"), () => loadPayments(client, mandateId as string));
  const [vault, retryVault] = useLoad<VaultModel>(keyFor("vault"), () => loadVault(client, mandateId as string));
  const [audit, retryAudit] = useLoad<AuditModel>(keyFor("audit"), () => loadAudit(client, mandateId as string));
  // The demo panel needs no mandate: it checks the services.
  const [health, retryHealth] = useLoad<HealthRow[]>(isReady("demoPanel") && onScreen === "demoPanel" ? `health#${visit}` : null, () => loadHealth(client));
  const revoke = async (): Promise<RevokeResult> => {
    const rails = wallet?.state === "ok" ? wallet.data.rails : undefined;
    const r = await revokeMandate(client, mandateId as string, { rails });
    retryWallet(); // the wallet card and this screen show the new status
    return r;
  };

  // Approvals poll while the tab is open, so a decision made in Telegram shows up here.
  const onApprovals = onScreen === "approvals";
  const [approvals, refreshApprovals] = usePoll<ApprovalItem[]>(
    isReady("approvals") && mandateId && onApprovals ? mandateId : null,
    () => loadApprovals(client, mandateId as string),
    APPROVALS_POLL_MS,
  );

  const urlFor = useCallback(
    (v: View) => {
      const q = new URLSearchParams(searchFor(v));
      if (urlMandate) q.set("mandate", urlMandate);
      const s = q.toString();
      return window.location.pathname + (s ? `?${s}` : "");
    },
    [urlMandate],
  );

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
      window.history.pushState({ ph: true, view: next, prev: view } satisfies Entry, "", urlFor(next));
      setView(next);
    },
    [view, urlFor],
  );

  const back = useCallback(() => {
    const target = backOf(view);
    const entry = readEntry(window.history.state);
    // If the previous history entry is where Back leads, step back in history; otherwise replace.
    if (entry?.prev && sameView(entry.prev, target)) {
      window.history.back();
      return;
    }
    window.history.replaceState({ ph: true, view: target, prev: null } satisfies Entry, "", urlFor(target));
    setView(target);
  }, [view, urlFor]);

  const walletState: WalletState = !isReady("mandate")
    ? { kind: "demo", note: "" }
    : mandateId === undefined
      ? { kind: "live", load: { state: "loading" } }
      : mandateId === null
        ? { kind: "demo", note: "No mandate connected. Sign one in the wallet app." }
        : { kind: "live", load: wallet ?? { state: "loading" } };

  // Pull down on Home: re-read the wallet (and which mandate this browser has).
  const onHome = view.tab === "home" && view.feature === null;
  const pull = usePullToRefresh(scroller, onHome, () => {
    readSession();
    retryWallet();
  });

  return (
    <div className="ph-app">
      <div className="ph-scroll" ref={scroller}>
        {onHome ? <PullIndicator state={pull} /> : null}
        <Screen
          view={view}
          wallet={walletState}
          mandateLoad={mandateId === undefined ? { state: "loading" } : wallet}
          payments={mandateId === undefined ? { state: "loading" } : payments}
          approvals={mandateId === undefined ? { load: { state: "loading" }, stale: null, refreshing: true } : approvals}
          onRefreshApprovals={refreshApprovals}
          vault={mandateId === undefined ? { state: "loading" } : vault}
          audit={mandateId === undefined ? { state: "loading" } : audit}
          onRetryVault={retryVault}
          onRetryAudit={retryAudit}
          onVerifyAudit={(entries) => verifyAudit(client, mandateId as string, entries)}
          health={health ?? { state: "loading" }}
          onRefreshHealth={retryHealth}
          onRevoke={revoke}
          onOpen={(f) => go(openFrom(view.tab, f))}
          onBack={back}
          onRetryWallet={retryWallet}
          onRetryPayments={retryPayments}
        />
      </div>
      <TabBar active={view.tab} onSelect={(tab: TabId) => go({ tab, feature: null })} />
    </div>
  );
}

function Screen(p: {
  view: View;
  wallet: WalletState;
  mandateLoad: Load<WalletModel> | null;
  payments: Load<PaymentRow[]> | null;
  approvals: Polled<ApprovalItem[]> | null;
  onRefreshApprovals: () => void;
  vault: Load<VaultModel> | null;
  audit: Load<AuditModel> | null;
  onRetryVault: () => void;
  onRetryAudit: () => void;
  onVerifyAudit: (entries: AuditModel["entries"]) => Promise<VerifyResult>;
  health: Load<HealthRow[]>;
  onRefreshHealth: () => void;
  onRevoke: () => Promise<RevokeResult>;
  onOpen: (f: FeatureId) => void;
  onBack: () => void;
  onRetryWallet: () => void;
  onRetryPayments: () => void;
}) {
  const feature = featureOnScreen(p.view);
  if (feature === "mandate" && isReady("mandate")) return <MandateScreen load={p.mandateLoad} onBack={p.onBack} onRetry={p.onRetryWallet} />;
  if (feature === "payments" && isReady("payments")) return <PaymentsScreen load={p.payments} onRetry={p.onRetryPayments} />;
  if (feature === "approvals" && isReady("approvals")) return <ApprovalsScreen polled={p.approvals} onRefresh={p.onRefreshApprovals} />;
  if (feature === "vault" && isReady("vault")) return <VaultScreen load={p.vault} onBack={p.onBack} onRetry={p.onRetryVault} />;
  if (feature === "audit" && isReady("audit")) {
    return <AuditScreen load={p.audit} onBack={p.onBack} onRetry={p.onRetryAudit} onVerify={p.onVerifyAudit} />;
  }
  if (feature === "demoPanel" && isReady("demoPanel")) return <DemoPanelScreen load={p.health} onBack={p.onBack} onRefresh={p.onRefreshHealth} />;
  if (feature === "revoke" && isReady("revoke")) {
    return <RevokeScreen load={p.mandateLoad} onBack={p.onBack} onRetry={p.onRetryWallet} onRevoke={p.onRevoke} />;
  }
  if (feature) return <UnderDevelopment feature={feature} onBack={p.onBack} />;
  if (p.view.tab === "more") return <ListScreen title="More" items={MORE_ITEMS} onOpen={p.onOpen} />;
  return <HomeScreen wallet={p.wallet} onOpen={p.onOpen} onRetryWallet={p.onRetryWallet} />;
}
