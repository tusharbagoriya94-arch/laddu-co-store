import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { applySecurityHeaders } from "./lib/security-headers.server";
import { IG_SQL } from "./lib/ig-schema";
import { CREATOR_ORDER_COLUMNS, CREATOR_SQL } from "./lib/creator-schema";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

// Creates the orders table on the first request, so no manual SQL step is needed.
// The same SQL lives in migrations/0001_orders.sql.
let schemaReady: Promise<unknown> | undefined;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, view_token TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', items_json TEXT NOT NULL, items_total INTEGER NOT NULL, delivery INTEGER NOT NULL, total INTEGER NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL, state TEXT NOT NULL, pin TEXT NOT NULL, gift_message TEXT NOT NULL DEFAULT '', rzp_order_id TEXT, rzp_payment_id TEXT, courier TEXT NOT NULL DEFAULT '', awb TEXT NOT NULL DEFAULT '', tracking_url TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', emails_sent INTEGER NOT NULL DEFAULT 0, shipped_email_sent INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), paid_at TEXT, shipped_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_rzp_order ON orders (rzp_order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status)`,
];
// Columns added later (24 Nov 2026, payment-reminder feature). Added only if missing,
// so this is safe to run against the live database on every cold start.
const EXTRA_COLUMNS: [string, string][] = [
  ["reminder1_at", "TEXT"], // first "payment adhoora" email sent
  ["reminder2_at", "TEXT"], // second (last) reminder email sent
  ["contacted_at", "TEXT"], // Tushar marked the customer as contacted (WhatsApp / call)
  ["recovered_from", "TEXT"], // this order was placed from a reminder link for that older order code
  ["recovered_via", "TEXT"], // e1 / e2 = reminder email 1 / 2, wa = WhatsApp message
];
const EXTRA_SQL = [
  `CREATE TABLE IF NOT EXISTS email_optout (email TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE INDEX IF NOT EXISTS idx_orders_email ON orders (email)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders (phone)`,
];
type D1Like = {
  prepare: (sql: string) => { run: () => Promise<unknown>; all: <T>() => Promise<{ results?: T[] }> };
};
function ensureSchema(env: unknown) {
  const db = (env as { DB?: D1Like } | undefined)?.DB;
  if (!db) return Promise.resolve();
  if (!schemaReady) {
    schemaReady = (async () => {
      for (const sql of SCHEMA) await db.prepare(sql).run();
      const { results } = await db.prepare("PRAGMA table_info(orders)").all<{ name: string }>();
      const have = new Set((results ?? []).map((c) => c.name));
      for (const [name, type] of [...EXTRA_COLUMNS, ...CREATOR_ORDER_COLUMNS]) {
        if (!have.has(name)) await db.prepare(`ALTER TABLE orders ADD COLUMN ${name} ${type}`).run();
      }
      for (const sql of EXTRA_SQL) await db.prepare(sql).run();
      for (const sql of IG_SQL) await db.prepare(sql).run();
      for (const sql of CREATOR_SQL) await db.prepare(sql).run();
    })().catch((e) => {
      schemaReady = undefined;
      console.error("schema setup failed", e);
    });
  }
  return schemaReady;
}

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"}; try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    // No trailing slash: /policies/ -> /policies
    const url = new URL(request.url);
    if (url.pathname.length > 1 && url.pathname.endsWith("/") && (request.method === "GET" || request.method === "HEAD")) {
      url.pathname = url.pathname.replace(/\/+$/, "");
      return Response.redirect(url.toString(), 301);
    }
    try {
      await ensureSchema(env);
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return applySecurityHeaders(await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },

  // Cron triggers (wrangler.jsonc → triggers.crons):
  //  - every 15 min: the 1 h and 24 h "payment adhoora" reminder emails
  //  - every 5 min:  Instagram comment auto-like + auto-reply (src/lib/ig-comments.server.ts)
  async scheduled(controller: { cron?: string }, env: unknown, ctx: { waitUntil: (p: Promise<unknown>) => void }) {
    if (controller?.cron === "*/5 * * * *") {
      ctx.waitUntil(
        (async () => {
          await ensureSchema(env);
          const { runCommentBot } = await import("./lib/ig-comments.server");
          const result = await runCommentBot();
          console.log("instagram comments", JSON.stringify(result));
        })().catch((e) => console.error("instagram comments failed", e)),
      );
      return;
    }
    ctx.waitUntil(
      (async () => {
        await ensureSchema(env);
        const { runPaymentReminders } = await import("./lib/recovery.server");
        const result = await runPaymentReminders();
        console.log("payment reminders", JSON.stringify(result));
      })().catch((e) => console.error("payment reminders failed", e)),
    );
  },
};
