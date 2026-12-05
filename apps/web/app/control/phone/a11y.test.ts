// Renders every phone view to HTML and checks that every control has an accessible name.
// The .tsx files are transpiled with the app's own TypeScript into node_modules/.cache (gitignored).
// Run: node --test "app/control/phone/*.test.ts" (from apps/web).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { createElement } from "react";
import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FEATURE_IDS } from "./features.ts";
import { TABS, openFrom, viewForFeature } from "./nav.ts";
import type { View } from "./nav.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const cacheRoot = path.join(here, "..", "..", "..", "node_modules", ".cache");
let outDir = "";
let render: (view: View) => string;

before(async () => {
  mkdirSync(cacheRoot, { recursive: true });
  outDir = mkdtempSync(path.join(cacheRoot, "phone-a11y-"));
  for (const name of readdirSync(here)) {
    if (!/\.tsx?$/.test(name) || name.endsWith(".test.ts")) continue;
    const { outputText } = ts.transpileModule(readFileSync(path.join(here, name), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    });
    const js = outputText.replace(/(from\s+["']\.\/[^"']+)\.tsx?(["'])/g, "$1.mjs$2").replace(/import\s+["']\.\/[^"']+\.css["'];?/g, "");
    writeFileSync(path.join(outDir, name.replace(/\.tsx?$/, ".mjs")), js);
  }
  const { PhoneFrame } = (await import(pathToFileURL(path.join(outDir, "PhoneFrame.mjs")).href)) as { PhoneFrame: ComponentType<{ children: unknown }> };
  const { PhoneApp } = (await import(pathToFileURL(path.join(outDir, "PhoneApp.mjs")).href)) as { PhoneApp: ComponentType<{ initialView: View }> };
  render = (view) => renderToStaticMarkup(createElement(PhoneFrame, null, createElement(PhoneApp, { initialView: view })));
});

after(() => {
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

const VIEWS: View[] = [
  ...TABS.map((t) => ({ tab: t.id, feature: null })),
  ...FEATURE_IDS.map(viewForFeature),
  ...FEATURE_IDS.map((f) => openFrom("home", f)),
];
const label = (v: View) => `${v.tab}/${v.feature ?? "-"}`;

function controls(html: string): { tag: string; attrs: string; inner: string }[] {
  const out: { tag: string; attrs: string; inner: string }[] = [];
  const re = /<(button|a|input|select|textarea)\b([^>]*)>([\s\S]*?)<\/\1>|<(input)\b([^>]*)\/?>/g;
  for (const m of html.matchAll(re)) out.push({ tag: m[1] ?? m[4], attrs: m[2] ?? m[5], inner: m[3] ?? "" });
  for (const m of html.matchAll(/<(\w+)\b([^>]*\brole="(?:button|tab|link|menuitem|switch|checkbox)"[^>]*)>([\s\S]*?)<\/\1>/g)) out.push({ tag: m[1], attrs: m[2], inner: m[3] });
  return out;
}

function accessibleName(c: { attrs: string; inner: string }): string {
  const aria = /\baria-label="([^"]*)"/.exec(c.attrs)?.[1]?.trim();
  if (aria) return aria;
  if (/\baria-labelledby="[^"]+"/.test(c.attrs)) return "(labelledby)";
  return c.inner.replace(/<[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/[^>]+>/g, "").replace(/<[^>]+>/g, "").trim();
}

test("every control in every view has an accessible name", () => {
  for (const v of VIEWS) {
    const cs = controls(render(v));
    assert.ok(cs.length >= 4, `${label(v)}: expected at least the 4 tabs`);
    for (const c of cs) assert.ok(accessibleName(c).length > 0, `${label(v)}: unnamed <${c.tag}${c.attrs}>`);
  }
});

test("every icon is hidden from screen readers or labelled", () => {
  for (const v of VIEWS) {
    for (const m of render(v).matchAll(/<svg\b([^>]*)>/g)) {
      assert.ok(/aria-hidden="true"/.test(m[1]) || /role="img"[^>]*aria-label="[^"]+"/.test(m[1]), `${label(v)}: <svg${m[1]}>`);
    }
  }
});

test("tab bar: 4 named tabs, exactly one active, matching the view", () => {
  for (const v of VIEWS) {
    const nav = /<nav\b[^>]*aria-label="Main"[^>]*>([\s\S]*?)<\/nav>/.exec(render(v))?.[1] ?? "";
    const tabs = [...nav.matchAll(/<button\b([^>]*)>/g)].map((m) => m[1]);
    assert.deepEqual(tabs.map((a) => /aria-label="([^"]*)"/.exec(a)?.[1]), TABS.map((t) => t.label), label(v));
    const active = tabs.filter((a) => /aria-current="page"/.test(a));
    assert.equal(active.length, 1, label(v));
    assert.match(active[0], new RegExp(`aria-label="${TABS.find((t) => t.id === v.tab)!.label}"`), label(v));
  }
});

test("feature views show Under development with a named Back button", () => {
  for (const f of FEATURE_IDS) {
    const html = render(viewForFeature(f));
    assert.match(html, /Under development/, f);
    assert.match(html, /<button\b[^>]*aria-label="Back"/, f);
  }
});

test("More lists Vault, Audit log, Demo panel, Revoke as named buttons", () => {
  const html = render({ tab: "more", feature: null });
  for (const name of ["Vault", "Audit log", "Demo panel", "Revoke"]) assert.match(html, new RegExp(`<button\\b[^>]*aria-label="${name}"`), name);
});

test("every view shows the Concept demo label somewhere a user lands first", () => {
  assert.match(render({ tab: "home", feature: null }), /Concept demo/);
  assert.match(render({ tab: "more", feature: null }), /Concept demo/);
});

test("Home shows the demo layout, marked as demo data", () => {
  const html = render({ tab: "home", feature: null });
  for (const name of ["Profile", "Search", "Notifications", "Scan"]) assert.match(html, new RegExp(`aria-label="${name} \\(decoration, no action\\)"`), name);
  assert.match(html, /aria-label="Mandate wallet, Nino: 166\.80 ₾ left of 250\.00 ₾, Active, Demo account •••• 4821"/);
  assert.match(html, /aria-label="Spending: 83\.20 ₾/);
  assert.match(html, /aria-label="Rails: Bank hold on, Solana vault on"/);
  for (const name of ["Approvals", "Vault", "Audit log", "Demo panel", "Shop with agent", "Revoke mandate"]) assert.match(html, new RegExp(`<button\\b[^>]*aria-label="${name}"`), name);
  assert.match(html, /Demo data/);
});
