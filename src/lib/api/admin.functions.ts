import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { bindings } from "../bindings.server";
import { emailReady } from "../email.server";
import { maybeSendShipped, trackingUrlFor, type OrderRow } from "../orders.server";
import { activeGateway } from "../gateway.server";
import { creatorOrders, creatorStats, type CreatorStats } from "../creators.server";
import { recoveryList, type RecoveryItem, type RecoveryStats } from "../recovery.server";
import { normalizeCode, normalizePhone } from "../store";
import { safeEqual, secret } from "../secrets.server";

type Fail = { ok: false; code: string; message: string };
const fail = (code: string, message: string): Fail => ({ ok: false, code, message });

function checkPassword(password: string): Fail | null {
  const expected = secret("ADMIN_PASSWORD");
  if (!expected) return fail("admin_off", "ADMIN_PASSWORD abhi set nahi hai. Cloudflare → Worker → Settings → Variables and secrets mein set kariye.");
  if (!safeEqual(password, expected)) return fail("bad_password", "Password galat hai.");
  return null;
}

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().max(200) }))
  .handler(async ({ data }) => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    return {
      ok: true as const,
      setup: {
        database: Boolean(bindings().DB),
        payments: activeGateway() !== null,
        gateway: activeGateway() ?? "none",
        webhook: activeGateway() === "cashfree" ? true : Boolean(secret("RAZORPAY_WEBHOOK_SECRET")),
        email: emailReady(),
      },
    };
  });

export type AdminOrder = Omit<OrderRow, "view_token" | "items_json"> & {
  items: { name: string; pack: string; qty: number; sub: number }[];
};

export const adminListOrders = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().max(200), show: z.enum(["active", "all"]) }))
  .handler(async ({ data }): Promise<{ ok: true; orders: AdminOrder[] } | Fail> => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    const { DB } = bindings();
    if (!DB) return fail("db_off", "Database abhi ready nahi hai.");
    const sql =
      data.show === "active"
        ? "SELECT * FROM orders WHERE status NOT IN ('pending', 'failed') ORDER BY id DESC LIMIT 300"
        : "SELECT * FROM orders ORDER BY id DESC LIMIT 300";
    const { results } = await DB.prepare(sql).all<OrderRow>();
    const orders = (results ?? []).map((r) => {
      let items: AdminOrder["items"] = [];
      try {
        items = JSON.parse(r.items_json);
      } catch {
        items = [];
      }
      const { view_token: _t, items_json: _j, ...rest } = r;
      return { ...rest, items };
    });
    return { ok: true, orders };
  });

export const adminUpdateOrder = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      password: z.string().max(200),
      code: z.string().max(40),
      status: z.enum(["paid", "packed", "shipped", "delivered", "cancelled"]),
      courier: z.string().trim().max(40),
      awb: z.string().trim().max(60),
      trackingUrl: z.string().trim().max(300),
      note: z.string().trim().max(500),
    }),
  )
  .handler(async ({ data }) => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    const { DB } = bindings();
    if (!DB) return fail("db_off", "Database abhi ready nahi hai.");
    const tracking = /^https?:\/\//i.test(data.trackingUrl) ? data.trackingUrl : trackingUrlFor(data.courier, data.awb);
    if (data.status === "shipped" && !data.awb) {
      return fail("awb", "Shipped karne ke liye tracking number (AWB) daaliye.");
    }
    await DB.prepare(
      `UPDATE orders SET status = ?, courier = ?, awb = ?, tracking_url = ?, note = ?,
         shipped_at = CASE WHEN ? = 'shipped' AND shipped_at IS NULL THEN datetime('now') ELSE shipped_at END
       WHERE code = ? AND status NOT IN ('pending', 'failed')`,
    )
      .bind(data.status, data.courier, data.awb, tracking, data.note, data.status, data.code)
      .run();
    let shippedEmail = false;
    if (data.status === "shipped") shippedEmail = await maybeSendShipped(DB, data.code);
    return { ok: true as const, shippedEmail };
  });

export type { RecoveryItem, RecoveryStats };

// Customers who filled checkout but did not pay (last 7 days), for WhatsApp / call follow-up.
export const adminRecovery = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().max(200) }))
  .handler(async ({ data }): Promise<{ ok: true; items: RecoveryItem[]; stats: RecoveryStats } | Fail> => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    const { DB } = bindings();
    if (!DB) return fail("db_off", "Database abhi ready nahi hai.");
    const { items, stats } = await recoveryList(DB);
    return { ok: true, items, stats };
  });

