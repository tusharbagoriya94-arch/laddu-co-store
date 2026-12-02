import type { D1Database } from "@cloudflare/workers-types";

import { bindings } from "./bindings.server";
import { emailReady, sendPlainOwnerEmail } from "./email.server";
import { secret } from "./secrets.server";

// Instagram comment auto-like + auto-reply for @laddu_co (added 2 Dec 2026).
//
// How it works: the cron (every 5 min, see server.ts) reads the latest posts and their comments through
// Meta's official Instagram API (Facebook Login), then for each new comment:
//   - normal / devotional / praise comment  -> like it + reply with a short, varied message
//   - "order / price / link ..." comment    -> like only (Meta Business Suite's "Comment to message"
//                                              automation already replies to those)
//   - complaint / negative comment          -> no like, no reply, emailed to the owner instead
//   - spam (links, "promote", "followers")  -> ignored
// Every action is stored in D1 (ig_comments), and /api/ig-replies shows them (admin password).
//
// Secrets (Cloudflare → Worker → Settings → Variables and secrets):
//   IG_ACCESS_TOKEN  required. A never-expiring System User token from Meta Business Settings with
//                    instagram_basic, instagram_manage_comments, instagram_manage_engagement,
//                    pages_show_list, pages_read_engagement.
//   IG_USER_ID       optional. Found automatically from the token if not set.
//   IG_AUTOREPLY     optional. "off" pauses everything; "like" = like only; "reply" = reply only (no likes).

const GRAPH = "https://graph.facebook.com/v27.0";
const LOOKBACK_DAYS = 7; // comments older than this are never touched
const MAX_POSTS = 12; // latest posts checked each run
const MAX_REPLIES_PER_RUN = 6; // ~70 replies an hour at most, so it never looks like a spam burst
const MAX_LIKES_PER_RUN = 25;
const PAUSE_MS = 3000; // Meta locks the account for 1 h after 50 like calls in 5 s; stay far below

export { IG_SQL } from "./ig-schema";

// ---------- reply wording (no prices, no "prasad", no claims) ----------
type Category = "live" | "timing" | "devotional" | "praise" | "number" | "question" | "default" | "order" | "negative" | "spam" | "own";

const REPLIES: Record<"live" | "timing" | "devotional" | "praise" | "number" | "question" | "default", string[]> = {
  // Questions about live darshan (Ad 42 tip 5). Source: utsav.gov.in (Ministry of Tourism).
  live: [
    "YouTube par \"Shri Sanwaliya Seth Mandir Mandal\" search kijiye, wahan live darshan hote hain 🙏",
    "Live darshan ke liye YouTube par Shri Sanwaliya Seth Mandir Mandal ka channel dekhiye 🙏 Jai Shri Sanwariya Seth",
  ],
  // Darshan timing questions (Ad 42 tip 2). Source: utsav.gov.in, Incredible India.
  timing: [
    "Darshan: subah 5:30 se dopahar 12 baje tak, aur dopahar 2:30 se raat 11 baje tak 🙏 (tyohar par samay badal sakta hai)",
    "Mangla aarti subah 5:30 baje. Darshan subah 5:30–12 aur dopahar 2:30–raat 11 baje 🙏",
  ],
  devotional: [
    "Jai Shri Sanwariya Seth 🙏",
    "Jai ho Seth ji ki 🙏✨",
    "Seth ji sabki manokamna poori karein 🙏",
    "Bolo Sanwariya Seth ki jai 🙏🌼",
    "Jai Shri Sanwariya Seth! Aapka bahut dhanyavaad 🙏",
    "Seth ji ki kripa sab par bani rahe 🙏",
  ],
  praise: [
    "Bahut-bahut dhanyavaad! ❤️🙏",
    "Aapko pasand aaya, humein bahut khushi hui 😊🙏",
    "Thank you ji! Aise hi jude rahiye ❤️",
    "Dhanyavaad! Video share zaroor kijiye 🙏",
    "Aapke pyaar ke liye shukriya 🙏✨",
  ],
  number: [
    "Wah! 🙏 Poori video dekhne ke liye dhanyavaad",
    "Badhiya jawab! 😊 Jai Shri Sanwariya Seth 🙏",
    "Bahut khoob! 🙏 Aise hi jude rahiye",
  ],
  question: [
    "Dhanyavaad 🙏 Aur jaankari ke liye humein 8000501112 par sampark karein.",
    "Accha sawal 🙏 Aap humein 8000501112 par call/WhatsApp kar sakte hain.",
  ],
  default: [
    "Dhanyavaad ji 🙏 Jai Shri Sanwariya Seth",
    "Aapka bahut shukriya 🙏",
    "Jude rahne ke liye dhanyavaad 🙏✨",
    "Dhanyavaad! 🙏 Aise hi pyaar banaye rakhiye",
  ],
};

