import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { Page } from "../components/shell";
import { fmtDate, getPost, POSTS, SITE, type Block } from "../lib/blog";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const p = loaderData;
    const url = `${SITE}/blog/${p.slug}`;
    const article = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      datePublished: p.date,
      dateModified: p.date,
      mainEntityOfPage: url,
      image: `${SITE}/assets/og.jpg`,
      author: { "@type": "Organization", name: "LADDU.CO" },
      publisher: { "@type": "Organization", name: "LADDU.CO", logo: { "@type": "ImageObject", url: `${SITE}/assets/logo.webp` } },
    };
    const faq = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    };
    return {
      meta: [
        { title: `${p.title} | LADDU.CO` },
        { name: "description", content: p.description },
        { property: "og:title", content: p.title },
        { property: "og:description", content: p.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(article) },
        { type: "application/ld+json", children: JSON.stringify(faq) },
      ],
    };
  },
  component: Article,
});

function Render({ b }: { b: Block }) {
  switch (b.t) {
    case "h2":
      return <h2>{b.text}</h2>;
    case "p":
      return <p>{b.text}</p>;
    case "note":
      return <p className="note">{b.text}</p>;
    case "ul":
      return <ul>{b.items.map((i) => <li key={i}>{i}</li>)}</ul>;
    case "ol":
      return <ol>{b.items.map((i) => <li key={i}>{i}</li>)}</ol>;
  }
}

function Article() {
  const p = Route.useLoaderData();
  const related = p.related.map((s) => POSTS.find((x) => x.slug === s)).filter((x) => !!x);
  return (
    <Page>
      <article className="blog-page article">
        <div className="wrap narrow">
          <p className="crumbs"><Link to="/">Home</Link> / <Link to="/blog">Blog</Link></p>
          <h1>{p.title}</h1>
          <p className="blog-meta">{fmtDate(p.date)} · {p.readMins} min padhne mein</p>
          <p className="lead">{p.intro}</p>
          {p.body.map((b, i) => <Render key={i} b={b} />)}

          <h2>Aksar pooche jaane waale sawaal</h2>
          <dl className="faq">
            {p.faq.map((f) => (
              <div key={f.q}>
                <dt>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>

          <div className="article-cta">
            <h3>Seth ji ke laddu aur mathri, ghar tak</h3>
            <p className="muted">Poore India mein delivery. Pack par batch details aur nutrition values.</p>
            <Link to="/" hash="products" className="btn-solid">ladduco.in par order karein</Link>
          </div>

          {related.length > 0 ? (
            <>
              <h2>Ye bhi padhein</h2>
              <ul>
                {related.map((r) => (
                  <li key={r!.slug}><Link to="/blog/$slug" params={{ slug: r!.slug }}>{r!.title}</Link></li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </article>
    </Page>
  );
}
