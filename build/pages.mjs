// Static content pages: /business/, /principles/, /roadmap/, /team/ and their /en/
// versions, rendered from content/pages/*.md. Plain HTML without React.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadPages, pagePath } from "./blog-posts.mjs";
import { ORGANIZATION as ORG } from "./seo.config.mjs";
import {
  NAV, ORG_NODE, ORG_REF, abs, breadcrumb, chrome, crumbs, esc, faqPage, faqSection, head, isoDate, list,
  markdownHeadings, renderMarkdown, tldrSection,
} from "./static-page.mjs";

const PEOPLE_HEADING = { "zh-Hant": "團隊成員", en: "Members" };

// Each member shows name, other-language name, title and the company's legal
// names together, so one public page proves who works where in what role.
// The company names come from seo.config.mjs, the single source for them.
const peopleSection = (lang, people) =>
  people.length
    ? `<section class="people" aria-labelledby="people"><h2 id="people">${PEOPLE_HEADING[lang]}</h2><ul>${people
        .map(
          (p) => `<li class="person">
<p class="person-name">${esc(p.name)}${p.name_alt ? ` <span lang="${lang === "en" ? "zh-Hant" : "en"}">${esc(p.name_alt)}</span>` : ""}</p>
<p class="person-title">${esc(p.title)}</p>
<p class="person-org"><span lang="en">${esc(ORG.legalNameEn)}</span><span lang="zh-Hant">${esc(ORG.legalNameZh)}</span></p>
</li>`,
        )
        .join("")}</ul></section>`
    : "";

const personNode = (url, p, i) => ({
  "@type": "Person",
  "@id": `${url}#person-${i + 1}`,
  name: p.name,
  ...(p.name_alt ? { alternateName: p.name_alt } : {}),
  jobTitle: p.title,
  worksFor: ORG_REF,
});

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
  list(page.people).forEach((p, i) => nodes.push(personNode(url, p, i)));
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
${peopleSection(lang, list(page.people))}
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
    headings: [
      page.title,
      ...(list(page.people).length ? [PEOPLE_HEADING[lang]] : []),
      ...markdownHeadings(page.body),
      ...list(page.faq).map((f) => f.q),
    ],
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
