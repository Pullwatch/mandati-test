# STATUS-L1

## Done
- packages/shared v0: schemas, money/ids, Ed25519 signing, audit chain, 12 fixtures, 9 contract tests green.
- docs/API.md v0 (Gateway, approver, Solana final; TBC sim, agent, merchants drafted for koiafk).
- services/gateway v0 on :4000 (Hono + node:sqlite, `./data/gateway.db`): every Gateway endpoint in docs/API.md, rules R-MANDATE..R-STEPUP, per-mandate lock (no overspend under concurrency), idempotency, STEP_UP approvals with re-check, rail calls (TBC hold / Solana pay), /rail-events state machine, hash-chained audit + /audit/verify tied to the mandate hash. 23 tests green. Curl smoke test OK.
- services/approver-bot v0 on :4600: Georgian Telegram message with approve/deny buttons, long polling, only TELEGRAM_CHAT_ID may press, outcome shown in chat; mock mode + POST /dev/press without a token. 9 tests incl. in-process e2e with the real Gateway. Live mock run: STEP_UP -> message -> press -> Gateway acted.
- scripts/dev/demo.ts: `node scripts/dev/demo.ts run|health|mandate|pay|press|rail-event|status|audit` drives the whole Gateway story by hand (DEV fixture key; rail-event is a labelled MOCK of K1's relay). Verified live against gateway + bot.

- Gateway revoke now reaches lock #2: POST /mandates/:id/revoke also calls solana-adapter POST /vaults/:id/revoke when the mandate has the solana rail (best effort, logged; repeat revoke retries it). Response shape unchanged ({ mandateId, status: "revoked" }); no API shape change, so nothing for DECISIONS.md. Test extended (23 green).
- GATE 1 (H6) PASSED on main @ e651774 + revoke fix, 2026-12-05 ~11:20 UTC. All up: gateway 4000, tbc-sim 4100 (mock), shops 5001-5003 (mock), solana-adapter 4300 (devnet), approver-bot 4600 (mock). Mandate mnd_2pkw8ppx1dsn3dvqrab4 (250 GEL, step-up 80, tbc+solana; vault 8Bcd3GKZur3JXLa6toSNENF1iW89YXQLdBWw3jaifwdH created at registration). By curl: POST /payments/authorize grocery 59.40 -> ALLOW (live shop quote) -> order held (hold_94e81c7f99cc7ef8e81e) -> tbc-sim capture -> relay -> order captured; budget spent 59.40; /audit/verify ok.
  Same run, rest of the story: pharmacy 94.30 STEP_UP (threshold only, price verified) -> mock press approve -> held; injected 240 to kutaisi-market -> BLOCK (MERCHANT_NOT_ALLOWED + BUDGET_EXCEEDED); price-jump -> STEP_UP PRICE_CHANGED -> deny -> blocked; grocery on solana -> ALLOW -> captured on devnet (3kz7hCsN...); Gateway revoke -> vault revoked on-chain (4Cn1nvrm...). Audit: 18 entries, chain intact.
  Note: on a fresh pull run `pnpm install` (new packages from K1 are not linked otherwise; merchants crashed with ERR_MODULE_NOT_FOUND until then).
- 2026-12-05 on main @ 99517ac with devnet keys: `pnpm redteam` 8/8 PASS (scenario 1: 422 VAULT_REJECTED MerchantNotAllowed). Agent :4500 against the Gateway: run 1 pharmacy 9.60 + grocery 11.90 ALLOW -> held, kutaisi-market 6 flagged / 0 orders; run 2 pharmacy 138.00 STEP_UP -> agent awaiting_approval -> mock /dev/press approve -> agent saw held -> done. Audit 10 entries intact.
- Found: `pnpm dev` crashes with no root .env (`node --watch --env-file-if-exists` tries to watch a missing file, ENOENT). Workaround: create .env. Also .env.example's AGENT_KEYPAIR_PATH=./.keys/agent.json overrides the adapter default ~/mandati-keys/agent.json, so a copy of .env.example makes the adapter "unconfigured". Both matter for H20 (fresh clone).

- apps/web/app/control/phone step 1 (Demo Bank concept): route /control/phone, phone frame (bezel on desktop, full screen <=500px), status bar (clock; static signal/battery), home indicator, dark theme, no zoom, touch rules (44px targets, pressed state, no select on controls). Content area empty. Type-check + build + web tests (11) green.

- phone step 2: features.ts FEATURES map (8 features, all under_development), reusable Under development screen with back, ?feature=<id> opens one until the home screen exists. 7 tests (node --test "app/control/phone/*.test.ts" from apps/web; not in pnpm test, whose glob is K2's test/ folder).

- phone step 3: 4-tab bar (Home, Payments, Approvals, More) with icons, labels, active state; Home lists Mandate + Shop, More lists Vault, Audit, Demo panel, Revoke; every feature opens Under development; Back + phone back gesture (history entries); URL ?tab= / ?feature=. 20 phone tests incl. render test: every control in every view has an accessible name, icons hidden, one active tab.

- phone step 4: Home layout with static MOCK data (demoData.ts, labelled "Demo data"): decoration header (avatar, search, bell, scan), Mandate wallet card (Nino, 166.80 of 250.00 GEL, Active, masked demo account), Spending (per-rail segments) + Rails cards, tiles (Approvals, Vault, Audit, Demo panel), Shop with agent, Revoke mandate. Every card opens its feature (Under development). 29 phone tests; checked in headless Chrome at phone and desktop size.

- phone step 5: wallet card + Mandate screen live from GET /mandates/:id, Payments tab live from GET /orders?mandateId= (merchant, amount, state, rail chip; loading/error/retry/empty/no-mandate). Uses K2's lib/api.ts client and lib/session.ts read-only (no edits). Mandate id: ?mandate=mnd_... else the wallet app's live session. FEATURES mandate + payments = ready (verified live 2026-12-06 against gateway on mnd_eq9mags4kh9bf9gsghdn: 3 tbc orders + 1 solana devnet capture). Spending/Rails cards still static demo, labelled. 42 phone tests (mocked HTTP + render states).

- phone step 6: Approvals tab, read-only (decision by Luka 2026-12-06: deciding stays in Telegram; proxy keeps refusing POST /approvals/:id/decide). Pending list = GET /orders (approvalId) + GET /approvals/:id, polled every 4 s; Approve/Deny buttons say "... in Telegram" and show a hint; decided cards show the result (approved -> on hold / paid / blocked by rules; denied; expired) + a result banner when a pending one gets decided; swipe-to-dismiss (hide on this phone only, Undo, plus a Hide button). FEATURES approvals = ready: verified live on mnd_rjp5tq4155k95xnywdst in headless Chrome (2 pending -> mock Telegram approve -> banner + Decided card -> swipe -> Undo bar). 53 phone tests.

- phone step 7: Vault screen (solana-adapter GET /vaults/:id through the proxy; vault, program 7jJg... and each Solana payment tx as devnet Explorer links built only from validated base58; vault mandateHash checked against the signed mandate) and Audit screen (GET /audit list, Verify chain = GET /audit/verify + re-check on the phone with shared verifyAuditChain; first broken entry marked). FEATURES vault + audit = ready: verified live on mnd_rjp5tq4155k95xnywdst (hash matches; chain intact 10 entries; devnet RPC: program executable, vault owned by program, tx finalized). Broken-chain path covered by tests only (tampered chain built with appendAudit). 68 phone tests.

- phone step 8: Demo panel = live service status (GET /<service>/health via the proxy: gateway, agent, tbc, solana); shop knobs, simulator faults, Gateway on/off and the bypass demo listed as Under development (no endpoints for knobs/faults/switch; bypass needs direct rail calls the proxy refuses on purpose, same reasoning as step 6). Revoke = bottom-sheet confirm (modal dialog, Cancel focused first, Escape/backdrop close), POST /mandates/:id/revoke, then reads back vault (revoked on-chain?), bank holds left in place and pending approvals; retry button only when the vault is not confirmed revoked. FEATURES demoPanel + revoke = ready: verified live on mnd_09a2tzwn15tkajyv8h2a (Gateway revoked, vault revoked=true, next payment BLOCK MANDATE_REVOKED). Only shop stays under_development. 78 phone tests.

- phone step 9 (touch polish): pull-down-to-refresh on Home (touch + mouse; re-reads wallet and session), sheet swipe-down to close, pinch blocked for iOS Safari too (gesture/2-finger touchmove), no page scroll/bounce behind the frame (html/body:has(.ph-stage)), momentum scroll + overscroll contain kept. No hover-only actions (none found). Checked in Chrome device mode (390x844, dpr 3, touch emulation, real touch events): frame full screen, page never scrolls, no tap target under 44px on any screen, pull/short-pull/scrolled-pull, card swipe vs vertical drag, sheet short/long drag, pinch scale stays 1; desktop bezel + mouse pull OK. Not tried on a physical phone. Tests: 81 phone + full pnpm test green (solana-adapter 1 skipped: needs anchor build).

## Next
- H10 with K2: agent pays through POST /payments/authorize only; shapes unchanged.
- Open question (product): revoking a mandate does not release TBC holds already placed (pharmacy hold stayed "held"). tbc-sim has POST /holds/:id/release; decide whether revoke should release un-captured holds.
- Try the bot with a real Telegram token (Luka: create bot via @BotFather, put TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID in .env).
- apps/web/app/control/phone: next steps as Luka gives them.
- apps/web/app/control: control panel (mandate status, orders, audit verify).

## Blocked
- Nothing.

## Needed from the other side
- koiafk (K1), optional for the Demo panel: dev-only knob endpoints on shops (price jump, poisoned text, out of stock) and tbc-sim (decline hold, fail capture), plus a proxy allow-list decision for them; until then they show Under development.
- Product note: Gateway GET /orders?mandateId=<unknown> answers [] (not 404), so the phone shows "No payments yet" for an unknown mandate; the wallet card shows the 404 correctly.
- koiafk: apps/web/next-env.d.ts flips between .next/types and .next/dev/types on every build/dev run; please gitignore it. Optional: widen the web test glob so app/control/phone/*.test.ts runs in pnpm test.
- koiafk: review docs/API.md sections TBC sim, Agent, Merchants and the RailEvent shape; confirm or edit, then log in DECISIONS.md.