const ORDER_WORDS = ["order", "price", "rate", "link", "chahiye", "kaise", "kitne ka", "kitne ki", "buy", "kharid"];
const NEGATIVE_WORDS = [
  "fake", "fraud", "scam", "bekar", "bakwas", "ghatiya", "worst", "kharab", "refund", "complaint", "problem",
  "nahi aaya", "nahi mila", "nhi aaya", "nhi mila", "late", "dhokha", "chor", "loot", "cheat", "galat", "wrong",
  "jhooth", "jhoot", "bewakoof", "pakhand", "andhvishwas", "business bana", "dhanda",
  "बेकार", "बकवास", "घटिया", "फर्जी", "फ़र्ज़ी", "नकली", "धोखा", "चोर", "लूट", "झूठ", "पाखंड", "धंधा", "नहीं आया", "नहीं मिला",
];
const SPAM_WORDS = ["http", "www.", ".com", ".in/", "promote", "promotion", "followers", "dm for", "dm me", "collab", "earn", "crypto", "giveaway", "check my", "check out my"];
const DEVOTIONAL_WORDS = ["jai", "jay", "जय", "sanwar", "sanwal", "saanwar", "sawariya", "sawaliya", "सांवर", "सांवल", "seth", "सेठ", "radhe", "radhey", "krishna", "kanha", "shyam", "ram ram", "🙏", "hare"];
const PRAISE_WORDS = ["kya baat", "nice", "good", "great", "wow", "wah", "waah", "badhiya", "badiya", "accha", "achha", "acha", "sundar", "mast", "beautiful", "awesome", "love", "superb", "jabardast", "zabardast", "best", "osm", "❤", "😍", "👌", "👍", "🔥", "💯", "♥", "🥰", "😊"];
const QUESTION_WORDS = ["?", "kab", "kaha", "kahan", "kitna", "kitne", "kya", "kaun", "kaunsa", "kis", "timing", "samay", "kaise",
  "क्या", "कब", "कहाँ", "कहां", "कैसे", "कितना", "कितने", "कौन", "किस", "किधर"];
const LIVE_WORDS = ["live", "youtube", "channel", "लाइव", "यूट्यूब", "चैनल"];
const TIMING_WORDS = ["timing", "time", "samay", "aarti", "arti", "khulta", "khulte", "band hota", "समय", "टाइम", "आरती", "खुलता", "खुलते"];

// Latin words match whole words only ("late" must not match "chocolate", "earn" not "learn");
// Hindi script, emoji and symbols match anywhere.
function has(text: string, words: string[]) {
  return words.some((w) =>
    /^[a-z ]+$/.test(w) ? new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(text) : text.includes(w),
  );
}

