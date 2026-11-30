// Static content pages: /business/, /principles/, /roadmap/ and their /en/
// versions, rendered from content/pages/*.md. Plain HTML without React.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadPages, pagePath } from "./blog-posts.mjs";
import {
  NAV, ORG_NODE, ORG_REF, abs, breadcrumb, chrome, crumbs, esc, faqPage, faqSection, head, isoDate, list,
  markdownHeadings, renderMarkdown, tldrSection,
} from "./static-page.mjs";

const NOTE = {
  "zh-Hant": "本頁內容僅供一般資訊用途，不構成任何投資建議、招攬或要約。本公司非證券投資顧問事業，不提供投資建議，亦不受託管理資產。",
  en: "This page is for general information only and does not constitute investment advice, solicitation or offer. Genesis International Capital is not a licensed securities investment advisory enterprise; we do not provide investment advice or manage assets on behalf of others.",
};
const SWITCH = { "zh-Hant": ["EN", "en"], en: ["中文", "zh-Hant"] };

const navLabel = (page) => NAV[page.lang].items.find(([key]) => key === page.slug)?.[1] ?? page.title;

function graph(page) {
  const url = abs(page.urlPath);
  const home = NAV[page.lang].home;
  const nodes = [
    ORG_NODE,
    {
      "@type": page.slug === "business" ? "AboutPage" : "WebPage",
      "@id": `${url}#webpage`,
      name: page.title,
      description: page.summary,
      url,
      inLanguage: page.lang,
      datePublished: isoDate(page.date),
      dateModified: isoDate(page.lastmod),
      isPartOf: { "@id": abs("/#website") },
      about: ORG_REF,
      publisher: ORG_REF,
    },
    breadcrumb([[home[0], home[1]], [navLabel(page), page.urlPath]]),
  ];
  if (list(page.faq).length) nodes.push(faqPage(url, list(page.faq)));
  return { "@context": "https://schema.org", "@graph": nodes };
}

function render(page) {
  const lang = page.lang;
  const other = SWITCH[lang];
  const otherPath = pagePath(page.slug, other[1]);
  const home = NAV[lang].home;
  const inner = `${crumbs(lang, [home, [navLabel(page)]])}
<article>
<h1>${esc(page.title)}</h1>
<p class="lead">${esc(page.summary)}</p>
${tldrSection(list(page.tldr))}
<div class="prose">${renderMarkdown(page.body)}</div>
${faqSection(lang, list(page.faq))}
<p class="note">${NOTE[lang]}</p>
</article>`;
  const zhPath = pagePath(page.slug, "zh-Hant");
  const headHtml = head({
    lang,
    title: `${page.title}｜${lang === "en" ? "Genesis International Capital" : "GS 創世紀國際投資"}`,
    description: page.summary,
    urlPath: page.urlPath,
    ogType: "website",
    graph: graph(page),
    headings: [page.title, ...markdownHeadings(page.body), ...list(page.faq).map((f) => f.q)],
    alternates: [["zh-Hant", zhPath], ["en", pagePath(page.slug, "en")], ["x-default", zhPath]],
  });
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
${headHtml}
</head>
<body>
${chrome({ lang, active: page.slug, inner, langSwitch: [other[0], otherPath, other[1]] })}
</body>
</html>
`;
}

// Writes dist/<slug>/ and dist/en/<slug>/, returning the pages for sitemap and llms.txt.
export async function buildPages(distDir) {
  const pages = await loadPages();
  for (const page of pages) {
    const dir = path.join(distDir, ...page.urlPath.split("/").filter(Boolean));
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), render(page));
  }
  return pages;
}
