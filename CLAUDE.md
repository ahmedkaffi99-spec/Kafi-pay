# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository shape

This repo is a **single self-contained HTML file**: `index-final-2-2.html`. There is no build system, package manager, bundler, server-side code, or test suite — the entire app (markup, CSS, and JavaScript) lives in this one file (~2,500 lines) and is meant to be opened/deployed as-is (e.g. uploaded to static hosting). There is no `package.json`, no `node_modules`, no linter config.

Because everything is in one file, "navigating the codebase" means jumping to the right section of `index-final-2-2.html` rather than the right file. The file is organized into clearly marked comment-banner sections (search for `═══` banners or function names below) in this order:

1. `<head>`: Firebase init (`type="module"` script) — sets up Firestore and exposes it as `window.db`/`window.fs*` helpers for the rest of the (non-module) script to use.
2. `<style>`: all CSS, using CSS variables defined on `:root` (`--bg`, `--gold`, `--text`, `--muted`, `--success`, `--error`, `--warning`).
3. `<body>`: three `.screen` divs (`#screen-login`, `#screen-client`, `#screen-admin`) plus `#screen-suivi` (order tracking) and modal overlays (`#correction-modal`, `#order-detail-modal`). Only one `.screen` has `.active` at a time; `showScreen(id)` toggles this.
4. Final `<script>` (non-module, classic): all app logic — state, navigation, Firestore sync, forms, admin dashboard, SMS auto-matching, USSD payment helper, charts.

## Running / testing locally

There is no dev server or build step required.

- Open `index-final-2-2.html` directly in a browser (or serve the directory with any static file server, e.g. `python3 -m http.server`) to run the app.
- There are no automated tests, linters, or CI configured in this repo. Verify changes manually in a browser — check the client flow (deposit/withdrawal forms), the admin flow (`?admin` / `#admin` / triple-tap the logo), and the order-tracking screen.
- The app talks to a live Firebase project (`kaffi-pay`) configured inline in the `<head>` script — there is no local/mock backend. Be careful: testing against this file talks to **production Firestore data** unless you swap in different Firebase config.

## High-level architecture

**Kaffi Pay** is a French-language web app for converting between Waafi (mobile money) and 1xBet account balance in Djibouti. It has three roles, all served from the same HTML/JS, gated by client-side checks:

- **Client** (default screen): submit a "Dépôt" (deposit — send Waafi, receive 1xBet credit) or "Retrait" (withdrawal — send 1xBet, receive Waafi) order via tabs in `#screen-client`. Each submission creates an order with a generated `orderId`/`ref` and shows the `#screen-suivi` tracking screen (`showSuivi`/`renderSuivi`) that live-updates via the Firestore listener.
- **Admin/Agent**: reached via `?admin` query, `#admin` hash, a path containing `admin`, or triple-tapping the client logo (`clientLogoTap`). Logs in via `doLogin()` against either the hardcoded `CREATOR` account (password checked via a hashed comparison in `_checkPass`) or an `agents` list stored in Firestore (`config/agents` doc). Roles are arbitrary strings set on each agent record (e.g. "Créateur" vs. agent roles); `currentUser.isCreator` gates creator-only UI like adding/removing agents.
- **Admin pages**: `showPage(p)` switches between `dashboard`, `orders`, `reserves`, `agents`, `notifs` inside `#screen-admin`; the active page is also persisted to the URL hash (`#admin-<page>`) so reloading/login restores it.

### Data model (Firestore, no local backend)

All persistent state lives in Cloud Firestore (project `kaffi-pay`), accessed through `window.db` and the `window.fs*` wrapper functions set up in the module script in `<head>`:

- `orders` collection — every deposit/withdrawal order. Synced in real time via `listenTxs()` → `onSnapshot`, cached client-side in `_txsCache`, and sorted client-side (no Firestore index required). Key fields: `orderId`/`ref`, `type` (`'Dépôt'` | `'Retrait'`), `montant`, `status` (`'En attente'` | `'Confirmé'` | `'Rejeté'` | `'Correction'`), plus type-specific fields (`userId1xBet`/`waafitranfertID` for deposits, `withdrawalCode`/`waafiNumber` for withdrawals).
- `config/agents` doc — list of agent login credentials/roles, loaded via `loadAgentsFromFirestore()`, written via `saveAgents()`.
- `config/reserves` doc — current 1xBet/Waafi float balances (`r1x`, `rW`) and their "base" values used for reserve math, loaded via `loadReservesFromFirestore()`, written via `saveReservesData()`.
- `waafi_notifications` collection — inbound SMS-derived documents pushed by an external **MacroDroid** Android automation (forwarding Waafi payment SMS notifications straight into this Firestore collection via the REST API; see `MACRO_URL`/`MACRO_BODY` and `testMacroDroid()`). The app listens to this collection (`startSmsListener()`) and auto-matches/confirms pending deposit orders against incoming SMS text (`traiterSmsWaafi`, `extraireTransferId`, `extraireMontant`, `extraireNumeroExp`).

There is no offline-first design beyond an in-memory cache (`_txsCache`, `_agentsCache`, `_reservesCache`); Firestore is the source of truth and the UI reacts to snapshot listeners.

### Key flows worth understanding before changing logic

- **Reserve accounting** (`calcAndUpdateReserves`): reserves are *derived*, not stored incrementally — recomputed from scratch each time from `base1x`/`baseW` plus the sum of all confirmed deposits/withdrawals. A deposit (client sends Waafi, gets 1xBet) decreases the 1xBet reserve and increases the Waafi reserve; a withdrawal does the opposite. Alerts fire when `r1x < 10000` or `rW < 8000` (`checkAlert`).
- **Auto-rejection timer**: every new deposit order starts a 10-minute timer (`demarrerTimerRejet`) that auto-marks it `'Rejeté'` if still `'En attente'` when it fires — meant to model "no payment SMS arrived in time."
- **SMS-to-order matching**: `traiterSmsWaafi` parses free-text SMS bodies for a Waafi `Transfer-Id`, amount, and sender number, then matches against pending (`'En attente'`) deposit orders by Transfer-ID (preferred) or amount+phone number combo, auto-confirming on match and logging a notification either way (`pushNotif`).
- **USSD payment helper** (`executerPaiementWaafi`): builds a `tel:*200*1*2*<numero>*<montant>%23` USSD dial string used by admins to manually trigger Waafi payouts for withdrawal orders from their phone (`boutonPaiementRetrait`).
- **In-app notification log** (`_notifsLog` / `pushNotif` / `renderNotifs`): a session-only (non-persisted) admin notification feed, separate from browser `Notification` API calls (`sendNotif`) and from the toast system (`showToast`).

### Conventions specific to this file

- All UI strings, comments, and section banners are in **French** — keep new user-facing text and comments consistent with that.
- Functions are attached implicitly to the global scope (classic script, `function foo(){}`), and HTML elements call them directly via inline `onclick="..."` handlers — there is no event delegation or framework. New interactive elements should follow the same `onclick`/`id`-lookup pattern already used throughout.
- Order references (`orderId`/`ref`) are generated client-side as `String(20260 + Math.floor(Date.now()/1000) % 100000)` — not a true unique ID, just a short human-friendly reference number.
- Status strings (`'En attente'`, `'Confirmé'`, `'Rejeté'`, `'Correction'`) are used as literal string comparisons throughout (filtering, styling via `tx-status` classes, reserve math) — if you add a new status, you must update every place that switches on these strings (`txHTML`, `renderAllTx`, `calcAndUpdateReserves`, `updateStatus`).
- The admin password check (`_checkPass`) is a simple client-side reversible-encoding "hash" (base64 of char codes converted to hex) compared against a hardcoded value in `CREATOR._h` — this is not cryptographically secure and is purely a basic deterrent, not real authentication. Treat any "auth" in this file as client-side UX gating, not a security boundary; real access control would need to live in Firestore security rules (not present in this repo).