export function categorize(raw: string, username: string, ownUsername: string): Category {
  if (ownUsername && username.toLowerCase() === ownUsername.toLowerCase()) return "own";
  const text = ` ${raw.toLowerCase().replace(/\s+/g, " ").trim()} `;
  if (has(text, SPAM_WORDS) && !text.includes("ladduco")) return "spam";
  if (has(text, NEGATIVE_WORDS)) return "negative";
  if (has(text, ORDER_WORDS)) return "order";
  if (/^\s*(no\.?\s*|number\s*|#)?[1-5]\s*$/.test(raw.toLowerCase())) return "number";
  const asks = has(text, QUESTION_WORDS);
  if (asks && has(text, LIVE_WORDS)) return "live";
  if (asks && has(text, TIMING_WORDS)) return "timing";
  if (has(text, DEVOTIONAL_WORDS)) return "devotional";
  if (has(text, PRAISE_WORDS)) return "praise";
  if (!/[a-zऀ-ॿ]/i.test(raw)) return "praise"; // emoji-only
  if (asks) return "question";
  return "default";
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function pickReply(cat: keyof typeof REPLIES, commentId: string, usedOnPost: Set<string>) {
  const list = REPLIES[cat];
  const start = hash(commentId) % list.length;
  for (let i = 0; i < list.length; i++) {
    const r = list[(start + i) % list.length];
    if (!usedOnPost.has(r)) return r;
  }
  return list[start];
}

// ---------- Graph API ----------
type GraphError = { error?: { message?: string; code?: number } };

async function graph<T>(path: string, token: string, init?: { method?: string; params?: Record<string, string> }): Promise<T> {
  const method = init?.method ?? "GET";
  const params = new URLSearchParams(init?.params ?? {});
  let res: Response;
  if (method === "GET") {
    params.set("access_token", token);
    res = await fetch(`${GRAPH}${path}?${params}`);
  } else {
    res = await fetch(`${GRAPH}${path}`, {
      method,
      headers: { "content-type": "application/x-www-form-urlencoded", authorization: `Bearer ${token}` },
      body: params.toString(),
    });
  }
  const body = (await res.json().catch(() => ({}))) as T & GraphError;
  if (!res.ok || body.error) {
    throw new Error(`Graph ${method} ${path}: ${res.status} ${body.error?.message ?? ""}`.slice(0, 300));
  }
  return body;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let cachedAccount: { id: string; username: string } | null = null;

async function igAccount(token: string) {
  if (cachedAccount) return cachedAccount;
  const fixed = secret("IG_USER_ID");
  if (fixed) {
    const me = await graph<{ id: string; username?: string }>(`/${fixed}`, token, { params: { fields: "id,username" } });
    cachedAccount = { id: me.id, username: me.username ?? "" };
    return cachedAccount;
  }
  const pages = await graph<{ data: { instagram_business_account?: { id: string; username?: string } }[] }>("/me/accounts", token, {
    params: { fields: "instagram_business_account{id,username}", limit: "50" },
  });
  const found = pages.data.map((p) => p.instagram_business_account).find((a) => a?.id);
  if (!found) throw new Error("No Instagram account found for this token (is the Page + @laddu_co assigned to the System User?)");
  cachedAccount = { id: found.id, username: found.username ?? "" };
  return cachedAccount;
}

type IgMedia = { id: string; timestamp: string; comments_count?: number; permalink?: string };
type IgComment = {
  id: string;
  text?: string;
  username?: string;
  timestamp: string;
  replies?: { data: { username?: string }[] };
};

export type RunSummary = {
  ok: boolean;
  skipped?: string;
  account?: string;
  postsChecked?: number;
  newComments?: number;
  liked?: number;
  replied?: number;
  flagged?: number;
  errors?: string[];
};

function mode() {
  const m = secret("IG_AUTOREPLY").toLowerCase();
  if (m === "off") return "off";
  if (m === "like") return "like";
  if (m === "reply") return "reply";
  return "on";
}

export function igReady() {
  return Boolean(secret("IG_ACCESS_TOKEN"));
}

export async function runCommentBot(): Promise<RunSummary> {
  const { DB } = bindings();
  const token = secret("IG_ACCESS_TOKEN");
  if (!DB) return { ok: false, skipped: "no database" };
  if (!token) return { ok: true, skipped: "IG_ACCESS_TOKEN not set yet" };
  if (mode() === "off") return { ok: true, skipped: "paused (IG_AUTOREPLY=off)" };

  const summary: RunSummary = { ok: true, postsChecked: 0, newComments: 0, liked: 0, replied: 0, flagged: 0, errors: [] };
  const flaggedForEmail: { username: string; text: string; permalink: string }[] = [];
  try {
    const acct = await igAccount(token);
    summary.account = acct.username || acct.id;
    const media = await graph<{ data: IgMedia[] }>(`/${acct.id}/media`, token, {
      params: { fields: "id,timestamp,comments_count,permalink", limit: String(MAX_POSTS) },
    });
    const since = Date.now() - 30 * 24 * 3600 * 1000;
    const cutoff = Date.now() - LOOKBACK_DAYS * 24 * 3600 * 1000;

    for (const m of media.data) {
      if (Date.parse(m.timestamp) < since) continue;
      const count = m.comments_count ?? 0;
      const seen = await DB.prepare("SELECT comments_seen FROM ig_media WHERE id = ?").bind(m.id).first<{ comments_seen: number }>();
      if (seen && seen.comments_seen === count) continue;
      summary.postsChecked!++;

      const comments = await graph<{ data: IgComment[] }>(`/${m.id}/comments`, token, {
        params: { fields: "id,text,username,timestamp,replies{username}", limit: "50" },
      });
      const usedOnPost = new Set<string>();
      let allDone = true;

      for (const c of comments.data) {
        const done = await DB.prepare("SELECT id FROM ig_comments WHERE id = ?").bind(c.id).first();
        if (done) continue;
        if (Date.parse(c.timestamp) < cutoff) continue;
        if ((summary.liked ?? 0) + (summary.errors?.length ?? 0) >= MAX_LIKES_PER_RUN || (summary.replied ?? 0) >= MAX_REPLIES_PER_RUN) {
          allDone = false; // pick up the rest on the next run
          break;
        }
        summary.newComments!++;
        const text = c.text ?? "";
        const username = c.username ?? "";
        const cat = categorize(text, username, acct.username);
        const alreadyReplied = (c.replies?.data ?? []).some((r) => (r.username ?? "").toLowerCase() === acct.username.toLowerCase());
        let liked = 0;
        let replyText = "";
        let replyId = "";
        let error = "";

        // Like and reply are tried separately, so a missing like permission never blocks the reply.
        if (cat !== "own" && cat !== "spam" && cat !== "negative" && mode() !== "reply") {
          try {
            await graph(`/${acct.id}/likes`, token, { method: "POST", params: { comment_id: c.id } });
            liked = 1;
            summary.liked!++;
          } catch (e) {
            error = `like: ${String((e as Error).message ?? e)}`.slice(0, 300);
            summary.errors!.push(error);
          }
          await sleep(PAUSE_MS);
        }
        if (cat in REPLIES && !alreadyReplied && mode() !== "like") {
          try {
            replyText = pickReply(cat as keyof typeof REPLIES, c.id, usedOnPost);
            const r = await graph<{ id: string }>(`/${c.id}/replies`, token, { method: "POST", params: { message: replyText } });
            replyId = r.id;
            usedOnPost.add(replyText);
            summary.replied!++;
          } catch (e) {
            const msg = `reply: ${String((e as Error).message ?? e)}`.slice(0, 300);
            error = error ? `${error} | ${msg}` : msg;
            summary.errors!.push(msg);
            replyText = "";
            allDone = false;
          }
          await sleep(PAUSE_MS);
        }
        if (cat === "negative") {
          summary.flagged!++;
          flaggedForEmail.push({ username, text, permalink: m.permalink ?? "" });
        }

        await DB.prepare(
          "INSERT OR REPLACE INTO ig_comments (id, media_id, username, text, category, liked, reply_text, reply_id, error, commented_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
          .bind(c.id, m.id, username, text.slice(0, 500), cat, liked, replyText, replyId, error, c.timestamp)
          .run();
        if (error && /lock|limit|too many/i.test(error)) break;
      }

      if (allDone) {
        await DB.prepare(
          "INSERT INTO ig_media (id, comments_seen, permalink, updated_at) VALUES (?, ?, ?, datetime('now')) ON CONFLICT(id) DO UPDATE SET comments_seen = excluded.comments_seen, permalink = excluded.permalink, updated_at = excluded.updated_at",
        )
          .bind(m.id, count, m.permalink ?? "")
          .run();
      }
    }
  } catch (e) {
    summary.ok = false;
    summary.errors!.push(String((e as Error).message ?? e).slice(0, 300));
    cachedAccount = null;
  }

  if (flaggedForEmail.length && emailReady()) {
    const rows = flaggedForEmail
      .map((f) => `<p><b>@${escapeHtml(f.username)}</b>: ${escapeHtml(f.text)}<br><a href="${escapeHtml(f.permalink)}">Post kholiye</a></p>`)
      .join("");
    await sendPlainOwnerEmail(
      `Instagram: ${flaggedForEmail.length} comment par aapka dhyan chahiye`,
      `<p>In comments ko bot ne na like kiya, na reply kiya. Aap khud dekh lijiye:</p>${rows}`,
    ).catch((e) => console.error("flag email failed", e));
  }

  await DB.prepare("INSERT INTO ig_runs (summary) VALUES (?)").bind(JSON.stringify(summary)).run().catch(() => {});
  await DB.prepare("DELETE FROM ig_runs WHERE created_at < datetime('now', '-14 days')").run().catch(() => {});
  return summary;
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function recentActivity(DB: D1Database) {
  const comments = await DB.prepare("SELECT * FROM ig_comments ORDER BY created_at DESC LIMIT 60").all<Record<string, string | number>>();
  const runs = await DB.prepare("SELECT * FROM ig_runs ORDER BY id DESC LIMIT 5").all<{ summary: string; created_at: string }>();
  return { comments: comments.results ?? [], runs: runs.results ?? [] };
}
