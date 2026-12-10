// Kept free of imports so src/server.ts can load it without pulling store code into the Worker entry.
// Creator (influencer) codes. Added 10 Dec 2026.
// - creators: one row per creator, with their code.
// - orders.coupon_code / discount / commission / commission_paid_at: set on the order at checkout.
// Tables and columns are created on start by src/server.ts (additive only).

export const CREATOR_SQL = [
  `CREATE TABLE IF NOT EXISTS creators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    instagram TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    upi TEXT NOT NULL DEFAULT '',
    commission INTEGER NOT NULL DEFAULT 40,
    active INTEGER NOT NULL DEFAULT 1,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_coupon ON orders (coupon_code)`,
];

export const CREATOR_ORDER_COLUMNS: [string, string][] = [
  ["coupon_code", "TEXT NOT NULL DEFAULT ''"], // creator code used on this order
  ["discount", "INTEGER NOT NULL DEFAULT 0"], // ₹ taken off the products total
  ["commission", "INTEGER NOT NULL DEFAULT 0"], // ₹ owed to the creator once the order is delivered
  ["commission_paid_at", "TEXT"], // when Tushar paid the creator for this order
];
