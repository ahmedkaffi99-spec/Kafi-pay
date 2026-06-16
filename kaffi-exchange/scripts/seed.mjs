// Simple one-off seed script for the initial Firestore config documents.
//
// Usage:
//   1. Make sure .env.local is filled in with your real Firebase project config.
//   2. Run: node scripts/seed.mjs
//
// This uses the same client Firebase SDK as the app (no service account needed),
// so it will respect firestore.rules. Since config/* docs require an authenticated
// write, you must pass the email/password of an existing admin user via env vars:
//
//   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=yourpassword node scripts/seed.mjs
//
// All values below are placeholders — edit them (or edit them later from
// /admin/dashboard) before going live.

import { readFileSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";

function loadEnvLocal() {
  try {
    const content = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const [key, ...rest] = trimmed.split("=");
      if (key && !process.env[key]) {
        process.env[key] = rest.join("=").trim();
      }
    }
  } catch {
    console.warn("No .env.local found — relying on existing process env vars.");
  }
}

loadEnvLocal();

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function main() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error(
      "Missing ADMIN_EMAIL / ADMIN_PASSWORD env vars. Create an admin user first via " +
        "Firebase Console > Authentication, then re-run:\n" +
        "  ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=yourpassword node scripts/seed.mjs"
    );
    process.exit(1);
  }

  await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);

  await setDoc(doc(db, "config", "exchangeRates"), {
    usdtToDjf: 141.5,
    usdcToDjf: 141.5,
    updatedAt: serverTimestamp(),
  });

  await setDoc(doc(db, "config", "limits"), {
    minDjf: 5000,
    maxDjf: 2000000,
    minUsdt: 10,
    maxUsdt: 5000,
    minUsdc: 10,
    maxUsdc: 5000,
  });

  await setDoc(doc(db, "config", "payoutAddresses"), {
    waafiReceiveNumber: "77000000",
    usdtDepositAddress: "TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    usdcDepositAddress: "0xXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  });

  console.log("Seed complete: config/exchangeRates, config/limits, config/payoutAddresses written.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