export const adminMarkContacted = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().max(200), code: z.string().max(40), contacted: z.boolean() }))
  .handler(async ({ data }) => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    const { DB } = bindings();
    if (!DB) return fail("db_off", "Database abhi ready nahi hai.");
    await DB.prepare(
      `UPDATE orders SET contacted_at = CASE WHEN ? THEN datetime('now') ELSE NULL END
       WHERE code = ? AND status IN ('pending', 'failed')`,
    )
      .bind(data.contacted ? 1 : 0, data.code)
      .run();
    return { ok: true as const };
  });

// ---------- Creators (influencer codes), 10 Dec 2026 ----------

export type { CreatorStats };

export const adminListCreators = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().max(200) }))
  .handler(async ({ data }): Promise<{ ok: true; creators: CreatorStats[] } | Fail> => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    const { DB } = bindings();
    if (!DB) return fail("db_off", "Database abhi ready nahi hai.");
    return { ok: true, creators: await creatorStats(DB) };
  });

export const adminSaveCreator = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      password: z.string().max(200),
      id: z.number().int().optional(),
      code: z.string().max(40),
      name: z.string().trim().min(1).max(80),
      instagram: z.string().trim().max(60),
      phone: z.string().trim().max(16),
      email: z.string().trim().max(120),
      upi: z.string().trim().max(80),
      commission: z.number().int().min(0).max(1000),
      active: z.boolean(),
      note: z.string().trim().max(300),
    }),
  )
  .handler(async ({ data }) => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    const { DB } = bindings();
    if (!DB) return fail("db_off", "Database abhi ready nahi hai.");
    const code = normalizeCode(data.code);
    if (!/^[A-Z0-9-]{3,24}$/.test(code)) return fail("code", "Code 3 se 24 akshar ka ho: A-Z, 0-9 aur - (jaise SETHJI-RAHUL).");
    const phone = data.phone ? normalizePhone(data.phone) : "";
    if (phone && !/^[6-9]\d{9}$/.test(phone)) return fail("phone", "Mobile number 10 ankon ka daaliye (ya khaali chhodiye).");
    const instagram = data.instagram.replace(/^@/, "");
    try {
      if (data.id) {
        const old = await DB.prepare("SELECT code FROM creators WHERE id = ?").bind(data.id).first<{ code: string }>();
        if (!old) return fail("not_found", "Creator nahi mila.");
        if (old.code !== code) {
          const used = await DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE coupon_code = ?").bind(old.code).first<{ n: number }>();
          if ((used?.n ?? 0) > 0) return fail("code_locked", "Is code par orders aa chuke hain, isliye code badla nahi ja sakta. Naya creator banaiye.");
        }
        await DB.prepare(
          `UPDATE creators SET code = ?, name = ?, instagram = ?, phone = ?, email = ?, upi = ?, commission = ?, active = ?, note = ? WHERE id = ?`,
        )
          .bind(code, data.name, instagram, phone, data.email.toLowerCase(), data.upi, data.commission, data.active ? 1 : 0, data.note, data.id)
          .run();
      } else {
        await DB.prepare(
          `INSERT INTO creators (code, name, instagram, phone, email, upi, commission, active, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
          .bind(code, data.name, instagram, phone, data.email.toLowerCase(), data.upi, data.commission, data.active ? 1 : 0, data.note)
          .run();
      }
    } catch (error) {
      if (String(error).includes("UNIQUE")) return fail("dup", "Yeh code pehle se kisi aur creator ka hai.");
      throw error;
    }
    return { ok: true as const, code };
  });

export const adminCreatorOrders = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().max(200), code: z.string().max(40) }))
  .handler(async ({ data }) => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    const { DB } = bindings();
    if (!DB) return fail("db_off", "Database abhi ready nahi hai.");
    return { ok: true as const, orders: await creatorOrders(DB, data.code) };
  });

// Marks every delivered, unpaid-commission order of this creator as paid (after Tushar sends the UPI payment).
export const adminMarkCommissionPaid = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().max(200), code: z.string().max(40) }))
  .handler(async ({ data }) => {
    const bad = checkPassword(data.password);
    if (bad) return bad;
    const { DB } = bindings();
    if (!DB) return fail("db_off", "Database abhi ready nahi hai.");
    const code = normalizeCode(data.code);
    const due = await DB.prepare(
      `SELECT COUNT(*) AS n, COALESCE(SUM(commission), 0) AS amount FROM orders
       WHERE coupon_code = ? AND status = 'delivered' AND commission_paid_at IS NULL`,
    )
      .bind(code)
      .first<{ n: number; amount: number }>();
    await DB.prepare(
      `UPDATE orders SET commission_paid_at = datetime('now')
       WHERE coupon_code = ? AND status = 'delivered' AND commission_paid_at IS NULL`,
    )
      .bind(code)
      .run();
    return { ok: true as const, orders: due?.n ?? 0, amount: due?.amount ?? 0 };
  });

