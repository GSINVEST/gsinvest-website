// Static blog pages: /blog/ (index), /blog/<slug>/ (posts) and /blog/feed.xml.
// Plain HTML, no React: every page is complete without JavaScript, which is
// what search engines and AI answer engines read.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";
import { BLOG_PATH, loadPosts } from "./blog-posts.mjs";
import { OG_IMAGE, ORGANIZATION as ORG, SITE_URL } from "./seo.config.mjs";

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
const TZ = "+08:00";

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const abs = (p) => SITE_URL + p;
const isoDate = (d) => `${d}T00:00:00${TZ}`;
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
const list = (v) => (Array.isArray(v) ? v : []);

const ORG_REF = { "@id": abs("/#organization") };
const ORG_NODE = { "@type": "Organization", "@id": abs("/#organization"), name: ORG.legalNameZh, url: abs("/"), logo: abs("/logo-512.png") };

function breadcrumb(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(p) })),
  };
}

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
  if (list(post.faq).length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: list(post.faq).map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }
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
        inLanguage: "zh-Hant",
        publisher: ORG_REF,
        blogPost: posts.map((p) => ({ "@id": `${abs(p.urlPath)}#article`, headline: p.title, url: abs(p.urlPath) })),
      },
      breadcrumb([["首頁", "/"], [BLOG_META.heading, BLOG_PATH]]),
    ],
  };
}

// Serif headings come from a Google Fonts subset of only the characters in
// that page's headings; body text uses the visitor's system CJK font so a long
// article does not pull a multi-hundred-kilobyte font. Per page, so the
// subset URL does not grow with the number of posts.
const CHROME_HEADINGS = `${BLOG_META.heading}常見問題參考資料創世紀國際投資TL;DR`;
function fontText(headings) {
  const chars = new Set();
  for (let c = 0x20; c < 0x7f; c++) chars.add(String.fromCharCode(c));
  for (const s of [CHROME_HEADINGS, ...headings]) for (const ch of s) if (ch.codePointAt(0) > 0x7f) chars.add(ch);
  return encodeURIComponent([...chars].sort().join(""));
}
const postHeadings = (p) => [p.title, ...[...p.body.matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => m[1]), ...list(p.faq).map((f) => f.q)];

function head({ title, description, urlPath, ogType, graph, fontText }) {
  const url = abs(urlPath);
  const font = `https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@500;700&amp;display=swap&amp;text=${fontText}`;
  return `<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="zh-Hant" href="${url}" />
<link rel="alternate" type="application/atom+xml" title="${esc(BLOG_META.feedTitle)}" href="${abs(FEED_PATH)}" />
<meta name="theme-color" content="#070707" />
<meta property="og:type" content="${ogType}" />
<meta property="og:site_name" content="GS 創世紀國際投資 · Genesis International Capital" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${abs(OG_IMAGE.path)}" />
<meta property="og:image:width" content="${OG_IMAGE.width}" />
<meta property="og:image:height" content="${OG_IMAGE.height}" />
<meta property="og:locale" content="zh_TW" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${abs(OG_IMAGE.path)}" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="${font}" rel="stylesheet" media="print" onload="this.media='all'" />
<noscript><link href="${font}" rel="stylesheet" /></noscript>
<style>${CSS}</style>
${jsonLd(graph)}`;
}

