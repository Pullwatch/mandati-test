// Run: node --test "app/control/phone/*.test.ts" (from apps/web).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FEATURE_IDS } from "./features.ts";
import { HOME, HOME_ITEMS, MORE_ITEMS, TABS, backOf, featureOnScreen, parseView, searchFor, viewForFeature } from "./nav.ts";

test("four tabs in order", () => {
  assert.deepEqual(TABS.map((t) => t.id), ["home", "payments", "approvals", "more"]);
});

test("More lists Vault, Audit, Demo panel, Revoke", () => {
  assert.deepEqual(MORE_ITEMS, ["vault", "audit", "demoPanel", "revoke"]);
});

test("every feature is reachable exactly once (tab root, Home or More)", () => {
  const places = [...TABS.flatMap((t) => (t.root ? [t.root] : [])), ...HOME_ITEMS, ...MORE_ITEMS];
  assert.deepEqual([...places].sort(), [...FEATURE_IDS].sort());
});

test("each feature opens on its tab and shows itself", () => {
  for (const f of FEATURE_IDS) assert.equal(featureOnScreen(viewForFeature(f)), f, f);
  assert.deepEqual(viewForFeature("payments"), { tab: "payments", feature: null });
  assert.deepEqual(viewForFeature("vault"), { tab: "more", feature: "vault" });
  assert.deepEqual(viewForFeature("shop"), { tab: "home", feature: "shop" });
});

test("Back closes an opened item, then goes Home", () => {
  assert.deepEqual(backOf({ tab: "more", feature: "audit" }), { tab: "more", feature: null });
  assert.deepEqual(backOf({ tab: "approvals", feature: null }), HOME);
  assert.deepEqual(backOf(HOME), HOME);
});

test("URL round trip", () => {
  const views = [HOME, ...TABS.map((t) => ({ tab: t.id, feature: null })), ...FEATURE_IDS.map(viewForFeature)];
  for (const v of views) {
    const q = new URLSearchParams(searchFor(v));
    assert.deepEqual(parseView({ tab: q.get("tab") ?? undefined, feature: q.get("feature") ?? undefined }), v);
  }
});

test("bad URL params fall back to Home", () => {
  for (const p of [{}, { tab: "x" }, { feature: "nope" }, { tab: ["more"] }, { feature: "__proto__" }]) assert.deepEqual(parseView(p), HOME);
});
