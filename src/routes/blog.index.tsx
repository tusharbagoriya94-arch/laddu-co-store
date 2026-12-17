import { createFileRoute, Link } from "@tanstack/react-router";

import { Page } from "../components/shell";
import { fmtDate, POSTS, SITE } from "../lib/blog";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Blog | LADDU.CO" },
      { name: "description", content: "Seth ji ke laddu aur mathri, Sanwariya Ji yatra guide, gifting aur store karne ke tips. LADDU.CO ka blog." },
      { property: "og:title", content: "Blog | LADDU.CO" },
      { property: "og:url", content: `${SITE}/blog` },
    ],
    links: [{ rel: "canonical", href: `${SITE}/blog` }],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <Page>
      <section className="blog-page">
        <div className="wrap narrow">
          <p className="eyebrow">LADDU.CO blog</p>
          <h1 className="checkout-title">Seth ji ke laddu aur mathri ki baatein</h1>
          <p className="muted">Yatra guide, gifting ideas, store karne ke tips aur Sanwariya Ji ki kathayein.</p>
          <div className="blog-list">
            {POSTS.map((p) => (
              <Link key={p.slug} to="/blog/$slug" params={{ slug: p.slug }} className="blog-card">
                <h2>{p.title}</h2>
                <p>{p.description}</p>
                <div className="blog-meta">{fmtDate(p.date)} · {p.readMins} min padhne mein</div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </Page>
  );
}