const CSS = `
:root{--bg:#070707;--bg-3:#141414;--ink:#efe6d2;--ink-dim:#b3a98f;--line:rgba(212,175,55,.22);--line-soft:rgba(239,230,210,.1);--gold:#D4AF37;
--serif:"Noto Serif TC","Songti TC",serif;--sans:"Noto Sans TC","PingFang TC","Microsoft JhengHei","Heiti TC",system-ui,sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
html{background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}
body{font-family:var(--sans);font-size:17px;line-height:1.85;min-height:100vh;display:flex;flex-direction:column}
a{color:var(--gold);text-underline-offset:3px}
a:hover{color:#F4D03F}
a:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.bar{border-bottom:1px solid var(--line-soft)}
.bar-in{max-width:1120px;margin:0 auto;padding:18px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.logo{display:flex;align-items:center;gap:12px;color:var(--ink);text-decoration:none}
.logo-mark{width:34px;height:34px;border:1px solid var(--gold);color:var(--gold);display:grid;place-items:center;font:500 14px/1 var(--serif);letter-spacing:.04em}
.logo-text{font:500 15px/1.2 var(--serif);letter-spacing:.12em}
.bar nav{display:flex;gap:22px;font-size:14px;letter-spacing:.08em}
.bar nav a{color:var(--ink-dim);text-decoration:none}
.bar nav a[aria-current]{color:var(--gold)}
main{flex:1;width:100%;max-width:760px;margin:0 auto;padding:48px 24px 72px}
.crumbs{font-size:13px;color:var(--ink-dim);margin-bottom:28px;letter-spacing:.04em}
.crumbs a{color:var(--ink-dim)}
.crumbs span[aria-hidden]{margin:0 8px;color:var(--gold)}
h1,h2,h3{font-family:var(--serif);font-weight:700;line-height:1.4;color:var(--ink)}
h1{font-size:clamp(28px,4.6vw,40px);margin-bottom:18px;letter-spacing:.02em}
.eyebrow{font-size:13px;color:var(--gold);letter-spacing:.14em;margin-bottom:14px}
.lead{color:var(--ink-dim);font-size:18px;margin-bottom:32px}
.tldr{border:1px solid var(--line);background:var(--bg-3);padding:20px 24px;margin:0 0 40px}
.tldr h2{font-size:15px;letter-spacing:.14em;color:var(--gold);margin:0 0 8px;font-weight:500}
.tldr ul{padding-left:1.2em}
.prose h2{font-size:24px;margin:48px 0 14px;padding-top:8px;border-top:1px solid var(--line-soft)}
.prose h3{font-size:19px;margin:32px 0 10px}
.prose p{margin:0 0 18px}
.prose ul,.prose ol{margin:0 0 18px;padding-left:1.4em}
.prose li{margin:4px 0}
.prose strong{color:#fff3d6;font-weight:500}
.prose code{font-family:ui-monospace,Consolas,monospace;font-size:.9em;background:var(--bg-3);padding:1px 6px;border:1px solid var(--line-soft)}
.table{overflow-x:auto;margin:0 0 22px}
.prose table{border-collapse:collapse;width:100%;font-size:15px;line-height:1.65}
.prose th,.prose td{border-bottom:1px solid var(--line-soft);padding:10px 12px;text-align:left;vertical-align:top}
.prose th{color:var(--gold);font-weight:500;border-bottom-color:var(--line)}
.faq{margin-top:56px}
.faq h2,.refs h2{font-size:24px;margin-bottom:16px}
.faq h3{font-size:18px;margin:22px 0 6px}
.faq p{color:var(--ink-dim)}
.refs{margin-top:48px}
.refs ol{padding-left:1.4em;font-size:15px}
.refs li{margin:6px 0;word-break:break-word}
.note{margin-top:48px;padding-top:20px;border-top:1px solid var(--line);font-size:14px;color:var(--ink-dim)}
.posts{list-style:none;margin-top:40px}
.posts li{border-top:1px solid var(--line-soft);padding:28px 0}
.posts h2{font-size:22px;margin:6px 0 8px}
.posts h2 a{color:var(--ink);text-decoration:none}
.posts h2 a:hover{color:var(--gold)}
.posts p{color:var(--ink-dim);font-size:16px}
.meta{font-size:13px;color:var(--ink-dim);letter-spacing:.06em}
.tags{display:inline-flex;gap:8px;margin-left:10px}
.tags span{border:1px solid var(--line);padding:0 8px;font-size:12px}
footer.site{border-top:1px solid var(--line-soft);font-size:13px;color:var(--ink-dim)}
footer.site div{max-width:1120px;margin:0 auto;padding:24px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px}
@media (max-width:600px){body{font-size:16px}main{padding:32px 20px 56px}.logo-text{display:none}.prose h2{font-size:21px}}
`;

