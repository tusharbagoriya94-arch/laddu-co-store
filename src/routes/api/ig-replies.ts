import { createFileRoute } from "@tanstack/react-router";

import { bindings } from "../../lib/bindings.server";
import { igReady, recentActivity, runCommentBot } from "../../lib/ig-comments.server";
import { safeEqual, secret } from "../../lib/secrets.server";

// Private status page for the Instagram comment bot: https://ladduco.in/api/ig-replies
// Enter the admin password to see the last runs and every comment it liked / replied to,
// and a "Abhi chalao" button to run it immediately (useful right after adding the token).

function esc(s: unknown) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const CAT_LABEL: Record<string, string> = {
  live: "Live darshan sawal",
  timing: "Darshan samay sawal",
  devotional: "Bhakti",
  praise: "Taareef",
  number: "Number",
  question: "Sawal",
  default: "Normal",
  order: "Order (Meta auto-DM)",
  negative: "⚠️ Dhyan dein",
  spam: "Spam (ignore)",
  own: "Apna comment",
};

function page(body: string) {
  return new Response(
    `<!doctype html><html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Instagram auto-reply | LADDU.CO</title>
<style>body{margin:0;background:#FDF6E6;font-family:Arial,Helvetica,sans-serif;color:#2A1310;padding:20px}
.c{background:#FFFBF3;border:1px solid #EAD9C8;border-radius:10px;max-width:900px;margin:0 auto;padding:22px}
h1{font-family:Georgia,serif;font-weight:normal;color:#6F262D;font-size:24px;margin:0 0 12px}
button{background:#6F262D;color:#FDF6E6;border:0;border-radius:6px;padding:10px 18px;font-size:15px;cursor:pointer;margin:4px 6px 4px 0}
input{padding:10px;font-size:15px;border:1px solid #CDB8A6;border-radius:6px}
table{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}td,th{border-bottom:1px solid #EAD9C8;padding:6px;text-align:left;vertical-align:top}
.ok{color:#2E7D32}.bad{color:#B3261E}.muted{color:#6E544A;font-size:13px}pre{white-space:pre-wrap;font-size:12px;background:#F6EBDD;padding:8px;border-radius:6px}</style></head>
<body><div class="c">${body}</div></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

const LOGIN = `<h1>Instagram auto-reply</h1><form method="post"><input type="password" name="p" placeholder="Admin password" autofocus> <button type="submit">Kholiye</button></form>`;

export const Route = createFileRoute("/api/ig-replies")({
  server: {
    handlers: {
      GET: async () => page(LOGIN),
      POST: async ({ request }) => {
        const form = await request.formData().catch(() => null);
        const p = String(form?.get("p") ?? "");
        const admin = secret("ADMIN_PASSWORD");
        if (!admin || !safeEqual(p, admin)) return page(`<p class="bad">Password galat hai.</p>${LOGIN}`);

        const { DB } = bindings();
        if (!DB) return page("<p class='bad'>Database nahi mila.</p>");

        let runNote = "";
        if (form?.get("run") === "1") {
          const r = await runCommentBot();
          runNote = `<p><b>Abhi chalaya:</b></p><pre>${esc(JSON.stringify(r, null, 1))}</pre>`;
        }

        const mode = secret("IG_AUTOREPLY").toLowerCase() || "on";
        const { comments, runs } = await recentActivity(DB);
        const status = igReady()
          ? `<p class="ok">✔ Token laga hua hai · mode: <b>${esc(mode)}</b> (on = like + reply, like = sirf like, reply = sirf reply, off = band)</p>`
          : `<p class="bad">✘ IG_ACCESS_TOKEN abhi Cloudflare mein nahi dala gaya. Bot band hai.</p>`;
        const runRows = runs
          .map((r) => `<tr><td>${esc(r.created_at)} UTC</td><td><pre>${esc(r.summary)}</pre></td></tr>`)
          .join("");
        const rows = comments
          .map(
            (c) =>
              `<tr><td>${esc(c.created_at)}</td><td>@${esc(c.username)}</td><td>${esc(c.text)}</td><td>${esc(CAT_LABEL[String(c.category)] ?? c.category)}</td><td>${c.liked ? "❤️" : ""}</td><td>${esc(c.reply_text)}${c.error ? `<br><span class="bad">${esc(c.error)}</span>` : ""}</td></tr>`,
          )
          .join("");
        return page(`<h1>Instagram auto-reply</h1>${status}
<form method="post"><input type="hidden" name="p" value="${esc(p)}"><input type="hidden" name="run" value="1"><button type="submit">Abhi chalao</button>
<span class="muted">Waise yeh har 5 minute mein apne aap chalta hai.</span></form>${runNote}
<h2 style="font-size:18px;color:#6F262D">Pichhle 5 run</h2><table>${runRows || "<tr><td>Abhi tak koi run nahi.</td></tr>"}</table>
<h2 style="font-size:18px;color:#6F262D">Comments (naye upar)</h2>
<table><tr><th>Kab (UTC)</th><th>User</th><th>Comment</th><th>Type</th><th>Like</th><th>Reply</th></tr>${rows || "<tr><td colspan=6>Abhi tak koi comment nahi.</td></tr>"}</table>`);
      },
    },
  },
});
