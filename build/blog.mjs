// Static blog pages: /blog/ (index), /blog/<slug>/ (posts) and /blog/feed.xml.
// Plain HTML, no React: every page is complete without JavaScript, which is
// what search engines and AI answer engines read.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { BLOG_PATH, loadPosts } from "./blog-posts.mjs";
import { OG_IMAGE } from "./seo.config.mjs";
import {
  ORG_NODE, ORG_REF, abs, breadcrumb, chrome, crumbs, esc, faqPage, faqSection, head, isoDate, list,
  markdownHeadings, renderMarkdown, tldrSection,
} from "./static-page.mjs";

export const BLOG_META = {
  title: "技術分享｜GS 創世紀國際投資",
  heading: "技術分享",
  description:
    "GS 創世紀國際投資的工程與研究方法紀錄：AI agent 的開發與驗收、Genesis Deck 平台架構、資料工程與量化研究流程。只談方法，不談標的與投資建議。",
  feedTitle: "GS 創世紀國際投資 · 技術分享",
};
export const AUTHOR_NAME = "GS 創世紀國際投資 技術團隊";
export const DISCLAIMER = "本文僅分享工程與研究方法，不構成任何投資建議；本公司非證券投資顧問事業。";
const FEED_PATH = `${BLOG_PATH}feed.xml`;
const LANG = "zh-Hant";
const FEED_LINK = `<link rel="alternate" type="application/atom+xml" title="${esc(BLOG_META.feedTitle)}" href="${abs(FEED_PATH)}" />`;
const FEED_FOOTER = `<a href="${FEED_PATH}">Atom feed</a> · `;

function postGraph(post) {
  const url = abs(post.urlPath);
  const graph = [
    ORG_NODE,
    {
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      headline: post.title,
      description: post.summary,
      datePublished: isoDate(post.date),
      dateModified: isoDate(post.lastmod),
      inLanguage: post.lang,
      mainEntityOfPage: url,
      url,
      image: abs(OG_IMAGE.path),
      author: { "@type": "Organization", name: AUTHOR_NAME, url: abs("/") },
      publisher: ORG_REF,
      isPartOf: { "@type": "Blog", "@id": abs(`${BLOG_PATH}#blog`) },
      ...(list(post.keywords).length ? { keywords: list(post.keywords).join(", ") } : {}),
      ...(list(post.references).length
        ? { citation: list(post.references).map((r) => ({ "@type": "CreativeWork", name: r.title, url: r.url })) }
        : {}),
    },
    breadcrumb([["首頁", "/"], [BLOG_META.heading, BLOG_PATH], [post.title, post.urlPath]]),
  ];
  if (list(post.faq).length) graph.push(faqPage(url, list(post.faq)));
  return { "@context": "https://schema.org", "@graph": graph };
}

function indexGraph(posts) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      ORG_NODE,
      {
        "@type": "Blog",
        "@id": abs(`${BLOG_PATH}#blog`),
        name: BLOG_META.feedTitle,
        description: BLOG_META.description,
        url: abs(BLOG_PATH),
        inLanguage: LANG,
        publisher: ORG_REF,
        blogPost: posts.map((p) => ({ "@id": `${abs(p.urlPath)}#article`, headline: p.title, url: abs(p.urlPath) })),
      },
      breadcrumb([["首頁", "/"], [BLOG_META.heading, BLOG_PATH]]),
    ],
  };
}

const tagList = (tags) => (list(tags).length ? `<span class="tags">${list(tags).map((t) => `<span>${esc(t)}</span>`).join("")}</span>` : "");

const dateLine = (p) =>
  `<time datetime="${p.date}">${p.date}</time>${p.updated && p.updated !== p.date ? `（更新 <time datetime="${p.updated}">${p.updated}</time>）` : ""}`;

const page = (lang, headHtml, bodyHtml) => `<!DOCTYPE html>
<html lang="${lang}">
<head>
${headHtml}
</head>
<body>
${bodyHtml}
</body>
</html>
`;

