// Shared shell for the static (non-React) pages: blog posts and the content
// pages under content/pages. Every page is complete HTML without JavaScript.
import { marked } from "marked";
import { OG_IMAGE, ORGANIZATION as ORG, SITE_URL } from "./seo.config.mjs";

const TZ = "+08:00";
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const abs = (p) => SITE_URL + p;
export const isoDate = (d) => `${d}T00:00:00${TZ}`;
export const list = (v) => (Array.isArray(v) ? v : []);
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

export const ORG_REF = { "@id": abs("/#organization") };
export const ORG_NODE = { "@type": "Organization", "@id": abs("/#organization"), name: ORG.legalNameZh, url: abs("/"), logo: abs("/logo-512.png") };

export const breadcrumb = (items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(p) })),
});

export const faqPage = (url, faq) => ({
  "@type": "FAQPage",
  "@id": `${url}#faq`,
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

// Site navigation for the static pages, per language. Blog posts are Chinese
// only, so the English nav links to the Chinese blog with hreflang.
export const NAV = {
  "zh-Hant": {
    label: "網站導覽",
    crumbs: "麵包屑",
    home: ["首頁", "/"],
    items: [
      ["business", "業務範圍", "/business/"],
      ["principles", "研究原則", "/principles/"],
      ["roadmap", "發展藍圖", "/roadmap/"],
      ["team", "團隊", "/team/"],
      ["blog", "技術分享", "/blog/"],
    ],
    faq: "常見問題",
    refs: "參考資料",
    place: "台中 · 台灣",
  },
  en: {
    label: "Site",
    crumbs: "Breadcrumb",
    home: ["Home", "/en/"],
    items: [
      ["business", "What we do", "/en/business/"],
      ["principles", "Principles", "/en/principles/"],
      ["roadmap", "Roadmap", "/en/roadmap/"],
      ["team", "Team", "/en/team/"],
      ["blog", "Blog", "/blog/", "zh-Hant"],
    ],
    faq: "FAQ",
    refs: "References",
    place: "Taichung · Taiwan",
  },
};

// Serif headings come from a Google Fonts subset of only the characters in
// that page's headings; body text uses the visitor's system CJK font so a long
// page does not pull a multi-hundred-kilobyte font. Per page, so the subset
// URL does not grow with the number of pages.
export function fontText(headings) {
  const chars = new Set();
  for (let c = 0x20; c < 0x7f; c++) chars.add(String.fromCharCode(c));
  const chromeText = Object.values(NAV).flatMap((n) => [n.home[0], n.faq, n.refs, ...n.items.map((i) => i[1])]);
  for (const s of [...chromeText, "創世紀國際投資", ...headings]) {
    for (const ch of s) if (ch.codePointAt(0) > 0x7f) chars.add(ch);
  }
  return encodeURIComponent([...chars].sort().join(""));
}

export const markdownHeadings = (md) => [...md.matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => m[1]);

// Tables scroll on narrow screens instead of overflowing the page.
export const renderMarkdown = (md) =>
  marked.parse(md, { gfm: true }).replace(/<table>/g, '<div class="table"><table>').replace(/<\/table>/g, "</table></div>");

// alternates: [[hreflang, path], ...] including this page; extraHead: raw tags.
export function head({ lang, title, description, urlPath, ogType, graph, headings, alternates = [], extraHead = "" }) {
  const url = abs(urlPath);
  const font = `https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@500;700&amp;display=swap&amp;text=${fontText(headings)}`;
  const ogLocale = lang === "en" ? "en_US" : "zh_TW";
  return [
    `<meta charset="UTF-8" />`,
    `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...alternates.map(([hl, p]) => `<link rel="alternate" hreflang="${hl}" href="${abs(p)}" />`),
    ...(extraHead ? [extraHead] : []),
    `<meta name="theme-color" content="#070707" />`,
    `<meta property="og:type" content="${ogType}" />`,
    `<meta property="og:site_name" content="GS 創世紀國際投資 · Genesis International Capital" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${abs(OG_IMAGE.path)}" />`,
    `<meta property="og:image:width" content="${OG_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${OG_IMAGE.height}" />`,
    `<meta property="og:locale" content="${ogLocale}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${abs(OG_IMAGE.path)}" />`,
    `<link rel="icon" href="/favicon.ico" sizes="48x48" />`,
    `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
    `<link rel="preconnect" href="https://fonts.googleapis.com" />`,
    `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />`,
    `<link href="${font}" rel="stylesheet" media="print" onload="this.media='all'" />`,
    `<noscript><link href="${font}" rel="stylesheet" /></noscript>`,
    `<style>${CSS}</style>`,
    jsonLd(graph),
  ].join("\n");
}

// langSwitch: [label, path, hreflang] for the same page in the other language.
export function chrome({ lang, active, inner, langSwitch, footerExtra = "" }) {
  const nav = NAV[lang];
  const year = new Date().getUTCFullYear();
  const links = [
    `<a href="${nav.home[1]}">${nav.home[0]}</a>`,
    ...nav.items.map(
      ([key, label, href, hl]) =>
        `<a href="${href}"${hl ? ` hreflang="${hl}"` : ""}${key === active ? ' aria-current="page"' : ""}>${label}</a>`,
    ),
    ...(langSwitch
      ? [`<a class="lang" href="${langSwitch[1]}" hreflang="${langSwitch[2]}" lang="${langSwitch[2]}">${langSwitch[0]}</a>`]
      : []),
  ];
  return `<header class="bar"><div class="bar-in">
<a class="logo" href="${nav.home[1]}"><span class="logo-mark">GS</span><span class="logo-text">${lang === "en" ? "Genesis Capital" : "創世紀國際投資"}</span></a>
<nav aria-label="${nav.label}">${links.join("")}</nav>
</div></header>
<main>${inner}</main>
<footer class="site"><div><span>© ${year} ${esc(ORG.legalNameEn)}</span><span>${footerExtra}${nav.place}</span></div></footer>`;
}

export const crumbs = (lang, items) =>
  `<nav class="crumbs" aria-label="${NAV[lang].crumbs}">${items
    .map(([name, href]) => (href ? `<a href="${href}">${esc(name)}</a>` : `<span aria-current="page">${esc(name)}</span>`))
    .join('<span aria-hidden="true">›</span>')}</nav>`;

export const faqSection = (lang, faq) =>
  faq.length
    ? `<section class="faq" aria-labelledby="faq"><h2 id="faq">${NAV[lang].faq}</h2>${faq
        .map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`)
        .join("")}</section>`
    : "";

export const tldrSection = (tldr) =>
  `<section class="tldr" aria-labelledby="tldr"><h2 id="tldr">TL;DR</h2><ul>${tldr.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>`;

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
.bar nav{display:flex;gap:22px;font-size:14px;letter-spacing:.08em;overflow-x:auto;white-space:nowrap;scrollbar-width:none}
.bar nav::-webkit-scrollbar{display:none}
.bar nav a.lang{border:1px solid var(--line);padding:0 10px;border-radius:999px;color:var(--gold)}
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
.people{margin:0 0 40px}
.people h2{font-size:24px;margin-bottom:16px}
.people ul{list-style:none}
.person{border:1px solid var(--line);padding:20px 24px;margin:0 0 16px}
.person-name{font-size:20px;font-weight:700;color:var(--ink);letter-spacing:.02em}
.person-name span{font-size:16px;font-weight:400;color:var(--ink-dim);margin-left:10px}
.person-title{color:var(--gold);margin:4px 0 10px}
.person-org{display:flex;flex-direction:column;font-size:15px;color:var(--ink-dim);line-height:1.6}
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
@media (max-width:600px){body{font-size:16px}main{padding:32px 20px 56px}.logo-text{display:none}.prose h2{font-size:21px}.bar-in{padding:14px 20px;flex-wrap:wrap;row-gap:10px}.bar nav{width:100%;flex-wrap:wrap;gap:6px 16px;font-size:13px;overflow:visible;white-space:normal}}
`;