function chrome(active, inner) {
  const year = new Date().getUTCFullYear();
  return `<header class="bar"><div class="bar-in">
<a class="logo" href="/"><span class="logo-mark">GS</span><span class="logo-text">創世紀國際投資</span></a>
<nav aria-label="網站導覽"><a href="/">首頁</a><a href="${BLOG_PATH}"${active === "blog" ? ' aria-current="page"' : ""}>${BLOG_META.heading}</a></nav>
</div></header>
<main>${inner}</main>
<footer class="site"><div><span>© ${year} ${esc(ORG.legalNameEn)}</span><span><a href="${FEED_PATH}">Atom feed</a> · 台中 · 台灣</span></div></footer>`;
}

const crumbs = (items) =>
  `<nav class="crumbs" aria-label="麵包屑">${items
    .map(([name, href]) => (href ? `<a href="${href}">${esc(name)}</a>` : `<span aria-current="page">${esc(name)}</span>`))
    .join('<span aria-hidden="true">›</span>')}</nav>`;

const tagList = (tags) => (list(tags).length ? `<span class="tags">${list(tags).map((t) => `<span>${esc(t)}</span>`).join("")}</span>` : "");

const dateLine = (p) =>
  `<time datetime="${p.date}">${p.date}</time>${p.updated && p.updated !== p.date ? `（更新 <time datetime="${p.updated}">${p.updated}</time>）` : ""}`;

function renderBody(md) {
  // Tables scroll on narrow screens instead of overflowing the page.
  return marked.parse(md, { gfm: true }).replace(/<table>/g, '<div class="table"><table>').replace(/<\/table>/g, "</table></div>");
}

function postPage(post) {
  const faq = list(post.faq);
  const refs = list(post.references);
  const inner = `${crumbs([["首頁", "/"], [BLOG_META.heading, BLOG_PATH], [post.title]])}
<article>
<p class="eyebrow">${dateLine(post)}${tagList(post.tags)}</p>
<h1>${esc(post.title)}</h1>
<p class="lead">${esc(post.summary)}</p>
<section class="tldr" aria-labelledby="tldr"><h2 id="tldr">TL;DR</h2><ul>${list(post.tldr).map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>
<div class="prose">${renderBody(post.body)}</div>
${faq.length ? `<section class="faq" aria-labelledby="faq"><h2 id="faq">常見問題</h2>${faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}</section>` : ""}
${refs.length ? `<section class="refs" aria-labelledby="refs"><h2 id="refs">參考資料</h2><ol>${refs.map((r) => `<li><a href="${esc(r.url)}" rel="noopener">${esc(r.title)}</a></li>`).join("")}</ol></section>` : ""}
<p class="note">${DISCLAIMER} 作者：${AUTHOR_NAME}。</p>
</article>`;
  return `<!DOCTYPE html>
<html lang="${post.lang}">
<head>
${head({ title: `${post.title}｜GS 創世紀國際投資`, description: post.summary, urlPath: post.urlPath, ogType: "article", graph: postGraph(post), fontText: fontText(postHeadings(post)) })}
<meta property="article:published_time" content="${isoDate(post.date)}" />
<meta property="article:modified_time" content="${isoDate(post.lastmod)}" />
</head>
<body>
${chrome("post", inner)}
</body>
</html>
`;
}

function indexPage(posts) {
  const items = posts
    .map(
      (p) => `<li><p class="meta">${dateLine(p)}${tagList(p.tags)}</p><h2><a href="${p.urlPath}">${esc(p.title)}</a></h2><p>${esc(p.summary)}</p></li>`,
    )
    .join("\n");
  const inner = `${crumbs([["首頁", "/"], [BLOG_META.heading]])}
<h1>${BLOG_META.heading}</h1>
<p class="lead">${esc(BLOG_META.description)}</p>
${posts.length ? `<ul class="posts">
${items}
</ul>` : `<p>文章整理中，敬請期待。</p>`}
<p class="note">${DISCLAIMER}</p>`;
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
${head({ title: BLOG_META.title, description: BLOG_META.description, urlPath: BLOG_PATH, ogType: "website", graph: indexGraph(posts), fontText: fontText(posts.map((p) => p.title)) })}
</head>
<body>
${chrome("blog", inner)}
</body>
</html>
`;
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