function postPage(post) {
  const refs = list(post.references);
  const inner = `${crumbs(LANG, [["首頁", "/"], [BLOG_META.heading, BLOG_PATH], [post.title]])}
<article>
<p class="eyebrow">${dateLine(post)}${tagList(post.tags)}</p>
<h1>${esc(post.title)}</h1>
<p class="lead">${esc(post.summary)}</p>
${tldrSection(list(post.tldr))}
<div class="prose">${renderMarkdown(post.body)}</div>
${faqSection(LANG, list(post.faq))}
${refs.length ? `<section class="refs" aria-labelledby="refs"><h2 id="refs">參考資料</h2><ol>${refs.map((r) => `<li><a href="${esc(r.url)}" rel="noopener">${esc(r.title)}</a></li>`).join("")}</ol></section>` : ""}
<p class="note">${DISCLAIMER} 作者：${AUTHOR_NAME}。</p>
</article>`;
  const headHtml = head({
    lang: post.lang,
    title: `${post.title}｜GS 創世紀國際投資`,
    description: post.summary,
    urlPath: post.urlPath,
    ogType: "article",
    graph: postGraph(post),
    headings: [post.title, ...markdownHeadings(post.body), ...list(post.faq).map((f) => f.q)],
    alternates: [[LANG, post.urlPath]],
    extraHead: `${FEED_LINK}
<meta property="article:published_time" content="${isoDate(post.date)}" />
<meta property="article:modified_time" content="${isoDate(post.lastmod)}" />`,
  });
  return page(post.lang, headHtml, chrome({ lang: LANG, active: "blog", inner, footerExtra: FEED_FOOTER }));
}

function indexPage(posts) {
  const items = posts
    .map(
      (p) => `<li><p class="meta">${dateLine(p)}${tagList(p.tags)}</p><h2><a href="${p.urlPath}">${esc(p.title)}</a></h2><p>${esc(p.summary)}</p></li>`,
    )
    .join("\n");
  const inner = `${crumbs(LANG, [["首頁", "/"], [BLOG_META.heading]])}
<h1>${BLOG_META.heading}</h1>
<p class="lead">${esc(BLOG_META.description)}</p>
${posts.length ? `<ul class="posts">\n${items}\n</ul>` : `<p>文章整理中，敬請期待。</p>`}
<p class="note">${DISCLAIMER}</p>`;
  const headHtml = head({
    lang: LANG,
    title: BLOG_META.title,
    description: BLOG_META.description,
    urlPath: BLOG_PATH,
    ogType: "website",
    graph: indexGraph(posts),
    headings: posts.map((p) => p.title),
    alternates: [[LANG, BLOG_PATH]],
    extraHead: FEED_LINK,
  });
  return page(LANG, headHtml, chrome({ lang: LANG, active: "blog", inner, footerExtra: FEED_FOOTER }));
}

export function atomFeed(posts) {
  const updated = posts.length ? isoDate(posts.map((p) => p.lastmod).sort().at(-1)) : isoDate("2026-01-01");
  const entries = posts
    .map(
      (p) => `  <entry>
    <title>${esc(p.title)}</title>
    <link href="${abs(p.urlPath)}"/>
    <id>${abs(p.urlPath)}</id>
    <published>${isoDate(p.date)}</published>
    <updated>${isoDate(p.lastmod)}</updated>
    <summary>${esc(p.summary)}</summary>
  </entry>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-Hant">
  <title>${esc(BLOG_META.feedTitle)}</title>
  <subtitle>${esc(BLOG_META.description)}</subtitle>
  <link href="${abs(BLOG_PATH)}"/>
  <link rel="self" href="${abs(FEED_PATH)}"/>
  <id>${abs(BLOG_PATH)}</id>
  <updated>${updated}</updated>
  <author><name>${esc(AUTHOR_NAME)}</name></author>
${entries}
</feed>
`;
}

// Writes dist/blog/** and returns the posts, so sitemap and llms.txt can list them.
// The index is written even with no posts, because the home navigation links to it.
export async function buildBlog(distDir) {
  const posts = await loadPosts();
  const blogDir = path.join(distDir, "blog");
  await mkdir(blogDir, { recursive: true });
  await writeFile(path.join(blogDir, "index.html"), indexPage(posts));
  await writeFile(path.join(blogDir, "feed.xml"), atomFeed(posts));
  for (const post of posts) {
    await mkdir(path.join(blogDir, post.slug), { recursive: true });
    await writeFile(path.join(blogDir, post.slug, "index.html"), postPage(post));
  }
  return posts;
}
