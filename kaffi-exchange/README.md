# Kaffi Exchange

MVP on/off-ramp web app exchanging **DJF** (Djibouti Franc, via Waafi mobile money) ↔
**USDT/USDC**. Modeled on the same manual-admin-validation business logic as Kaffi Pay:
there is no automated trading engine — an admin manually verifies that payment was
received (Waafi transfer or crypto deposit) and then releases the corresponding funds.

This app only **tracks orders** in Firestore for manual processing. It does **not**
perform any real blockchain transaction or payment-gateway integration.

## Tech stack

- Next.js (App Router, TypeScript) + Tailwind CSS
- Firebase JS SDK v10 — Firestore (data) + Firebase Authentication (admin login)
- Client-side Firebase usage (no custom backend) — admin writes are gated by
  Firestore Security Rules (`firestore.rules`), not just client-side checks

## 1. Create a Firebase project

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Add a **Web app** to the project (the `</>` icon) to get your config values.
3. Enable **Firestore Database** (production mode is fine — rules are provided below).
4. Enable **Authentication** > Sign-in method > **Email/Password**.

## 2. Configure environment variables

Copy the example file and fill in the values from your Firebase web app config:

```bash
cp .env.local.example .env.local
```

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

These are all public client-side identifiers (not secrets) — access control is
enforced by Firestore Security Rules and Firebase Auth, not by hiding these values.

## 3. Deploy Firestore Security Rules

Using the [Firebase CLI](https://firebase.google.com/docs/cli):

```bash
npm install -g firebase-tools   # if you don't already have it
firebase login
firebase init firestore         # select your project, accept defaults
firebase deploy --only firestore:rules
```

Or simply paste the contents of `firestore.rules` into **Firestore > Rules** in the
Firebase Console and click "Publish".

Rules summary:

- `config/*` (rates, limits, payout addresses): publicly readable (needed for the
  public swap widget), writable only by an authenticated user (admin).
- `orders`: publicly readable and creatable (a new order must be created with
  `status: 'pending'`), but only authenticated users (admins) can update
  (validate/reject) or delete an order.

## 4. Create the first admin user

There is **no public self-signup** for admins. Create the first admin manually:

1. Firebase Console > **Authentication** > **Users** > **Add user**.
2. Enter an email + password. That's it — that user can now sign in at `/admin`.
3. To add more admins later, repeat this step (or build an internal tool — out of
   scope for this MVP).

## 5. Seed the initial config documents

The app reads three config documents that must exist before the public widget can
quote rates: `config/exchangeRates`, `config/limits`, `config/payoutAddresses`.

**Option A — script** (after creating an admin user, since writes require auth):

```bash
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=yourpassword npm run seed
```

This writes placeholder values — edit them from `/admin/dashboard` (rates/limits) or
directly in the Firebase Console (`payoutAddresses`) before going live:

- `config/exchangeRates`: `{ usdtToDjf: 141.5, usdcToDjf: 141.5 }`
- `config/limits`: `{ minDjf: 5000, maxDjf: 2000000, minUsdt: 10, maxUsdt: 5000, minUsdc: 10, maxUsdc: 5000 }`
- `config/payoutAddresses`: `{ waafiReceiveNumber: "77000000", usdtDepositAddress: "TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX", usdcDepositAddress: "0xXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX" }`

**Option B — manual**: create these documents directly in the Firebase Console under
**Firestore Database** > collection `config`, with document IDs `exchangeRates`,
`limits`, and `payoutAddresses` and the fields above.

> **IMPORTANT:** `waafiReceiveNumber`, `usdtDepositAddress`, and `usdcDepositAddress`
> above are fake placeholders. Replace them with your real Waafi receiving number and
> real wallet deposit addresses before accepting real orders.

## 6. Run locally

```bash
npm install
npm run dev
```

- Public widget: [http://localhost:3000](http://localhost:3000)
- Admin login: [http://localhost:3000/admin](http://localhost:3000/admin)
- Admin dashboard (after login): `/admin/dashboard`

## Data model (Firestore)

- `config/exchangeRates`: `{ usdtToDjf: number, usdcToDjf: number, updatedAt: Timestamp }`
- `config/limits`: `{ minDjf, maxDjf, minUsdt, maxUsdt, minUsdc, maxUsdc: number }`
- `config/payoutAddresses`: `{ waafiReceiveNumber: string, usdtDepositAddress: string, usdcDepositAddress: string }`
- `orders/{id}`: `{ direction, sendCurrency, sendAmount, receiveCurrency, receiveAmount, rateUsed, walletAddress?, waafiNumber?, status, adminNote?, createdAt, updatedAt }`

## What's deliberately simplified for this MVP

- No automated payment verification — admin manually checks Waafi/wallet and clicks
  Valider/Rejeter in the dashboard.
- No email notifications, no SMS, no real-time order status push to the end user
  beyond what's shown immediately after submission.
- No pagination on the admin orders table (fine at MVP order volumes).
- No rate-limiting / anti-spam on public order creation.
- Only one admin role (no granular permissions) — anyone with a Firebase Auth
  account counts as a full admin per the security rules.

## Build

```bash
npm run build
```
