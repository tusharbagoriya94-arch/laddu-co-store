import type { D1Database } from "@cloudflare/workers-types";

import { COUPON_COMMISSION, COUPON_MIN_ORDER, COUPON_OFF, normalizeCode, rs } from "./store";

export { CREATOR_ORDER_COLUMNS, CREATOR_SQL } from "./creator-schema";

export type CreatorRow = {
  id: number;
  code: string;
  name: string;
  instagram: string;
  phone: string;
  email: string;
  upi: string;
  commission: number;
  active: number;
  note: string;
  created_at: string;
};

export type CouponResult =
  | { ok: true; code: string; off: number; commission: number; creatorName: string }
  | { ok: false; code: string; message: string };

const PAID_STATUSES = "('paid', 'packed', 'shipped', 'delivered')";

/**
 * Checks a creator code for this cart and customer.
 * phone/email are optional: the checkout page checks early without them, and the final
 * check at payment time always has them.
 */
export async function checkCoupon(
  DB: D1Database,
  rawCode: string,
  itemsTotal: number,
  customer?: { phone?: string; email?: string },
): Promise<CouponResult> {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, code, message: "Code daaliye." };
  const creator = await DB.prepare("SELECT * FROM creators WHERE code = ?").bind(code).first<CreatorRow>();
  if (!creator || !creator.active) return { ok: false, code, message: "Yeh code sahi nahi hai ya band ho chuka hai." };
  if (itemsTotal < COUPON_MIN_ORDER) {
    return {
      ok: false,
      code,
      message: `Yeh code ${rs(COUPON_MIN_ORDER)} ya usse zyada ke order par lagta hai. ${rs(COUPON_MIN_ORDER - itemsTotal)} ka aur saaman jodiye.`,
    };
  }
  const phone = customer?.phone ?? "";
  const email = (customer?.email ?? "").toLowerCase();
  if (phone || email) {
    if ((phone && creator.phone && phone === creator.phone) || (email && creator.email && email === creator.email.toLowerCase())) {
      return { ok: false, code, message: "Apna khud ka code apne order par nahi lag sakta." };
    }
    const used = await DB.prepare(
      `SELECT code FROM orders WHERE coupon_code != '' AND status IN ${PAID_STATUSES}
       AND ((? != '' AND phone = ?) OR (? != '' AND email = ?)) LIMIT 1`,
    )
      .bind(phone, phone, email, email)
      .first<{ code: string }>();
    if (used) {
      return { ok: false, code, message: "Aap creator code pehle ek baar use kar chuke hain. Code sirf ek baar lagta hai." };
    }
  }
  return { ok: true, code, off: COUPON_OFF, commission: creator.commission, creatorName: creator.name };
}

export type CreatorStats = CreatorRow & {
  paidOrders: number; // paid / packed / shipped / delivered
  deliveredOrders: number;
  earned: number; // commission on delivered orders
  paidOut: number; // commission already paid to the creator
  due: number; // earned − paid out
  sales: number; // total value of paid orders with this code
  months: { month: string; delivered: number; commission: number }[]; // last 6 months by delivery-eligible orders
};

export async function creatorStats(DB: D1Database): Promise<CreatorStats[]> {
  const { results: creators } = await DB.prepare("SELECT * FROM creators ORDER BY active DESC, id DESC").all<CreatorRow>();
  const { results: agg } = await DB.prepare(
    `SELECT coupon_code AS code,
       SUM(CASE WHEN status IN ${PAID_STATUSES} THEN 1 ELSE 0 END) AS paid_orders,
       SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered_orders,
       SUM(CASE WHEN status = 'delivered' THEN commission ELSE 0 END) AS earned,
       SUM(CASE WHEN status = 'delivered' AND commission_paid_at IS NOT NULL THEN commission ELSE 0 END) AS paid_out,
       SUM(CASE WHEN status IN ${PAID_STATUSES} THEN total ELSE 0 END) AS sales
     FROM orders WHERE coupon_code != '' GROUP BY coupon_code`,
  ).all<{ code: string; paid_orders: number; delivered_orders: number; earned: number; paid_out: number; sales: number }>();
  const { results: monthly } = await DB.prepare(
    `SELECT coupon_code AS code, strftime('%Y-%m', paid_at, '+330 minutes') AS month,
       COUNT(*) AS delivered, SUM(commission) AS commission
     FROM orders WHERE coupon_code != '' AND status = 'delivered' AND paid_at >= datetime('now', '-200 days')
     GROUP BY coupon_code, month ORDER BY month DESC`,
  ).all<{ code: string; month: string; delivered: number; commission: number }>();
  const byCode = new Map((agg ?? []).map((a) => [a.code, a]));
  return (creators ?? []).map((c) => {
    const a = byCode.get(c.code);
    const earned = a?.earned ?? 0;
    const paidOut = a?.paid_out ?? 0;
    return {
      ...c,
      paidOrders: a?.paid_orders ?? 0,
      deliveredOrders: a?.delivered_orders ?? 0,
      earned,
      paidOut,
      due: earned - paidOut,
      sales: a?.sales ?? 0,
      months: (monthly ?? []).filter((m) => m.code === c.code).slice(0, 6).map(({ month, delivered, commission }) => ({ month, delivered, commission })),
    };
  });
}

export async function creatorOrders(DB: D1Database, code: string) {
  const { results } = await DB.prepare(
    `SELECT code, name, city, status, total, discount, commission, commission_paid_at, paid_at
     FROM orders WHERE coupon_code = ? AND status IN ${PAID_STATUSES.replace(")", ", 'cancelled')")}
     ORDER BY id DESC LIMIT 200`,
  )
    .bind(normalizeCode(code))
    .all<{ code: string; name: string; city: string; status: string; total: number; discount: number; commission: number; commission_paid_at: string | null; paid_at: string | null }>();
  return results ?? [];
}
